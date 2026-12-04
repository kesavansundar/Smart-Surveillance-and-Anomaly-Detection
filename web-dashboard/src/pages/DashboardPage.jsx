import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BellRing,
  CalendarCheck,
  Camera,
  CameraOff,
  Cpu,
  Database,
  ScanEye,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import SnapshotModal from "../components/SnapshotModal";
import StatCard from "../components/StatCard";
import { EmptyState, ErrorBanner, LoadingState } from "../components/StateFeedback";
import { DATA_MODES } from "../config/apiConfig";
import { useDataSource } from "../context/DataSourceContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { fetchDashboardStats } from "../services/surveillanceApi";
import {
  formatConfidence,
  formatDateTime,
  getEventTypeClass,
  getSeverityClass,
} from "../utils/formatters";

export default function DashboardPage() {
  const { dataMode, setDataMode, setUnreadAlertsCount, markSynced } = useDataSource();
  const [selectedSnapshot, setSelectedSnapshot] = useState(null);

  const { data, loading, error, reload } = useDashboardResource(
    () => fetchDashboardStats({ dataMode }),
    [dataMode]
  );

  useEffect(() => {
    if (data?.alertSummary) {
      setUnreadAlertsCount(data.alertSummary.unread || 0);
      markSynced();
    }
  }, [data, setUnreadAlertsCount, markSynced]);

  if (loading) {
    return <LoadingState message="Loading surveillance overview..." />;
  }

  if (error) {
    return (
      <>
        <ErrorBanner
          message={error}
          onRetry={reload}
          onUseSample={() => setDataMode(DATA_MODES.MOCK)}
        />
        <EmptyState
          title="No camera connected — Waiting for detection data"
          description="Connect your Python Flask REST API or switch back to Sample Data mode to inspect archived detection results."
          icon={CameraOff}
        />
      </>
    );
  }

  const kpis = data?.kpis || {
    totalDetections: 0,
    totalAlerts: 0,
    todaysDetections: 0,
    detectedPeople: 0,
    activeCameras: 0,
    configuredCameras: 0,
  };
  const hasDetections = (data?.recentDetections || []).length > 0;

  return (
    <>
      <section className="kpi-grid" aria-label="Key surveillance metrics">
        <StatCard
          label="Total Detections"
          value={kpis.totalDetections}
          meta="Archived YOLOv8 events"
          icon={ScanEye}
          tone="cyan"
        />
        <StatCard
          label="Total Alerts"
          value={kpis.totalAlerts}
          meta={`${data?.alertSummary?.unread ?? 0} unread anomaly alerts`}
          icon={BellRing}
          tone="danger"
        />
        <StatCard
          label="Today's Detections"
          value={kpis.todaysDetections}
          meta="Processed in last 24h"
          icon={CalendarCheck}
          tone="blue"
        />
        <StatCard
          label="Detected People"
          value={kpis.detectedPeople}
          meta="Person class matches"
          icon={Users}
          tone="cyan"
        />
        <StatCard
          label="Active Cameras"
          value={kpis.activeCameras}
          meta={
            kpis.activeCameras === 0
              ? `No camera connected (${kpis.configuredCameras} zones configured)`
              : `${kpis.activeCameras} of ${kpis.configuredCameras} online`
          }
          icon={Camera}
          tone="warning"
        />
      </section>

      <section className="dashboard-grid-main">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Detection Activity (7-Day Trend)</h2>
              <p className="card-subtitle">
                Daily object detections vs. triggered anomaly alerts
              </p>
            </div>
            <Link to="/analytics" className="btn btn-sm">
              Full Analytics <ArrowRight size={14} />
            </Link>
          </div>

          {!data?.activitySeries?.length ? (
            <EmptyState
              title="Waiting for detection data"
              description="Detection activity charts will populate automatically once frames are logged to SQLite."
              icon={Activity}
            />
          ) : (
            <div style={{ width: "100%", height: 290 }}>
              <ResponsiveContainer>
                <AreaChart data={data.activitySeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="detGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="alertGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0b1324",
                      border: "1px solid rgba(34, 211, 238, 0.35)",
                      borderRadius: 10,
                      color: "#f1f5f9",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="detections"
                    name="Detections"
                    stroke="#22d3ee"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#detGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="alerts"
                    name="Alerts"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#alertGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Camera &amp; System Status</h2>
              <p className="card-subtitle">
                Pipeline readiness without simulated live feeds
              </p>
            </div>
            <span className="badge badge-neutral">
              <CameraOff size={13} /> Offline
            </span>
          </div>

          <div className="camera-notice-banner">
            <CameraOff size={18} style={{ flexShrink: 0 }} />
            <div>
              <strong>No camera connected.</strong>{" "}
              {hasDetections
                ? "Displaying archived sample detection results while waiting for live camera input."
                : "Waiting for detection data from the Python surveillance pipeline."}
            </div>
          </div>

          <div className="status-list">
            <div className="status-row">
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem" }}>
                <Cpu size={15} style={{ color: "var(--accent-cyan)" }} />
                Detection Model
              </span>
              <span className="mono" style={{ fontSize: "0.82rem", color: "#93c5fd" }}>
                {data?.systemHealth?.detectorModel || "yolov8n.pt"}
              </span>
            </div>
            <div className="status-row">
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem" }}>
                <Database size={15} style={{ color: "var(--accent-blue)" }} />
                Storage Target
              </span>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                {data?.systemHealth?.database || "SQLite"}
              </span>
            </div>
            <div className="status-row">
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem" }}>
                <Activity size={15} style={{ color: "var(--accent-cyan)" }} />
                Integration Mode
              </span>
              <span className="badge badge-cyan">{data?.systemHealth?.apiStatus}</span>
            </div>

            {(data?.cameras || []).map((cam) => (
              <div key={cam.id} className="status-row">
                <div>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{cam.name}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {cam.id} · {cam.location}
                  </div>
                </div>
                <span className="badge badge-neutral">
                  <span className="status-dot offline" /> No Live Feed
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="dashboard-grid-main">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Detection Events</h2>
              <p className="card-subtitle">
                Latest objects recorded by the anomaly detection model
              </p>
            </div>
            <Link to="/detections" className="btn btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>

          {!hasDetections ? (
            <EmptyState
              title="Waiting for detection data"
              description="No recent detection events are available yet."
            />
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Object</th>
                    <th>Camera</th>
                    <th>Confidence</th>
                    <th>Event Type</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentDetections.map((det) => (
                    <tr key={det.id}>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm mono"
                          onClick={() => setSelectedSnapshot(det)}
                        >
                          {det.id}
                        </button>
                      </td>
                      <td style={{ textTransform: "capitalize", fontWeight: 600 }}>
                        {det.object}
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>{det.cameraName}</td>
                      <td>{formatConfidence(det.confidence)}</td>
                      <td>
                        <span className={`badge ${getEventTypeClass(det.eventType)}`}>
                          {det.eventType}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                        {formatDateTime(det.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Alert Summary</h2>
              <p className="card-subtitle">
                Severity breakdown and latest anomaly triggers
              </p>
            </div>
            <Link to="/alerts" className="btn btn-sm">
              Open Alerts <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
            <span className="badge badge-danger">
              High: {data?.alertSummary?.high ?? 0}
            </span>
            <span className="badge badge-warning">
              Medium: {data?.alertSummary?.medium ?? 0}
            </span>
            <span className="badge badge-info">
              Low: {data?.alertSummary?.low ?? 0}
            </span>
          </div>

          {!(data?.alertSummary?.recentAlerts || []).length ? (
            <EmptyState
              title="No active alerts"
              description="Waiting for anomaly events from the detection pipeline."
              icon={BellRing}
            />
          ) : (
            <div className="status-list">
              {data.alertSummary.recentAlerts.map((alert) => (
                <div key={alert.id} className="status-row" style={{ alignItems: "flex-start" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span className={`badge ${getSeverityClass(alert.severity)}`}>
                        {alert.severity}
                      </span>
                      <span style={{ fontWeight: 600, fontSize: "0.86rem" }}>
                        {alert.type}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                      {alert.cameraName}
                    </div>
                  </div>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                    {formatDateTime(alert.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <SnapshotModal item={selectedSnapshot} onClose={() => setSelectedSnapshot(null)} />
    </>
  );
}
