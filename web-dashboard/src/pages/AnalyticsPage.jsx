import { useState } from "react";
import { Award, BarChart3, Gauge, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import StatCard from "../components/StatCard";
import { EmptyState, ErrorBanner, LoadingState } from "../components/StateFeedback";
import { DATA_MODES } from "../config/apiConfig";
import { useDataSource } from "../context/DataSourceContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { fetchAnalytics } from "../services/surveillanceApi";
import { formatConfidence } from "../utils/formatters";

const PIE_COLORS = ["#22d3ee", "#3b82f6", "#f59e0b", "#a855f7", "#10b981", "#f43f5e"];

const TOOLTIP_STYLE = {
  backgroundColor: "#0b1324",
  border: "1px solid rgba(34, 211, 238, 0.35)",
  borderRadius: 10,
  color: "#f1f5f9",
};

export default function AnalyticsPage() {
  const { dataMode, setDataMode } = useDataSource();
  const [days, setDays] = useState(14);
  const [granularity, setGranularity] = useState("daily");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data, loading, error, reload } = useDashboardResource(
    () => fetchAnalytics({ days, granularity, startDate, endDate }, { dataMode }),
    [dataMode, days, granularity, startDate, endDate]
  );

  const stats = data?.confidenceStats || {
    average: 0,
    min: 0,
    max: 0,
    highConfidenceRatio: 0,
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
            <h2 className="card-title">Analytics Filters</h2>
            <p className="card-subtitle">
              Inspect daily/weekly detection patterns, object distribution, and confidence metrics
            </p>
          </div>
        </div>

        <div className="toolbar">
          <div className="field-group">
            <label className="field-label" htmlFor="ana-range">
              Window Preset
            </label>
            <select
              id="ana-range"
              className="select"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              <option value={7}>Last 7 Days</option>
              <option value={14}>Last 14 Days</option>
              <option value={30}>Last 30 Days</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="ana-granularity">
              Trend Granularity
            </label>
            <select
              id="ana-granularity"
              className="select"
              value={granularity}
              onChange={(e) => setGranularity(e.target.value)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="ana-start">
              Custom Start Date
            </label>
            <input
              id="ana-start"
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="ana-end">
              Custom End Date
            </label>
            <input
              id="ana-end"
              type="date"
              className="input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingState message="Computing analytics..." />
      ) : !data?.trendSeries?.length && !data?.categoryDistribution?.length ? (
        <EmptyState
          title="Waiting for detection data"
          description="Analytics charts require stored detection history from SQLite or Sample Data mode."
          icon={BarChart3}
        />
      ) : (
        <>
          <section className="kpi-grid-4">
            <StatCard
              label="Average Confidence"
              value={formatConfidence(stats.average)}
              meta="Mean YOLOv8 detection score"
              icon={Gauge}
              tone="cyan"
            />
            <StatCard
              label="Peak Confidence"
              value={formatConfidence(stats.max)}
              meta="Highest observed prediction"
              icon={Award}
              tone="success"
            />
            <StatCard
              label="Minimum Confidence"
              value={formatConfidence(stats.min)}
              meta="Above threshold floor"
              icon={TrendingUp}
              tone="warning"
            />
            <StatCard
              label="High-Confidence (>=90%)"
              value={formatConfidence(stats.highConfidenceRatio)}
              meta="Share of reliable detections"
              icon={BarChart3}
              tone="blue"
            />
          </section>

          <section className="dashboard-grid-equal">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">
                    {granularity === "weekly" ? "Weekly" : "Daily"} Detection Trends
                  </h2>
                  <p className="card-subtitle">Total detections, person matches, and alerts</p>
                </div>
              </div>
              <div style={{ width: "100%", height: 290 }}>
                <ResponsiveContainer>
                  <LineChart data={data.trendSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="period" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <Line type="monotone" dataKey="detections" name="Detections" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="people" name="People" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="alerts" name="Alerts" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Object Category Distribution</h2>
                  <p className="card-subtitle">Share of detected classes in selected period</p>
                </div>
              </div>
              <div style={{ width: "100%", height: 290 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={data.categoryDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={102}
                      paddingAngle={3}
                    >
                      {data.categoryDistribution.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Alert Frequency by Severity</h2>
                  <p className="card-subtitle">Daily breakdown of High, Medium, and Low alerts</p>
                </div>
              </div>
              <div style={{ width: "100%", height: 290 }}>
                <ResponsiveContainer>
                  <BarChart data={data.alertFrequency} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <Bar dataKey="High" stackId="sev" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Medium" stackId="sev" fill="#f59e0b" />
                    <Bar dataKey="Low" stackId="sev" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Confidence Distribution &amp; Camera Comparison</h2>
                  <p className="card-subtitle">Detections and alerts grouped by camera zone</p>
                </div>
              </div>
              <div style={{ width: "100%", height: 290 }}>
                <ResponsiveContainer>
                  <BarChart data={data.cameraComparison} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="camera" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <Bar dataKey="detections" name="Total Detections" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="people" name="People" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="alerts" name="Alerts" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Confidence Score Brackets</h2>
                <p className="card-subtitle">Distribution of model confidence scores across buckets</p>
              </div>
            </div>
            <div style={{ width: "100%", height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={data.confidenceBuckets} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="range" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" name="Detections" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </>
  );
}
