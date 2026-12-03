import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bell,
  CameraOff,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  Menu,
  Shield,
  X,
} from "lucide-react";
import { DATA_MODES } from "../config/apiConfig";
import { useDataSource } from "../context/DataSourceContext";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/detections", label: "Detection History", icon: History },
  { to: "/alerts", label: "Alerts", icon: Bell, showUnread: true },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/reports", label: "Reports", icon: FileSpreadsheet },
];

const PAGE_TITLES = {
  "/": {
    title: "Surveillance Overview",
    subtitle: "YOLOv8 detection metrics, anomaly summary, and system readiness",
  },
  "/detections": {
    title: "Detection History",
    subtitle: "Search, filter, and inspect archived object detection records",
  },
  "/alerts": {
    title: "Security Alerts",
    subtitle: "Review anomaly triggers, severity tiers, and acknowledgment status",
  },
  "/analytics": {
    title: "Detection Analytics",
    subtitle: "Temporal trends, category distribution, confidence, and camera comparison",
  },
  "/reports": {
    title: "Surveillance Reports",
    subtitle: "Generate date-bounded summaries and export CSV detection logs",
  },
};

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { dataMode, setDataMode, unreadAlertsCount } = useDataSource();
  const location = useLocation();
  const pageMeta = PAGE_TITLES[location.pathname] || PAGE_TITLES["/"];

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Shield size={20} />
          </div>
          <div>
            <div className="brand-title">SmartSurveillance</div>
            <div className="brand-subtitle">Deep Learning Results UI</div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ marginLeft: "auto" }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          <div className="nav-section-label">Monitoring</div>
          {NAV_ITEMS.map(({ to, label, icon: Icon, showUnread }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={18} className="nav-icon" />
              <span>{label}</span>
              {showUnread && unreadAlertsCount > 0 && (
                <span className="nav-badge">{unreadAlertsCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="integration-box">
            <div className="integration-title">
              <Activity size={15} style={{ color: "var(--accent-cyan)" }} />
              <span>Python Pipeline Bridge</span>
            </div>
            <p className="integration-desc">
              {dataMode === DATA_MODES.MOCK &&
                "Running on isolated sample data. Ready to connect to Flask REST API + SQLite."}
              {dataMode === DATA_MODES.WAITING &&
                "Simulating disconnected hardware: No camera connected / Waiting for detection data."}
              {dataMode === DATA_MODES.API &&
                "Live Flask API mode active. Querying configured backend endpoints."}
            </p>
          </div>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="page-heading">{pageMeta.title}</h1>
              <p className="page-subheading">{pageMeta.subtitle}</p>
            </div>
          </div>

          <div className="topbar-right">
            <div className="status-pill" title="No live video feed is attached to this results dashboard">
              <CameraOff size={14} style={{ color: "var(--text-muted)" }} />
              <span>No camera connected</span>
            </div>

            <div className="mode-switcher" role="group" aria-label="Data source mode">
              <button
                type="button"
                className={`mode-btn ${dataMode === DATA_MODES.MOCK ? "active" : ""}`}
                onClick={() => setDataMode(DATA_MODES.MOCK)}
              >
                Sample Data
              </button>
              <button
                type="button"
                className={`mode-btn ${dataMode === DATA_MODES.WAITING ? "active" : ""}`}
                onClick={() => setDataMode(DATA_MODES.WAITING)}
              >
                Waiting State
              </button>
              <button
                type="button"
                className={`mode-btn ${dataMode === DATA_MODES.API ? "active" : ""}`}
                onClick={() => setDataMode(DATA_MODES.API)}
              >
                Flask API
              </button>
            </div>

            <NavLink to="/alerts" className="icon-btn" aria-label="View alerts">
              <Bell size={18} />
              {unreadAlertsCount > 0 && <span className="icon-btn-dot" />}
            </NavLink>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
