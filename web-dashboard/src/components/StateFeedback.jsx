import { AlertTriangle, CameraOff, Loader2, RefreshCw } from "lucide-react";

export function LoadingState({ message = "Loading surveillance telemetry..." }) {
  return (
    <div className="state-panel" role="status" aria-live="polite">
      <div className="state-icon">
        <Loader2 size={22} className="spin" />
      </div>
      <div style={{ fontWeight: 600 }}>{message}</div>
      <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
        Querying detection records and system status
      </div>
    </div>
  );
}

export function EmptyState({
  title = "Waiting for detection data",
  description = "No camera connected or no matching records found.",
  icon: Icon = CameraOff,
  action,
}) {
  return (
    <div className="state-panel">
      <div className="state-icon">
        <Icon size={22} />
      </div>
      <div style={{ fontWeight: 600, fontSize: "1rem" }}>{title}</div>
      <div
        style={{
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
          maxWidth: 460,
        }}
      >
        {description}
      </div>
      {action}
    </div>
  );
}

export function ErrorBanner({ message, onRetry, onUseSample }) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <AlertTriangle size={18} />
        <span>{message}</span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {onRetry && (
          <button type="button" className="btn btn-sm" onClick={onRetry}>
            <RefreshCw size={14} />
            Retry
          </button>
        )}
        {onUseSample && (
          <button type="button" className="btn btn-sm btn-primary" onClick={onUseSample}>
            Switch to Sample Data
          </button>
        )}
      </div>
    </div>
  );
}
