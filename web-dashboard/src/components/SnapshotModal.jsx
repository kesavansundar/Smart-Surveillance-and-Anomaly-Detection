import { useEffect } from "react";
import { X } from "lucide-react";
import { formatConfidence, formatDateTime } from "../utils/formatters";

export default function SnapshotModal({ item, onClose }) {
  useEffect(() => {
    if (!item) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontWeight: 700 }}>
              {item.type || item.eventType || "Detection Snapshot"}
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              {item.id} · {item.cameraName}
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close preview">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <img
            src={item.snapshotUrl}
            alt={`Snapshot for ${item.id}`}
            className="modal-image"
          />

          <div className="modal-details-grid">
            <div className="detail-kv">
              <div className="detail-k">Record ID</div>
              <div className="detail-v mono">{item.id}</div>
            </div>
            <div className="detail-kv">
              <div className="detail-k">Camera / Source</div>
              <div className="detail-v">{item.cameraName}</div>
            </div>
            <div className="detail-kv">
              <div className="detail-k">Timestamp</div>
              <div className="detail-v">{formatDateTime(item.timestamp)}</div>
            </div>
            <div className="detail-kv">
              <div className="detail-k">
                {item.confidence !== undefined ? "Confidence Score" : "Severity"}
              </div>
              <div className="detail-v">
                {item.confidence !== undefined
                  ? formatConfidence(item.confidence)
                  : item.severity}
              </div>
            </div>
          </div>

          {item.description && (
            <div className="detail-kv">
              <div className="detail-k">Event Description</div>
              <div className="detail-v" style={{ fontWeight: 500, lineHeight: 1.45 }}>
                {item.description}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
