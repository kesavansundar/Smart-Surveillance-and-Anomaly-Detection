import { useEffect, useState } from "react";
import { BellOff, CheckCheck, Eye, EyeOff, Search } from "lucide-react";
import SnapshotModal from "../components/SnapshotModal";
import { EmptyState, ErrorBanner, LoadingState } from "../components/StateFeedback";
import { DATA_MODES } from "../config/apiConfig";
import { useDataSource } from "../context/DataSourceContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import {
  fetchAlerts,
  markAllAlertsAsRead,
  updateAlertReadStatus,
} from "../services/surveillanceApi";
import { formatDateTime, getSeverityClass } from "../utils/formatters";

export default function AlertsPage() {
  const { dataMode, setDataMode, setUnreadAlertsCount } = useDataSource();
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedSnapshot, setSelectedSnapshot] = useState(null);

  const { data, loading, error, reload } = useDashboardResource(
    () => fetchAlerts({ severity, status, search }, { dataMode }),
    [dataMode, severity, status, search]
  );

  useEffect(() => {
    if (data?.counts) {
      setUnreadAlertsCount(data.counts.unread || 0);
    }
  }, [data, setUnreadAlertsCount]);

  const handleToggleRead = async (alert) => {
    await updateAlertReadStatus(alert.id, !alert.isRead, { dataMode });
    reload();
  };

  const handleMarkAllRead = async () => {
    await markAllAlertsAsRead({ dataMode });
    reload();
  };

  const items = data?.items || [];
  const counts = data?.counts || { total: 0, unread: 0, high: 0, medium: 0, low: 0 };

  return (
    <>
      <ErrorBanner
        message={error}
        onRetry={reload}
        onUseSample={() => setDataMode(DATA_MODES.MOCK)}
      />

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Anomaly &amp; Security Alerts</h2>
            <p className="card-subtitle">
              {counts.total} total · {counts.unread} unread · {counts.high} high severity
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={counts.unread === 0}
            onClick={handleMarkAllRead}
          >
            <CheckCheck size={15} /> Mark All Read
          </button>
        </div>

        <div className="toolbar">
          <div className="field-group grow">
            <label className="field-label" htmlFor="alert-search">
              Search Alerts
            </label>
            <div className="input-with-icon">
              <Search size={16} />
              <input
                id="alert-search"
                type="text"
                className="input"
                placeholder="Search alert type, camera, or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="alert-severity">
              Severity Level
            </label>
            <select
              id="alert-severity"
              className="select"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
            >
              <option value="all">All Severities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="alert-status">
              Alert Status
            </label>
            <select
              id="alert-status"
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="unread">Unread Only</option>
              <option value="read">Read Only</option>
            </select>
          </div>
        </div>
      </section>

      <section className="card">
        {loading ? (
          <LoadingState message="Loading security alerts..." />
        ) : items.length === 0 ? (
          <EmptyState
            title={
              dataMode === DATA_MODES.WAITING || error
                ? "Waiting for detection data"
                : "No alerts match your filters"
            }
            description={
              dataMode === DATA_MODES.WAITING || error
                ? "No camera connected or no anomaly events logged yet."
                : "Adjust severity or read-status filters to see other alerts."
            }
            icon={BellOff}
          />
        ) : (
          <div className="alerts-list">
            {items.map((alert) => (
              <article
                key={alert.id}
                className={`alert-item ${alert.isRead ? "" : "unread"}`}
              >
                <button
                  type="button"
                  className="alert-snapshot-btn"
                  onClick={() => setSelectedSnapshot(alert)}
                  title="Inspect alert snapshot"
                >
                  <img
                    src={alert.snapshotUrl}
                    alt={`Alert ${alert.id} snapshot`}
                    className="alert-snapshot-img"
                  />
                </button>

                <div>
                  <div className="alert-meta">
                    <span className={`badge ${getSeverityClass(alert.severity)}`}>
                      {alert.severity}
                    </span>
                    <span className="alert-title">{alert.type}</span>
                    <span
                      className={`badge ${
                        alert.isRead ? "badge-neutral" : "badge-cyan"
                      }`}
                    >
                      {alert.isRead ? "Read" : "Unread"}
                    </span>
                  </div>
                  <p className="alert-desc">{alert.description}</p>
                  <div className="alert-footer">
                    <span className="mono">{alert.id}</span>
                    <span>{alert.cameraName}</span>
                    <span>{formatDateTime(alert.timestamp)}</span>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleToggleRead(alert)}
                  >
                    {alert.isRead ? <EyeOff size={14} /> : <Eye size={14} />}
                    {alert.isRead ? "Mark Unread" : "Mark Read"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <SnapshotModal item={selectedSnapshot} onClose={() => setSelectedSnapshot(null)} />
    </>
  );
}
