import { useState } from "react";
import { Download, FileCheck2, FileSpreadsheet, Printer } from "lucide-react";
import StatCard from "../components/StatCard";
import { EmptyState, ErrorBanner, LoadingState } from "../components/StateFeedback";
import { DATA_MODES } from "../config/apiConfig";
import { useDataSource } from "../context/DataSourceContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { fetchReportSummary } from "../services/surveillanceApi";
import {
  downloadDetectionsCsv,
  formatConfidence,
  formatDateTime,
  formatIsoDateInput,
  getEventTypeClass,
} from "../utils/formatters";

export default function ReportsPage() {
  const { dataMode, setDataMode } = useDataSource();

  const today = new Date();
  const twoWeeksAgo = new Date(today.getTime() - 13 * 86400000);

  const [startDate, setStartDate] = useState(() => formatIsoDateInput(twoWeeksAgo));
  const [endDate, setEndDate] = useState(() => formatIsoDateInput(today));
  const [camera, setCamera] = useState("all");
  const [objectType, setObjectType] = useState("all");
  const [generatedReport, setGeneratedReport] = useState(null);

  const { data, loading, error, reload } = useDashboardResource(
    () => fetchReportSummary({ startDate, endDate, camera, objectType }, { dataMode }),
    [dataMode, startDate, endDate, camera, objectType]
  );

  const summary = data?.summary || {
    totalDetections: 0,
    uniqueObjects: 0,
    avgConfidence: 0,
    anomalyCount: 0,
    topCamera: "—",
    topObject: "—",
    byObject: [],
    byCamera: [],
  };
  const records = data?.records || [];

  const handleGenerateReport = () => {
    setGeneratedReport({
      generatedAt: new Date().toISOString(),
      startDate: startDate || "Beginning",
      endDate: endDate || "Present",
      camera,
      objectType,
      summary,
      recordCount: records.length,
    });
  };

  const handleExportCsv = () => {
    if (!records.length) return;
    downloadDetectionsCsv(records);
  };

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
            <h2 className="card-title">Report Parameters</h2>
            <p className="card-subtitle">
              Select a date range and optional filters to build a detection summary or export CSV
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading || records.length === 0}
              onClick={handleGenerateReport}
            >
              <FileCheck2 size={16} /> Generate Report
            </button>
            <button
              type="button"
              className="btn"
              disabled={loading || records.length === 0}
              onClick={handleExportCsv}
            >
              <Download size={16} /> Export CSV
            </button>
          </div>
        </div>

        <div className="toolbar">
          <div className="field-group">
            <label className="field-label" htmlFor="rep-start">
              Start Date
            </label>
            <input
              id="rep-start"
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="rep-end">
              End Date
            </label>
            <input
              id="rep-end"
              type="date"
              className="input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="rep-camera">
              Camera Zone
            </label>
            <select
              id="rep-camera"
              className="select"
              value={camera}
              onChange={(e) => setCamera(e.target.value)}
            >
              <option value="all">All Cameras</option>
              {(data?.cameras || []).map((cam) => (
                <option key={cam} value={cam}>
                  {cam}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="rep-obj">
              Object Category
            </label>
            <select
              id="rep-obj"
              className="select"
              value={objectType}
              onChange={(e) => setObjectType(e.target.value)}
            >
              <option value="all">All Categories</option>
              {(data?.objects || []).map((obj) => (
                <option key={obj} value={obj}>
                  {obj}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingState message="Compiling report summary..." />
      ) : records.length === 0 ? (
        <EmptyState
          title={
            dataMode === DATA_MODES.WAITING || error
              ? "Waiting for detection data"
              : "No detections in selected date range"
          }
          description={
            dataMode === DATA_MODES.WAITING || error
              ? "No camera connected or no archived records available to report."
              : "Adjust the start/end dates or filters to include matching records."
          }
          icon={FileSpreadsheet}
        />
      ) : (
        <>
          <section className="kpi-grid-4">
            <StatCard
              label="Matched Detections"
              value={summary.totalDetections}
              meta={`${summary.uniqueObjects} object classes`}
              tone="cyan"
            />
            <StatCard
              label="Anomaly / Alert Events"
              value={summary.anomalyCount}
              meta="Non-normal detections"
              tone="danger"
            />
            <StatCard
              label="Mean Confidence"
              value={formatConfidence(summary.avgConfidence)}
              meta={`Top object: ${summary.topObject}`}
              tone="blue"
            />
            <StatCard
              label="Most Active Zone"
              value={summary.topCamera}
              meta="Highest event volume"
              tone="warning"
            />
          </section>

          {generatedReport && (
            <section
              className="card"
              style={{ borderColor: "var(--border-accent)", boxShadow: "var(--shadow-glow)" }}
            >
              <div className="card-header">
                <div>
                  <h2 className="card-title">Generated Surveillance Summary Report</h2>
                  <p className="card-subtitle">
                    Generated {formatDateTime(generatedReport.generatedAt)} · Range:{" "}
                    {generatedReport.startDate} to {generatedReport.endDate}
                  </p>
                </div>
                <button type="button" className="btn btn-sm" onClick={() => window.print()}>
                  <Printer size={14} /> Print
                </button>
              </div>

              <div className="dashboard-grid-equal">
                <div className="detail-kv">
                  <div className="detail-k">Object Breakdown</div>
                  <div className="status-list" style={{ marginTop: 10 }}>
                    {generatedReport.summary.byObject.map((entry) => (
                      <div key={entry.name} className="status-row">
                        <span style={{ textTransform: "capitalize" }}>{entry.name}</span>
                        <span className="badge badge-cyan">{entry.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="detail-kv">
                  <div className="detail-k">Camera Breakdown</div>
                  <div className="status-list" style={{ marginTop: 10 }}>
                    {generatedReport.summary.byCamera.map((entry) => (
                      <div key={entry.name} className="status-row">
                        <span>{entry.name}</span>
                        <span className="badge badge-blue">{entry.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Records Included in Export ({records.length})</h2>
                <p className="card-subtitle">
                  Preview of rows exported when clicking Export CSV
                </p>
              </div>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Detection ID</th>
                    <th>Object</th>
                    <th>Date &amp; Time</th>
                    <th>Camera</th>
                    <th>Confidence</th>
                    <th>Event Type</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((row) => (
                    <tr key={row.id}>
                      <td className="mono" style={{ color: "var(--accent-cyan)" }}>
                        {row.id}
                      </td>
                      <td style={{ textTransform: "capitalize", fontWeight: 600 }}>
                        {row.object}
                      </td>
                      <td style={{ color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                        {formatDateTime(row.timestamp)}
                      </td>
                      <td>{row.cameraName}</td>
                      <td className="mono">{formatConfidence(row.confidence)}</td>
                      <td>
                        <span className={`badge ${getEventTypeClass(row.eventType)}`}>
                          {row.eventType}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
