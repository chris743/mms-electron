import { useState, useCallback } from 'react';
import { getApiUrl } from '../config/api';

const API_URL = getApiUrl();

export function usePrinterConfig() {
  const [configs, setConfigs] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch config for a specific printer
  const fetchConfig = useCallback(async (printerId) => {
    if (!printerId) return null;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/printer-configs/${printerId}`);
      const data = await response.json();

      if (data.success) {
        setConfigs((prev) => ({
          ...prev,
          [printerId]: data.config,
        }));
        return data.config;
      } else {
        return null;
      }
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch all printer configs
  const fetchAllConfigs = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/printer-configs`);
      const data = await response.json();

      if (data.success) {
        // Convert array to object keyed by printer_id
        const configsMap = {};
        data.configs.forEach((config) => {
          configsMap[config.printer_id] = config;
        });
        setConfigs(configsMap);
        return configsMap;
      }
      return {};
    } catch (err) {
      setError(err.message);
      return {};
    } finally {
      setLoading(false);
    }
  }, []);

  // Save config for a printer
  const saveConfig = useCallback(async (printerId, config) => {
    if (!printerId) return null;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/printer-configs/${printerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const data = await response.json();

      if (data.success) {
        setConfigs((prev) => ({
          ...prev,
          [printerId]: data.config,
        }));
        return data.config;
      }
      throw new Error(data.error || 'Failed to save config');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Clear config for a printer
  const clearConfig = useCallback(async (printerId) => {
    if (!printerId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/printer-configs/${printerId}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        setConfigs((prev) => {
          const newConfigs = { ...prev };
          delete newConfigs[printerId];
          return newConfigs;
        });
        return true;
      }
      throw new Error(data.error || 'Failed to clear config');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Get config for a printer from local state
  const getConfig = useCallback(
    (printerId) => {
      return configs[printerId] || null;
    },
    [configs]
  );

  return {
    configs,
    loading,
    error,
    fetchConfig,
    fetchAllConfigs,
    saveConfig,
    clearConfig,
    getConfig,
  };
}

export default usePrinterConfig;
