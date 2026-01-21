import { useState, useEffect, useCallback, useRef } from 'react';
import { getApiUrl } from '../config/api';

export function useScannerAPI(apiUrl = getApiUrl(), pollInterval = 2000) {
  const [scannerStatus, setScannerStatus] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const pollRef = useRef(null);

  // Fetch all scanner connection statuses
  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch(`${apiUrl}/api/scanners/status`);
      const data = await response.json();
      if (data.success) {
        setScannerStatus(data.status);
      }
      return data;
    } catch (err) {
      console.error('Failed to fetch scanner status:', err);
      return { success: false, error: err.message };
    }
  }, [apiUrl]);

  // Get status for a specific scanner
  const getScannerStatus = useCallback(
    async (scannerId) => {
      try {
        const response = await fetch(`${apiUrl}/api/scanners/${scannerId}/status`);
        const data = await response.json();
        if (data.success) {
          setScannerStatus((prev) => ({
            ...prev,
            [scannerId]: data.status,
          }));
        }
        return data;
      } catch (err) {
        console.error('Failed to fetch scanner status:', err);
        return { success: false, error: err.message };
      }
    },
    [apiUrl]
  );

  // Connect to a scanner
  const connectScanner = useCallback(
    async (scannerId) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${apiUrl}/api/scanners/${scannerId}/connect`, {
          method: 'POST',
        });
        const data = await response.json();
        if (!data.success) {
          setError(data.error || 'Failed to connect');
        }
        // Refresh status after connecting
        await fetchStatus();
        return data;
      } catch (err) {
        setError(err.message);
        return { success: false, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [apiUrl, fetchStatus]
  );

  // Disconnect from a scanner
  const disconnectScanner = useCallback(
    async (scannerId) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${apiUrl}/api/scanners/${scannerId}/disconnect`, {
          method: 'POST',
        });
        const data = await response.json();
        if (!data.success) {
          setError(data.error || 'Failed to disconnect');
        }
        // Refresh status after disconnecting
        await fetchStatus();
        return data;
      } catch (err) {
        setError(err.message);
        return { success: false, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [apiUrl, fetchStatus]
  );

  // Test scanner connection (one-shot)
  const testConnection = useCallback(
    async (scannerId) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${apiUrl}/api/scanners/${scannerId}/test`, {
          method: 'POST',
        });
        const data = await response.json();
        if (!data.success) {
          setError(data.message || 'Connection test failed');
        }
        return data;
      } catch (err) {
        setError(err.message);
        return { success: false, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [apiUrl]
  );

  // Start polling for status updates
  const startPolling = useCallback(() => {
    if (pollRef.current) return; // Already polling

    // Initial fetch
    fetchStatus();

    // Set up interval
    pollRef.current = setInterval(() => {
      fetchStatus();
    }, pollInterval);
  }, [fetchStatus, pollInterval]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  // Helper to get status for a specific scanner from the cached state
  const getStatusForScanner = useCallback(
    (scannerId) => {
      return scannerStatus[scannerId] || {
        status: 'unknown',
        connected: false,
        lastActivity: null,
        lastError: null,
        errorCount: 0,
      };
    },
    [scannerStatus]
  );

  return {
    scannerStatus,
    loading,
    error,
    fetchStatus,
    getScannerStatus,
    connectScanner,
    disconnectScanner,
    testConnection,
    startPolling,
    stopPolling,
    getStatusForScanner,
  };
}

export default useScannerAPI;
