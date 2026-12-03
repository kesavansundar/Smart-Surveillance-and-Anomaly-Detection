import { API_CONFIG, DATA_MODES } from "../config/apiConfig";
import {
  MOCK_ALERTS,
  MOCK_CAMERAS,
  MOCK_DETECTIONS,
} from "../data/mockSurveillanceData";

/**
 * In-memory copy of mock alerts so Read/Unread interactions work smoothly
 * in Sample Data mode without mutating the source module exports.
 */
let mockAlertsState = MOCK_ALERTS.map((item) => ({ ...item }));

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestJson(endpoint, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    API_CONFIG.requestTimeoutMs
  );

  try {
    const response = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const body = await response.json();
        detail = body.error || body.message || detail;
      } catch {
        // Keep HTTP status fallback when response is non-JSON
      }
      throw new Error(`Flask API error (${detail}) at ${endpoint}`);
    }

    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        `Request to Flask API timed out (${API_CONFIG.baseUrl}${endpoint}).`
      );
    }
    if (error instanceof TypeError) {
      throw new Error(
        `Unable to reach Flask API at ${API_CONFIG.baseUrl}. Ensure the Python backend is running or switch to Sample Data mode.`
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function isSameLocalDay(isoString, targetDate = new Date()) {
  const date = new Date(isoString);
  return (
    date.getFullYear() === targetDate.getFullYear() &&
    date.getMonth() === targetDate.getMonth() &&
    date.getDate() === targetDate.getDate()
  );
}

function buildMockActivitySeries(detections, alerts) {
  const buckets = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - i);
    const label = day.toLocaleDateString(undefined, {
      month: "short",
      day: "2-digit",
    });
    const dayDetections = detections.filter((d) => isSameLocalDay(d.timestamp, day));
    const dayAlerts = alerts.filter((a) => isSameLocalDay(a.timestamp, day));
    buckets.push({
      date: label,
      detections: dayDetections.length,
      people: dayDetections.filter((d) => d.object === "person").length,
      alerts: dayAlerts.length,
    });
  }
  return buckets;
}

function filterDetectionsList(detections, { search = "", objectType = "all", eventType = "all", startDate = "", endDate = "", camera = "all" } = {}) {
  const query = search.trim().toLowerCase();
  const startMs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null;
  const endMs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : null;

  return detections.filter((item) => {
    if (query) {
      const hay = `${item.id} ${item.object} ${item.cameraName} ${item.eventType}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (objectType !== "all" && item.object.toLowerCase() !== objectType.toLowerCase()) {
      return false;
    }
    if (eventType !== "all" && item.eventType.toLowerCase() !== eventType.toLowerCase()) {
      return false;
    }
    if (camera !== "all" && item.cameraName !== camera && item.cameraId !== camera) {
      return false;
    }
    const itemMs = new Date(item.timestamp).getTime();
    if (startMs !== null && itemMs < startMs) return false;
    if (endMs !== null && itemMs > endMs) return false;
    return true;
  });
}

/**
 * GET /api/dashboard
 */
export async function fetchDashboardStats({ dataMode = DATA_MODES.MOCK } = {}) {
  if (dataMode === DATA_MODES.API) {
    return requestJson("/dashboard");
  }

  await wait(240);

  if (dataMode === DATA_MODES.WAITING) {
    return {
      isSampleData: false,
      cameraConnected: false,
      statusMessage: "No camera connected · Waiting for detection data from Python pipeline",
      kpis: {
        totalDetections: 0,
        totalAlerts: 0,
        todaysDetections: 0,
        detectedPeople: 0,
        activeCameras: 0,
        configuredCameras: 0,
      },
      activitySeries: [],
      recentDetections: [],
      alertSummary: {
        high: 0,
        medium: 0,
        low: 0,
        unread: 0,
        recentAlerts: [],
      },
      cameras: [],
      systemHealth: {
        detectorModel: "yolov8n.pt",
        apiStatus: "Waiting",
        database: "SQLite (No records yet)",
        liveFeed: "No camera connected",
      },
    };
  }

  const todayDetections = MOCK_DETECTIONS.filter((d) => isSameLocalDay(d.timestamp));
  const detectedPeople = MOCK_DETECTIONS.filter((d) => d.object === "person").length;
  const unreadCount = mockAlertsState.filter((a) => !a.isRead).length;

  return {
    isSampleData: true,
    cameraConnected: false,
    statusMessage: "Sample dataset active · No live camera feed connected",
    kpis: {
      totalDetections: MOCK_DETECTIONS.length,
      totalAlerts: mockAlertsState.length,
      todaysDetections: todayDetections.length,
      detectedPeople,
      activeCameras: 0,
      configuredCameras: MOCK_CAMERAS.length,
    },
    activitySeries: buildMockActivitySeries(MOCK_DETECTIONS, mockAlertsState),
    recentDetections: MOCK_DETECTIONS.slice(0, 6),
    alertSummary: {
      high: mockAlertsState.filter((a) => a.severity === "High").length,
      medium: mockAlertsState.filter((a) => a.severity === "Medium").length,
      low: mockAlertsState.filter((a) => a.severity === "Low").length,
      unread: unreadCount,
      recentAlerts: mockAlertsState.slice(0, 4),
    },
    cameras: MOCK_CAMERAS,
    systemHealth: {
      detectorModel: "yolov8n.pt",
      apiStatus: "Sample Data Mode",
      database: "SQLite Schema Ready",
      liveFeed: "No camera connected",
    },
  };
}

/**
 * GET /api/detections
 */
export async function fetchDetectionHistory(params = {}, { dataMode = DATA_MODES.MOCK } = {}) {
  const {
    search = "",
    objectType = "all",
    eventType = "all",
    startDate = "",
    endDate = "",
    page = 1,
    pageSize = 8,
  } = params;

  if (dataMode === DATA_MODES.API) {
    const query = new URLSearchParams({
      search,
      objectType,
      eventType,
      startDate,
      endDate,
      page: String(page),
      pageSize: String(pageSize),
    });
    return requestJson(`/detections?${query.toString()}`);
  }

  await wait(220);

  if (dataMode === DATA_MODES.WAITING) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      availableObjects: [],
      availableEventTypes: [],
    };
  }

  const filtered = filterDetectionsList(MOCK_DETECTIONS, {
    search,
    objectType,
    eventType,
    startDate,
    endDate,
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(startIdx, startIdx + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
    availableObjects: [...new Set(MOCK_DETECTIONS.map((d) => d.object))].sort(),
    availableEventTypes: [...new Set(MOCK_DETECTIONS.map((d) => d.eventType))].sort(),
  };
}

/**
 * GET /api/alerts
 */
export async function fetchAlerts(params = {}, { dataMode = DATA_MODES.MOCK } = {}) {
  const { severity = "all", status = "all", search = "" } = params;

  if (dataMode === DATA_MODES.API) {
    const query = new URLSearchParams({ severity, status, search });
    return requestJson(`/alerts?${query.toString()}`);
  }

  await wait(200);

  if (dataMode === DATA_MODES.WAITING) {
    return {
      items: [],
      counts: { total: 0, unread: 0, high: 0, medium: 0, low: 0 },
    };
  }

  const q = search.trim().toLowerCase();
  const filtered = mockAlertsState.filter((alert) => {
    if (severity !== "all" && alert.severity.toLowerCase() !== severity.toLowerCase()) {
      return false;
    }
    if (status === "unread" && alert.isRead) return false;
    if (status === "read" && !alert.isRead) return false;
    if (q) {
      const hay = `${alert.id} ${alert.type} ${alert.cameraName} ${alert.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return {
    items: filtered,
    counts: {
      total: mockAlertsState.length,
      unread: mockAlertsState.filter((a) => !a.isRead).length,
      high: mockAlertsState.filter((a) => a.severity === "High").length,
      medium: mockAlertsState.filter((a) => a.severity === "Medium").length,
      low: mockAlertsState.filter((a) => a.severity === "Low").length,
    },
  };
}

/**
 * PATCH /api/alerts/:id
 */
export async function updateAlertReadStatus(alertId, isRead, { dataMode = DATA_MODES.MOCK } = {}) {
  if (dataMode === DATA_MODES.API) {
    return requestJson(`/alerts/${encodeURIComponent(alertId)}`, {
      method: "PATCH",
      body: JSON.stringify({ isRead }),
    });
  }

  mockAlertsState = mockAlertsState.map((alert) =>
    alert.id === alertId ? { ...alert, isRead } : alert
  );
  return { id: alertId, isRead };
}

/**
 * POST /api/alerts/mark-all-read
 */
export async function markAllAlertsAsRead({ dataMode = DATA_MODES.MOCK } = {}) {
  if (dataMode === DATA_MODES.API) {
    return requestJson("/alerts/mark-all-read", { method: "POST" });
  }

  mockAlertsState = mockAlertsState.map((alert) => ({ ...alert, isRead: true }));
  return { updated: mockAlertsState.length };
}

/**
 * GET /api/analytics
 */
export async function fetchAnalytics(params = {}, { dataMode = DATA_MODES.MOCK } = {}) {
  const { days = 14, granularity = "daily", startDate = "", endDate = "" } = params;

  if (dataMode === DATA_MODES.API) {
    const query = new URLSearchParams({
      days: String(days),
      granularity,
      startDate,
      endDate,
    });
    return requestJson(`/analytics?${query.toString()}`);
  }

  await wait(240);

  if (dataMode === DATA_MODES.WAITING) {
    return {
      trendSeries: [],
      categoryDistribution: [],
      alertFrequency: [],
      confidenceStats: { average: 0, min: 0, max: 0, highConfidenceRatio: 0 },
      confidenceBuckets: [],
      cameraComparison: [],
    };
  }

  const now = new Date();
  const effectiveStart = startDate || new Date(now.getTime() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const filteredDetections = filterDetectionsList(MOCK_DETECTIONS, {
    startDate: effectiveStart,
    endDate,
  });

  const filteredAlerts = mockAlertsState.filter((a) => {
    const t = new Date(a.timestamp).getTime();
    const s = effectiveStart ? new Date(`${effectiveStart}T00:00:00`).getTime() : 0;
    const e = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : Infinity;
    return t >= s && t <= e;
  });

  // Daily or weekly trend series
  const trendMap = new Map();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key =
      granularity === "weekly"
        ? `Week ${Math.max(1, Math.ceil((days - i) / 7))}`
        : d.toLocaleDateString(undefined, { month: "short", day: "2-digit" });
    if (!trendMap.has(key)) {
      trendMap.set(key, { period: key, detections: 0, people: 0, alerts: 0 });
    }
  }

  filteredDetections.forEach((d) => {
    const dt = new Date(d.timestamp);
    let key;
    if (granularity === "weekly") {
      const diffDays = Math.floor((now.getTime() - dt.getTime()) / 86400000);
      const weekNum = Math.max(1, Math.ceil((days - Math.min(days - 1, diffDays)) / 7));
      key = `Week ${weekNum}`;
    } else {
      key = dt.toLocaleDateString(undefined, { month: "short", day: "2-digit" });
    }
    const bucket = trendMap.get(key);
    if (bucket) {
      bucket.detections += 1;
      if (d.object === "person") bucket.people += 1;
    }
  });

  filteredAlerts.forEach((a) => {
    const dt = new Date(a.timestamp);
    let key;
    if (granularity === "weekly") {
      const diffDays = Math.floor((now.getTime() - dt.getTime()) / 86400000);
      const weekNum = Math.max(1, Math.ceil((days - Math.min(days - 1, diffDays)) / 7));
      key = `Week ${weekNum}`;
    } else {
      key = dt.toLocaleDateString(undefined, { month: "short", day: "2-digit" });
    }
    const bucket = trendMap.get(key);
    if (bucket) bucket.alerts += 1;
  });

  // Category distribution
  const categoryCounts = new Map();
  filteredDetections.forEach((d) => {
    categoryCounts.set(d.object, (categoryCounts.get(d.object) || 0) + 1);
  });
  const categoryDistribution = Array.from(categoryCounts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Alert frequency by day/severity
  const alertByDay = new Map();
  filteredAlerts.forEach((a) => {
    const label = new Date(a.timestamp).toLocaleDateString(undefined, {
      month: "short",
      day: "2-digit",
    });
    if (!alertByDay.has(label)) {
      alertByDay.set(label, { date: label, High: 0, Medium: 0, Low: 0 });
    }
    alertByDay.get(label)[a.severity] += 1;
  });

  // Confidence stats & buckets
  const confs = filteredDetections.map((d) => d.confidence);
  const avg = confs.length ? confs.reduce((acc, v) => acc + v, 0) / confs.length : 0;
  const min = confs.length ? Math.min(...confs) : 0;
  const max = confs.length ? Math.max(...confs) : 0;
  const highRatio = confs.length
    ? confs.filter((c) => c >= 0.9).length / confs.length
    : 0;

  const confidenceBuckets = [
    { range: "70–79%", count: confs.filter((c) => c >= 0.7 && c < 0.8).length },
    { range: "80–89%", count: confs.filter((c) => c >= 0.8 && c < 0.9).length },
    { range: "90–94%", count: confs.filter((c) => c >= 0.9 && c < 0.95).length },
    { range: "95–100%", count: confs.filter((c) => c >= 0.95).length },
  ];

  // Camera comparison
  const cameraComparison = MOCK_CAMERAS.map((cam) => {
    const camDetections = filteredDetections.filter((d) => d.cameraId === cam.id);
    const camAlerts = filteredAlerts.filter((a) => a.cameraName.includes(cam.id));
    return {
      camera: cam.id,
      cameraName: cam.name,
      detections: camDetections.length,
      people: camDetections.filter((d) => d.object === "person").length,
      alerts: camAlerts.length,
    };
  });

  return {
    trendSeries: Array.from(trendMap.values()),
    categoryDistribution,
    alertFrequency: Array.from(alertByDay.values()).reverse(),
    confidenceStats: {
      average: avg,
      min,
      max,
      highConfidenceRatio: highRatio,
    },
    confidenceBuckets,
    cameraComparison,
  };
}

/**
 * GET /api/reports
 */
export async function fetchReportSummary(params = {}, { dataMode = DATA_MODES.MOCK } = {}) {
  const { startDate = "", endDate = "", camera = "all", objectType = "all" } = params;

  if (dataMode === DATA_MODES.API) {
    const query = new URLSearchParams({ startDate, endDate, camera, objectType });
    return requestJson(`/reports?${query.toString()}`);
  }

  await wait(220);

  if (dataMode === DATA_MODES.WAITING) {
    return {
      records: [],
      summary: {
        totalDetections: 0,
        uniqueObjects: 0,
        avgConfidence: 0,
        anomalyCount: 0,
        topCamera: "None",
        topObject: "None",
        byObject: [],
        byCamera: [],
      },
      cameras: [],
      objects: [],
    };
  }

  const records = filterDetectionsList(MOCK_DETECTIONS, {
    startDate,
    endDate,
    camera,
    objectType,
  });

  const objCounts = new Map();
  const camCounts = new Map();
  records.forEach((r) => {
    objCounts.set(r.object, (objCounts.get(r.object) || 0) + 1);
    camCounts.set(r.cameraName, (camCounts.get(r.cameraName) || 0) + 1);
  });

  const byObject = Array.from(objCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const byCamera = Array.from(camCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const avgConfidence = records.length
    ? records.reduce((sum, r) => sum + r.confidence, 0) / records.length
    : 0;

  const anomalyCount = records.filter((r) => r.eventType !== "Normal").length;

  return {
    records,
    summary: {
      totalDetections: records.length,
      uniqueObjects: byObject.length,
      avgConfidence,
      anomalyCount,
      topCamera: byCamera[0]?.name || "—",
      topObject: byObject[0]?.name || "—",
      byObject,
      byCamera,
    },
    cameras: MOCK_CAMERAS.map((c) => c.name),
    objects: [...new Set(MOCK_DETECTIONS.map((d) => d.object))].sort(),
  };
}
