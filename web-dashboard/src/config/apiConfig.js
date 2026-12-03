/**
 * Configuration for connecting the React dashboard to the Python Flask REST API.
 * Set VITE_USE_MOCK_DATA=false and VITE_API_BASE_URL in .env when integrating
 * with the live Flask + SQLite backend.
 */
export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, ""),
  useMockByDefault: import.meta.env.VITE_USE_MOCK_DATA !== "false",
  requestTimeoutMs: 8000,
};

export const DATA_MODES = {
  MOCK: "mock",
  API: "api",
  WAITING: "waiting",
};
