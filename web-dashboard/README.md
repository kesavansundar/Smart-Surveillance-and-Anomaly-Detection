# SmartSurveillance Web Dashboard

Modern React + Vite results dashboard for the **Smart Surveillance and Anomaly Detection System**.
Designed to run standalone with sample data and later integrate with a Python Flask REST API and SQLite database without modifying the existing surveillance pipeline.

## Tech Stack
- **Frontend:** React 18 + Vite + React Router
- **Charts:** Recharts
- **Icons:** Lucide React
- **Styling:** Responsive Dark-Navy CSS design system (`src/styles/theme.css`)

## Running Locally

```bash
cd web-dashboard
npm install
npm run dev
```

Open the printed Vite URL (default `http://localhost:5173`).

## Switching Between Sample Data, Waiting State, and Live Flask API

Use the mode selector in the top bar or configure `.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:5000/api
VITE_USE_MOCK_DATA=false
```

- **Sample Data:** Isolated offline dataset in `src/data/mockSurveillanceData.js` (no fake live camera video feeds).
- **Waiting State:** Simulates no connected camera and empty SQLite tables (`No camera connected` / `Waiting for detection data`).
- **Flask API:** Calls REST endpoints in `src/services/surveillanceApi.js`.

## Expected Flask REST API Endpoints

- `GET /api/dashboard` — KPI counts, 7-day activity series, recent detections, alert summary, camera/system status
- `GET /api/detections` — Paginated detection history (`search`, `objectType`, `eventType`, `startDate`, `endDate`, `page`, `pageSize`)
- `GET /api/alerts` — Filtered anomaly alerts (`severity`, `status`, `search`)
- `PATCH /api/alerts/<id>` — Update read/unread status (`{ "isRead": true }`)
- `POST /api/alerts/mark-all-read` — Mark all alerts as read
- `GET /api/analytics` — Daily/weekly trends, category distribution, alert frequency, confidence stats, camera comparison
- `GET /api/reports` — Filtered report summary and exportable detection rows
