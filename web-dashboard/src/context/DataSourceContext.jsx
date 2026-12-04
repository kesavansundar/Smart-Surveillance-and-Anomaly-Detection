import { createContext, useContext, useState } from "react";
import { API_CONFIG, DATA_MODES } from "../config/apiConfig";

const DataSourceContext = createContext(null);

export function DataSourceProvider({ children }) {
  const [dataMode, setDataMode] = useState(
    API_CONFIG.useMockByDefault ? DATA_MODES.MOCK : DATA_MODES.API
  );
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date().toISOString());

  const markSynced = () => setLastSyncedAt(new Date().toISOString());

  return (
    <DataSourceContext.Provider
      value={{
        dataMode,
        setDataMode,
        unreadAlertsCount,
        setUnreadAlertsCount,
        lastSyncedAt,
        markSynced,
      }}
    >
      {children}
    </DataSourceContext.Provider>
  );
}

export function useDataSource() {
  const ctx = useContext(DataSourceContext);
  if (!ctx) {
    throw new Error("useDataSource must be used inside DataSourceProvider");
  }
  return ctx;
}
