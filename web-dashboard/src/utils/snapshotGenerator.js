/**
 * Generates lightweight SVG detection snapshot previews with YOLOv8-style
 * bounding boxes. Used strictly as offline sample detection thumbnails—never
 * as simulated live camera streams.
 */

const OBJECT_COLORS = {
  person: "#22d3ee",
  vehicle: "#3b82f6",
  backpack: "#f59e0b",
  package: "#a855f7",
  bicycle: "#10b981",
  motorcycle: "#38bdf8",
};

export function createSnapshotSvg({
  detectionId,
  objectLabel,
  confidence,
  cameraName,
  timestampLabel,
  eventType,
  box = { x: 110, y: 44, w: 96, h: 112 },
}) {
  const color = OBJECT_COLORS[objectLabel?.toLowerCase()] || "#22d3ee";
  const isAlert = [
    "Intrusion",
    "Unauthorized Entry",
    "Perimeter Breach",
    "Unattended Object",
    "Loitering",
    "Crowd Anomaly",
  ].includes(eventType);
  const accent = isAlert ? "#f43f5e" : color;
  const confText = `${Math.round((confidence || 0.85) * 100)}%`;
  const safeCamera = escapeXml(cameraName || "CAM-01");
  const safeId = escapeXml(detectionId || "DET-0000");
  const safeObj = escapeXml(`${objectLabel || "object"} ${confText}`);
  const safeTime = escapeXml(timestampLabel || "");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070e1d"/>
      <stop offset="100%" stop-color="#0f1b33"/>
    </linearGradient>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" stroke-width="0.6"/>
    </pattern>
  </defs>
  <rect width="320" height="180" fill="url(#bg)"/>
  <rect width="320" height="180" fill="url(#grid)" opacity="0.65"/>
  <path d="M0 142 L95 110 L225 110 L320 142" fill="none" stroke="#1e3a5f" stroke-width="1.2"/>
  <rect x="28" y="34" width="54" height="84" rx="2" fill="#0b162b" stroke="#1e293b"/>
  <rect x="236" y="42" width="58" height="72" rx="2" fill="#0b162b" stroke="#1e293b"/>
  <rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="${accent}" fill-opacity="0.10" stroke="${accent}" stroke-width="2" rx="3"/>
  <rect x="${box.x}" y="${Math.max(6, box.y - 18)}" width="106" height="18" rx="3" fill="${accent}"/>
  <text x="${box.x + 6}" y="${Math.max(18, box.y - 5)}" fill="#04101f" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">${safeObj}</text>
  <rect x="8" y="8" width="134" height="18" rx="4" fill="#020617" fill-opacity="0.8"/>
  <text x="14" y="20" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="9">${safeCamera} · ${safeId}</text>
  <rect x="8" y="154" width="194" height="18" rx="4" fill="#020617" fill-opacity="0.8"/>
  <text x="14" y="166" fill="#64748b" font-family="JetBrains Mono, monospace" font-size="9">SAMPLE SNAPSHOT · ${safeTime}</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
