import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Search } from "lucide-react";
import SnapshotModal from "../components/SnapshotModal";
import { EmptyState, ErrorBanner, LoadingState } from "../components/StateFeedback";
import { DATA_MODES } from "../config/apiConfig";
import { useDataSource } from "../context/DataSourceContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { fetchDetectionHistory } from "../services/surveillanceApi";
import {
  formatConfidence,
  formatDateTime,
  getEventTypeClass,
} from "../utils/formatters";

export default function DetectionHistoryPage() {
  const { dataMode, setDataMode } = useDataSource();

  const [search, setSearch] = useState("");
  const [objectType, setObjectType] = useState("all");
  const [eventType, setEventType] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedSnapshot, setSelectedSnapshot] = useState(null);

  const { data, loading, error, reload } = useDashboardResource(
    () =>
      fetchDetectionHistory(
        { search, objectType, eventType, startDate, endDate, page, pageSize },
        { dataMode }
      ),
    [dataMode, search, objectType, eventType, startDate, endDate, page]
  );

  const handleResetFilters = () => {
    setSearch("");
    setObjectType("all");
    setEventType("all");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const items = data?.items || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;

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
            <h2 className="card-title">Filter Detection Records</h2>
            <p className="card-subtitle">
              Query archived detections by ID, camera, object label, event type, or date range
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={handleResetFilters}>
            <RotateCcw size={14} /> Reset Filters
          </button>
        </div>

        <div className="toolbar">
          <div className="field-group grow">
            <label className="field-label" htmlFor="det-search">
              Search ID, Object, or Camera
            </label>
            <div className="input-with-icon">
              <Search size={16} />
              <input
                id="det-search"
                type="text"
                className="input"
                placeholder="e.g. DET-1042, person, Entrance..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="det-object">
              Object Type
            </label>
            <select
              id="det-object"
              className="select"
              value={objectType}
              onChange={(e) => {
                setObjectType(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Objects</option>
              {(data?.availableObjects || []).map((obj) => (
                <option key={obj} value={obj}>
                  {obj}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="det-event">
              Event Type
            </label>
            <select
              id="det-event"
              className="select"
              value={eventType}
              onChange={(e) => {
                setEventType(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Events</option>
              {(data?.availableEventTypes || []).map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="det-start">
              From Date
            </label>
            <input
              id="det-start"
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="det-end">
              To Date
            </label>
            <input
              id="det-end"
              type="date"
              className="input"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Detection Log</h2>
            <p className="card-subtitle">
              Showing {items.length} of {total} matching detection records
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading detection history..." />
        ) : items.length === 0 ? (
          <EmptyState
            title={
              dataMode === DATA_MODES.WAITING || error
                ? "Waiting for detection data"
                : "No matching detections"
            }
            description={
              dataMode === DATA_MODES.WAITING || error
                ? "No camera connected or no SQLite records available yet."
                : "Try broadening your search terms or clearing date filters."
            }
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Detection ID</th>
                    <th>Detected Object</th>
                    <th>Date &amp; Time</th>
                    <th>Camera Name</th>
                    <th>Confidence</th>
                    <th>Event Type</th>
                    <th>Snapshot</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr key={row.id}>
                      <td className="mono" style={{ fontWeight: 600, color: "var(--accent-cyan)" }}>
                        {row.id}
                      </td>
                      <td style={{ textTransform: "capitalize", fontWeight: 600 }}>
                        {row.object}
                      </td>
                      <td style={{ color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                        {formatDateTime(row.timestamp)}
                      </td>
                      <td>{row.cameraName}</td>
                      <td>
                        <div className="confidence-cell">
                          <div className="confidence-bar">
                            <div
                              className="confidence-fill"
                              style={{ width: `${Math.round(row.confidence * 100)}%` }}
                            />
                          </div>
                          <span className="mono" style={{ fontSize: "0.8rem" }}>
                            {formatConfidence(row.confidence)}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${getEventTypeClass(row.eventType)}`}>
                          {row.eventType}
                        </span>
                      </td>
                      <td>
                        <img
                          src={row.snapshotUrl}
                          alt={`Detection ${row.id} preview`}
                          className="snapshot-thumb"
                          onClick={() => setSelectedSnapshot(row)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <span>
                Page {data?.page || 1} of {totalPages} ({total} total records)
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <SnapshotModal item={selectedSnapshot} onClose={() => setSelectedSnapshot(null)} />
    </>
  );
}
