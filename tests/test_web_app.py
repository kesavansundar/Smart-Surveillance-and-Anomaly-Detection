import io
import re
import sqlite3
from types import SimpleNamespace

import numpy as np
import pytest

import web_app


@pytest.fixture
def app(tmp_path):
    return web_app.create_app(
        {
            "TESTING": True,
            "SECRET_KEY": "test-secret-key",
            "DATABASE": str(tmp_path / "web-test.sqlite3"),
            "UPLOAD_FOLDER": str(tmp_path / "uploads"),
        }
    )


def form_token(client, path):
    response = client.get(path)
    match = re.search(
        r'name="csrf_token" value="([^"]+)"',
        response.get_data(as_text=True),
    )
    assert match
    return match.group(1)


def register(client, name, email):
    return client.post(
        "/register",
        data={
            "csrf_token": form_token(client, "/register"),
            "name": name,
            "email": email,
            "password": "valid-password-123",
        },
        follow_redirects=True,
    )


def test_registration_login_and_protected_dashboard(app):
    client = app.test_client()
    response = register(client, "Alex Morgan", "Alex@example.com")
    assert response.status_code == 200
    assert b"Detection results" in response.data

    with app.app_context():
        database = sqlite3.connect(app.config["DATABASE"])
        password_hash = database.execute(
            "SELECT password_hash FROM users WHERE email = ?",
            ("alex@example.com",),
        ).fetchone()[0]
        database.close()
    assert password_hash != "valid-password-123"

    other_client = app.test_client()
    response = other_client.get("/dashboard")
    assert response.status_code == 302
    assert response.headers["Location"].endswith("/login")

    response = other_client.post(
        "/login",
        data={
            "csrf_token": form_token(other_client, "/login"),
            "email": "alex@example.com",
            "password": "wrong-password",
        },
    )
    assert response.status_code == 200
    assert b"Email or password is incorrect." in response.data

    response = other_client.post(
        "/login",
        data={
            "csrf_token": form_token(other_client, "/login"),
            "email": "alex@example.com",
            "password": "valid-password-123",
        },
        follow_redirects=True,
    )
    assert response.status_code == 200
    assert b"Detection results" in response.data


def test_analysis_results_are_saved_and_private(app, monkeypatch):
    class FakeDetector:
        def detect(self, _frame):
            return [
                SimpleNamespace(
                    class_name="person",
                    confidence=0.93,
                    bbox=(1, 2, 6, 7),
                )
            ]

        def draw_detections(self, frame, _detections):
            return frame

    monkeypatch.setattr(web_app, "get_detector", lambda _app: FakeDetector())
    monkeypatch.setattr(
        web_app.cv2,
        "imdecode",
        lambda _bytes, _mode: np.zeros((8, 8, 3), dtype=np.uint8),
    )
    monkeypatch.setattr(
        web_app.cv2,
        "imencode",
        lambda _extension, _frame: (True, np.array([1, 2, 3], dtype=np.uint8)),
    )

    owner = app.test_client()
    register(owner, "Alex Morgan", "alex@example.com")
    response = owner.post(
        "/analyze",
        data={
            "csrf_token": form_token(owner, "/dashboard"),
            "image": (io.BytesIO(b"test image"), "entrance.png"),
        },
        content_type="multipart/form-data",
        follow_redirects=True,
    )
    assert response.status_code == 200
    assert b"person" in response.data
    assert b"93% confidence" in response.data

    with app.app_context():
        database = sqlite3.connect(app.config["DATABASE"])
        result_image = database.execute(
            "SELECT result_image FROM analyses"
        ).fetchone()[0]
        database.close()

    other_user = app.test_client()
    register(other_user, "Jamie Lee", "jamie@example.com")
    response = other_user.get(f"/results/{result_image}")
    assert response.status_code == 404


def test_post_without_csrf_token_is_rejected(app):
    response = app.test_client().post(
        "/register",
        data={"name": "Alex", "email": "alex@example.com", "password": "valid-password-123"},
    )
    assert response.status_code == 400
