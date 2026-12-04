import { createSnapshotSvg } from "../utils/snapshotGenerator";

/**
 * Isolated sample dataset for offline UI development and demonstration.
 * Dates are anchored relative to the current date so Today / 7D / 30D views
 * always contain realistic surveillance records without live hardware.
 */

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgoAt(days, hour, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export const MOCK_CAMERAS = [
  {
    id: "CAM-01",
    name: "Main Entrance Gate",
    location: "North Lobby",
    source: "Sample Dataset (No Live Stream)",
    status: "standby",
    model: "yolov8n.pt",
    lastEventAt: hoursAgo(0.4),
    detectionsCount: 42,
  },
  {
    id: "CAM-02",
    name: "Parking Lot West",
    location: "Exterior Level 1",
    source: "Sample Dataset (No Live Stream)",
    status: "standby",
    model: "yolov8n.pt",
    lastEventAt: hoursAgo(1.2),
    detectionsCount: 31,
  },
  {
    id: "CAM-03",
    name: "Server Corridor",
    location: "Floor 2 Restricted",
    source: "Sample Dataset (No Live Stream)",
    status: "standby",
    model: "yolov8n.pt",
    lastEventAt: hoursAgo(2.5),
    detectionsCount: 18,
  },
  {
    id: "CAM-04",
    name: "Loading Bay South",
    location: "Rear Dock",
    source: "Sample Dataset (No Live Stream)",
    status: "disconnected",
    model: "yolov8n.pt",
    lastEventAt: daysAgoAt(1, 22, 14),
    detectionsCount: 15,
  },
];

const RAW_DETECTIONS = [
  { id: "DET-1042", object: "person", timestamp: hoursAgo(0.4), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.94, eventType: "Intrusion", box: { x: 118, y: 40, w: 72, h: 114 } },
  { id: "DET-1041", object: "vehicle", timestamp: hoursAgo(1.1), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.91, eventType: "Motion", box: { x: 76, y: 66, w: 148, h: 74 } },
  { id: "DET-1040", object: "person", timestamp: hoursAgo(1.6), cameraId: "CAM-03", cameraName: "Server Corridor", confidence: 0.89, eventType: "Unauthorized Entry", box: { x: 132, y: 42, w: 66, h: 112 } },
  { id: "DET-1039", object: "backpack", timestamp: hoursAgo(2.2), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.84, eventType: "Unattended Object", box: { x: 148, y: 92, w: 54, h: 52 } },
  { id: "DET-1038", object: "person", timestamp: hoursAgo(3.0), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.96, eventType: "Normal", box: { x: 96, y: 38, w: 74, h: 116 } },
  { id: "DET-1037", object: "person", timestamp: hoursAgo(4.2), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.88, eventType: "Loitering", box: { x: 162, y: 46, w: 68, h: 108 } },
  { id: "DET-1036", object: "motorcycle", timestamp: hoursAgo(5.4), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.82, eventType: "Motion", box: { x: 98, y: 74, w: 110, h: 66 } },
  { id: "DET-1035", object: "person", timestamp: hoursAgo(6.1), cameraId: "CAM-03", cameraName: "Server Corridor", confidence: 0.92, eventType: "Normal", box: { x: 120, y: 40, w: 70, h: 112 } },
  { id: "DET-1034", object: "package", timestamp: daysAgoAt(1, 22, 14), cameraId: "CAM-04", cameraName: "Loading Bay South", confidence: 0.79, eventType: "Unattended Object", box: { x: 124, y: 94, w: 64, h: 48 } },
  { id: "DET-1033", object: "person", timestamp: daysAgoAt(1, 19, 40), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.93, eventType: "Crowd Anomaly", box: { x: 84, y: 42, w: 130, h: 110 } },
  { id: "DET-1032", object: "vehicle", timestamp: daysAgoAt(1, 16, 15), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.95, eventType: "Normal", box: { x: 70, y: 68, w: 156, h: 72 } },
  { id: "DET-1031", object: "person", timestamp: daysAgoAt(1, 11, 5), cameraId: "CAM-03", cameraName: "Server Corridor", confidence: 0.86, eventType: "Unauthorized Entry", box: { x: 138, y: 44, w: 64, h: 108 } },
  { id: "DET-1030", object: "bicycle", timestamp: daysAgoAt(2, 18, 22), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.77, eventType: "Motion", box: { x: 102, y: 72, w: 108, h: 70 } },
  { id: "DET-1029", object: "person", timestamp: daysAgoAt(2, 14, 10), cameraId: "CAM-04", cameraName: "Loading Bay South", confidence: 0.90, eventType: "Perimeter Breach", box: { x: 112, y: 38, w: 76, h: 116 } },
  { id: "DET-1028", object: "vehicle", timestamp: daysAgoAt(2, 9, 50), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.94, eventType: "Normal", box: { x: 80, y: 66, w: 150, h: 74 } },
  { id: "DET-1027", object: "person", timestamp: daysAgoAt(3, 21, 30), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.91, eventType: "Loitering", box: { x: 122, y: 40, w: 72, h: 114 } },
  { id: "DET-1026", object: "person", timestamp: daysAgoAt(3, 15, 45), cameraId: "CAM-03", cameraName: "Server Corridor", confidence: 0.87, eventType: "Normal", box: { x: 128, y: 42, w: 68, h: 112 } },
  { id: "DET-1025", object: "backpack", timestamp: daysAgoAt(4, 17, 12), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.81, eventType: "Unattended Object", box: { x: 140, y: 90, w: 58, h: 52 } },
  { id: "DET-1024", object: "person", timestamp: daysAgoAt(4, 10, 18), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.95, eventType: "Normal", box: { x: 110, y: 40, w: 74, h: 112 } },
  { id: "DET-1023", object: "vehicle", timestamp: daysAgoAt(5, 20, 5), cameraId: "CAM-04", cameraName: "Loading Bay South", confidence: 0.89, eventType: "Perimeter Breach", box: { x: 74, y: 64, w: 152, h: 78 } },
  { id: "DET-1022", object: "person", timestamp: daysAgoAt(5, 13, 33), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.92, eventType: "Normal", box: { x: 116, y: 38, w: 72, h: 114 } },
  { id: "DET-1021", object: "person", timestamp: daysAgoAt(6, 23, 11), cameraId: "CAM-03", cameraName: "Server Corridor", confidence: 0.90, eventType: "Intrusion", box: { x: 124, y: 42, w: 70, h: 112 } },
  { id: "DET-1020", object: "package", timestamp: daysAgoAt(6, 14, 27), cameraId: "CAM-04", cameraName: "Loading Bay South", confidence: 0.76, eventType: "Motion", box: { x: 130, y: 92, w: 62, h: 50 } },
  { id: "DET-1019", object: "person", timestamp: daysAgoAt(7, 18, 48), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.93, eventType: "Normal", box: { x: 114, y: 40, w: 74, h: 114 } },
  { id: "DET-1018", object: "vehicle", timestamp: daysAgoAt(8, 12, 16), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.96, eventType: "Normal", box: { x: 78, y: 66, w: 148, h: 74 } },
  { id: "DET-1017", object: "person", timestamp: daysAgoAt(9, 22, 4), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.85, eventType: "Loitering", box: { x: 126, y: 44, w: 68, h: 110 } },
  { id: "DET-1016", object: "person", timestamp: daysAgoAt(10, 16, 40), cameraId: "CAM-03", cameraName: "Server Corridor", confidence: 0.91, eventType: "Unauthorized Entry", box: { x: 122, y: 42, w: 72, h: 112 } },
  { id: "DET-1015", object: "motorcycle", timestamp: daysAgoAt(11, 15, 25), cameraId: "CAM-02", cameraName: "Parking Lot West", confidence: 0.83, eventType: "Motion", box: { x: 98, y: 74, w: 110, h: 66 } },
  { id: "DET-1014", object: "person", timestamp: daysAgoAt(12, 11, 9), cameraId: "CAM-01", cameraName: "Main Entrance Gate", confidence: 0.94, eventType: "Normal", box: { x: 116, y: 40, w: 72, h: 114 } },
  { id: "DET-1013", object: "person", timestamp: daysAgoAt(13, 19, 52), cameraId: "CAM-04", cameraName: "Loading Bay South", confidence: 0.88, eventType: "Motion", box: { x: 120, y: 42, w: 70, h: 112 } },
];

export const MOCK_DETECTIONS = RAW_DETECTIONS.map((item) => {
  const shortTime = new Date(item.timestamp).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  return {
    ...item,
    model: "yolov8n.pt",
    snapshotUrl: createSnapshotSvg({
      detectionId: item.id,
      objectLabel: item.object,
      confidence: item.confidence,
      cameraName: item.cameraId,
      timestampLabel: shortTime,
      eventType: item.eventType,
      box: item.box,
    }),
  };
});

const detectionById = Object.fromEntries(MOCK_DETECTIONS.map((d) => [d.id, d]));

export const MOCK_ALERTS = [
  {
    id: "ALT-501",
    detectionId: "DET-1042",
    type: "Perimeter Intrusion",
    severity: "High",
    timestamp: detectionById["DET-1042"].timestamp,
    cameraName: "Main Entrance Gate (CAM-01)",
    description: "Person detected crossing restricted entrance boundary with 94% confidence outside scheduled access hours.",
    snapshotUrl: detectionById["DET-1042"].snapshotUrl,
    isRead: false,
  },
  {
    id: "ALT-500",
    detectionId: "DET-1040",
    type: "Unauthorized Entry",
    severity: "High",
    timestamp: detectionById["DET-1040"].timestamp,
    cameraName: "Server Corridor (CAM-03)",
    description: "Unrecognized individual detected inside restricted Floor 2 server corridor zone.",
    snapshotUrl: detectionById["DET-1040"].snapshotUrl,
    isRead: false,
  },
  {
    id: "ALT-499",
    detectionId: "DET-1039",
    type: "Unattended Object",
    severity: "Medium",
    timestamp: detectionById["DET-1039"].timestamp,
    cameraName: "Main Entrance Gate (CAM-01)",
    description: "Stationary backpack identified near main lobby checkpoint for longer than cooldown threshold.",
    snapshotUrl: detectionById["DET-1039"].snapshotUrl,
    isRead: false,
  },
  {
    id: "ALT-498",
    detectionId: "DET-1037",
    type: "Loitering Detected",
    severity: "Medium",
    timestamp: detectionById["DET-1037"].timestamp,
    cameraName: "Parking Lot West (CAM-02)",
    description: "Subject remained near west vehicle access lane across consecutive detection frames.",
    snapshotUrl: detectionById["DET-1037"].snapshotUrl,
    isRead: true,
  },
  {
    id: "ALT-497",
    detectionId: "DET-1034",
    type: "After-Hours Object",
    severity: "Low",
    timestamp: detectionById["DET-1034"].timestamp,
    cameraName: "Loading Bay South (CAM-04)",
    description: "Package detected in loading bay after dock closure.",
    snapshotUrl: detectionById["DET-1034"].snapshotUrl,
    isRead: true,
  },
  {
    id: "ALT-496",
    detectionId: "DET-1033",
    type: "Crowd Anomaly",
    severity: "Medium",
    timestamp: detectionById["DET-1033"].timestamp,
    cameraName: "Main Entrance Gate (CAM-01)",
    description: "Elevated group density detected near north lobby entrance.",
    snapshotUrl: detectionById["DET-1033"].snapshotUrl,
    isRead: true,
  },
  {
    id: "ALT-495",
    detectionId: "DET-1029",
    type: "Perimeter Breach",
    severity: "High",
    timestamp: detectionById["DET-1029"].timestamp,
    cameraName: "Loading Bay South (CAM-04)",
    description: "Motion and human silhouette detected along rear perimeter fence.",
    snapshotUrl: detectionById["DET-1029"].snapshotUrl,
    isRead: true,
  },
  {
    id: "ALT-494",
    detectionId: "DET-1027",
    type: "Loitering Detected",
    severity: "Low",
    timestamp: detectionById["DET-1027"].timestamp,
    cameraName: "Main Entrance Gate (CAM-01)",
    description: "Extended dwell time observed near lobby exterior doorway.",
    snapshotUrl: detectionById["DET-1027"].snapshotUrl,
    isRead: true,
  },
  {
    id: "ALT-493",
    detectionId: "DET-1021",
    type: "Intrusion Alert",
    severity: "High",
    timestamp: detectionById["DET-1021"].timestamp,
    cameraName: "Server Corridor (CAM-03)",
    description: "Late-night person detection triggered email alert dispatch cooldown.",
    snapshotUrl: detectionById["DET-1021"].snapshotUrl,
    isRead: true,
  },
];
