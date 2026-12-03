/**
 * Shared formatting, styling helper, and CSV export utilities.
 */

export function formatDateTime(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatShortDate(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
  });
}

export function formatIsoDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatConfidence(score) {
  if (typeof score !== "number" || Number.isNaN(score)) return "—";
  return `${(score * 100).toFixed(1)}%`;
}

export function getSeverityClass(severity) {
  switch ((severity || "").toLowerCase()) {
    case "high":
      return "badge-danger";
    case "medium":
      return "badge-warning";
    case "low":
      return "badge-info";
    default:
      return "badge-neutral";
  }
}

export function getEventTypeClass(eventType) {
  const normalized = (eventType || "").toLowerCase();
  if (
    normalized.includes("intrusion") ||
    normalized.includes("breach") ||
    normalized.includes("unauthorized")
  ) {
    return "badge-danger";
  }
  if (
    normalized.includes("loitering") ||
    normalized.includes("unattended") ||
    normalized.includes("anomaly")
  ) {
    return "badge-warning";
  }
  if (normalized.includes("motion")) {
    return "badge-cyan";
  }
  return "badge-blue";
}

function escapeCsvField(value) {
  const str = value == null ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function downloadDetectionsCsv(records, filenamePrefix = "surveillance-detections") {
  const headers = [
    "Detection ID",
    "Detected Object",
    "Date & Time",
    "Camera Name",
    "Confidence (%)",
    "Event Type",
    "Model",
  ];

  const rows = records.map((row) => [
    row.id,
    row.object,
    row.timestamp,
    row.cameraName,
    typeof row.confidence === "number" ? (row.confidence * 100).toFixed(1) : "",
    row.eventType,
    row.model || "yolov8n.pt",
  ]);

  const csvContent = [headers, ...rows]
    .map((line) => line.map(escapeCsvField).join(","))
    .join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = formatIsoDateInput(new Date());
  link.href = url;
  link.setAttribute("download", `${filenamePrefix}-${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
