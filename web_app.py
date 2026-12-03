"""Flask website for image-based surveillance detection results."""

import hmac
import json
import logging
import os
import secrets
import sqlite3
import threading
import uuid
from functools import wraps
from pathlib import Path

import cv2
import numpy as np
from flask import (
    Flask,
    abort,
    current_app,
    flash,
    g,
    redirect,
    render_template,
    request,
    send_from_directory,
    session,
    url_for,
)
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

logger = logging.getLogger(__name__)


def create_app(test_config=None):
    """Create and configure the web application."""
    app = Flask(__name__, instance_relative_config=True)
    session_secret = os.environ.get("SESSION_SECRET")
    if not session_secret:
        logger.warning(
            "SESSION_SECRET is not set; sessions will reset when the app restarts."
        )
    app.config.from_mapping(
        SECRET_KEY=session_secret or secrets.token_hex(32),
        DATABASE=os.environ.get(
            "SURVEILLANCE_DATABASE",
            os.path.join(app.instance_path, "smart_surveillance.sqlite3"),
        ),
        UPLOAD_FOLDER=os.path.join(app.instance_path, "uploads"),
        MAX_IMAGE_SIZE=10 * 1024 * 1024,
        MAX_CONTENT_LENGTH=10 * 1024 * 1024 + 64 * 1024,
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=os.environ.get("COOKIE_SECURE") == "1",
    )
    if test_config:
        app.config.update(test_config)

    os.makedirs(app.instance_path, exist_ok=True)
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    app.extensions["detector_lock"] = threading.Lock()
    app.extensions["detector"] = None

    @app.teardown_appcontext
    def close_db(_error=None):
        database = g.pop("database", None)
        if database is not None:
            database.close()

    with app.app_context():
        get_db().executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                source_name TEXT NOT NULL,
                result_image TEXT NOT NULL,
                detections TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS analyses_user_created
                ON analyses(user_id, created_at DESC);
            """
        )
        get_db().commit()

    @app.context_processor
    def inject_csrf_token():
        return {"csrf_token": csrf_token}

    @app.get("/")
    def index():
        if session.get("user_id"):
            return redirect(url_for("dashboard"))
        return redirect(url_for("login"))

    @app.route("/register", methods=("GET", "POST"))
    def register():
        if request.method == "POST":
            validate_csrf()
            name = request.form.get("name", "").strip()
            email = request.form.get("email", "").strip().lower()
            password = request.form.get("password", "")

            if not name or len(name) > 100:
                flash("Enter your name (up to 100 characters).", "error")
            elif not email or len(email) > 254 or "@" not in email:
                flash("Enter a valid email address.", "error")
            elif len(password) < 8 or len(password) > 128:
                flash("Use a password between 8 and 128 characters.", "error")
            else:
                database = get_db()
                try:
                    cursor = database.execute(
                        "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
                        (name, email, generate_password_hash(password)),
                    )
                    database.commit()
                except sqlite3.IntegrityError:
                    database.rollback()
                    flash("An account with that email already exists.", "error")
                else:
                    session.clear()
                    session["user_id"] = cursor.lastrowid
                    session["user_name"] = name
                    return redirect(url_for("dashboard"))

        return render_template("register.html")

    @app.route("/login", methods=("GET", "POST"))
    def login():
        if request.method == "POST":
            validate_csrf()
            email = request.form.get("email", "").strip().lower()
            password = request.form.get("password", "")
            user = get_db().execute(
                "SELECT id, name, password_hash FROM users WHERE email = ?",
                (email,),
            ).fetchone()

            if user is None or not check_password_hash(user["password_hash"], password):
                flash("Email or password is incorrect.", "error")
            else:
                session.clear()
                session["user_id"] = user["id"]
                session["user_name"] = user["name"]
                return redirect(url_for("dashboard"))

        return render_template("login.html")

    @app.post("/logout")
    def logout():
        validate_csrf()
        session.clear()
        return redirect(url_for("login"))

    @app.get("/dashboard")
    @login_required
    def dashboard():
        analyses = get_db().execute(
            """
            SELECT id, source_name, result_image, detections, created_at
            FROM analyses WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
            """,
            (session["user_id"],),
        ).fetchall()
        results = []
        total_detections = 0
        classes = set()
        for analysis in analyses:
            detections = json.loads(analysis["detections"])
            total_detections += len(detections)
            classes.update(item["class_name"] for item in detections)
            results.append(
                {
                    **dict(analysis),
                    "detections": detections,
                }
            )
        return render_template(
            "dashboard.html",
            analyses=results,
            analysis_count=len(results),
            total_detections=total_detections,
            class_count=len(classes),
        )

    @app.post("/analyze")
    @login_required
    def analyze():
        validate_csrf()
        image_file = request.files.get("image")
        if image_file is None or not image_file.filename:
            flash("Choose an image to analyze.", "error")
            return redirect(url_for("dashboard"))

        source_name = secure_filename(image_file.filename)
        if not source_name:
            flash("The image filename is invalid.", "error")
            return redirect(url_for("dashboard"))

        image_bytes = image_file.read(app.config["MAX_IMAGE_SIZE"] + 1)
        if len(image_bytes) > app.config["MAX_IMAGE_SIZE"]:
            flash("Image must be 10 MB or smaller.", "error")
            return redirect(url_for("dashboard"))

        frame = cv2.imdecode(np.frombuffer(image_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
        if frame is None:
            flash("That file could not be read as an image.", "error")
            return redirect(url_for("dashboard"))
        if frame.shape[0] * frame.shape[1] > 20_000_000:
            flash("Image dimensions are too large to analyze.", "error")
            return redirect(url_for("dashboard"))

        try:
            with app.extensions["detector_lock"]:
                detector = get_detector(app)
                detections = detector.detect(frame)
                output_frame = detector.draw_detections(frame, detections)
        except Exception:
            logger.exception("Image analysis failed")
            flash("Image analysis failed. Please try again.", "error")
            return redirect(url_for("dashboard"))

        encoded, output_bytes = cv2.imencode(".jpg", output_frame)
        if not encoded:
            logger.error("Could not encode analyzed image")
            flash("Could not save the analyzed image.", "error")
            return redirect(url_for("dashboard"))

        result_image = f"{uuid.uuid4().hex}.jpg"
        output_path = Path(app.config["UPLOAD_FOLDER"]) / result_image
        output_path.write_bytes(output_bytes.tobytes())
        serialized = [
            {
                "class_name": detection.class_name,
                "confidence": round(float(detection.confidence), 4),
                "bbox": list(detection.bbox),
            }
            for detection in detections
        ]
        database = get_db()
        try:
            database.execute(
                """
                INSERT INTO analyses (user_id, source_name, result_image, detections)
                VALUES (?, ?, ?, ?)
                """,
                (
                    session["user_id"],
                    source_name[:255],
                    result_image,
                    json.dumps(serialized),
                ),
            )
            database.commit()
        except sqlite3.Error:
            database.rollback()
            output_path.unlink(missing_ok=True)
            logger.exception("Could not save analysis result")
            flash("Could not save the analysis result.", "error")
            return redirect(url_for("dashboard"))

        flash(f"Analysis complete: {len(serialized)} object(s) detected.", "success")
        return redirect(url_for("dashboard"))

    @app.get("/results/<path:filename>")
    @login_required
    def result_image(filename):
        record = get_db().execute(
            "SELECT 1 FROM analyses WHERE user_id = ? AND result_image = ?",
            (session["user_id"], filename),
        ).fetchone()
        if record is None:
            abort(404)
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    @app.errorhandler(413)
    def request_entity_too_large(_error):
        flash("Image must be 10 MB or smaller.", "error")
        return redirect(url_for("dashboard"))

    return app


def get_db():
    """Return this request's SQLite connection."""
    if "database" not in g:
        database_path = Path(current_app.config["DATABASE"])
        database_path.parent.mkdir(parents=True, exist_ok=True)
        g.database = sqlite3.connect(database_path)
        g.database.row_factory = sqlite3.Row
        g.database.execute("PRAGMA foreign_keys = ON")
    return g.database


def csrf_token():
    """Get or create the token used to protect form submissions."""
    if "csrf_token" not in session:
        session["csrf_token"] = secrets.token_urlsafe(32)
    return session["csrf_token"]


def validate_csrf():
    submitted = request.form.get("csrf_token", "")
    expected = session.get("csrf_token", "")
    if not expected or not hmac.compare_digest(submitted, expected):
        abort(400, description="Invalid form token. Reload the page and try again.")


def login_required(view):
    @wraps(view)
    def wrapped_view(**kwargs):
        if not session.get("user_id"):
            return redirect(url_for("login"))
        return view(**kwargs)

    return wrapped_view


def get_detector(app):
    """Lazily load and reuse the configured detector."""
    if app.extensions["detector"] is None:
        from src.object_detector import ObjectDetector

        app.extensions["detector"] = ObjectDetector(confidence_threshold=0.5)
    return app.extensions["detector"]


if __name__ == "__main__":
    create_app().run(debug=os.environ.get("FLASK_DEBUG") == "1")
