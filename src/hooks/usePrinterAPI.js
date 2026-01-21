import { useState, useEffect, useCallback } from 'react';
import { getApiUrl } from '../config/api';

export function usePrinterAPI(apiUrl = getApiUrl()) {
  const [printers, setPrinters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch printers list
  const fetchPrinters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${apiUrl}/api/printers`);
      const data = await response.json();
      if (data.success) {
        setPrinters(data.printers);
      } else {
        setError(data.error || 'Failed to fetch printers');
      }
    } catch (err) {
      setError(err.message);
      setPrinters([]);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  // Load printers on mount
  useEffect(() => {
    fetchPrinters();
  }, [fetchPrinters]);

  // Add new printer
  const addPrinter = useCallback(
    async (ip, name, description = '') => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${apiUrl}/api/printers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ip, name, description }),
        });
        const data = await response.json();
        if (data.success) {
          await fetchPrinters();
          return data;
        } else {
          throw new Error(data.error || 'Failed to add printer');
        }
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [apiUrl, fetchPrinters]
  );

  // Update printer
  const updatePrinter = useCallback(
    async (printerId, updates) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${apiUrl}/api/printers/${printerId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });
        const data = await response.json();
        if (data.success) {
          await fetchPrinters();
          return data;
        } else {
          throw new Error(data.error || 'Failed to update printer');
        }
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [apiUrl, fetchPrinters]
  );

  // Delete printer
  const deletePrinter = useCallback(
    async (printerId) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${apiUrl}/api/printers/${printerId}`, {
          method: 'DELETE',
        });
        const data = await response.json();
        if (data.success) {
          await fetchPrinters();
          return data;
        } else {
          throw new Error(data.error || 'Failed to delete printer');
        }
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [apiUrl, fetchPrinters]
  );

  // Print label
  const printLabel = useCallback(
    async (printerId, zpl) => {
      if (!printerId) {
        throw new Error('No printer selected');
      }

      const response = await fetch(`${apiUrl}/api/printers/${printerId}/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zpl }),
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || 'Print failed');
      }

      return data;
    },
    [apiUrl]
  );

  // Check printer status
  const checkPrinterStatus = useCallback(
    async (printerId) => {
      const response = await fetch(`${apiUrl}/api/printers/${printerId}/status`);
      const data = await response.json();

      if (data.success) {
        setPrinters((prev) =>
          prev.map((p) => (p.id === printerId ? { ...p, ...data.printer } : p))
        );
      }

      return data;
    },
    [apiUrl]
  );

  // Get peel sensor status
  const getPeelSensorStatus = useCallback(
    async (printerId) => {
      const response = await fetch(
        `${apiUrl}/api/printers/${printerId}/peel-sensor`
      );
      return response.json();
    },
    [apiUrl]
  );

  // Start continuous print
  const startContinuousPrint = useCallback(
    async (printerId, zpl, pollInterval = 200) => {
      const response = await fetch(
        `${apiUrl}/api/printers/${printerId}/print/continuous`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ zpl, pollInterval }),
        }
      );

      return response.json();
    },
    [apiUrl]
  );

  // Stop continuous print
  const stopContinuousPrint = useCallback(
    async (printerId) => {
      const response = await fetch(
        `${apiUrl}/api/printers/${printerId}/print/continuous/stop`,
        {
          method: 'POST',
        }
      );

      return response.json();
    },
    [apiUrl]
  );

  // Get continuous print status
  const getContinuousPrintStatus = useCallback(
    async (printerId) => {
      const response = await fetch(
        `${apiUrl}/api/printers/${printerId}/print/continuous/status`
      );
      return response.json();
    },
    [apiUrl]
  );

  return {
    printers,
    loading,
    error,
    fetchPrinters,
    addPrinter,
    updatePrinter,
    deletePrinter,
    printLabel,
    checkPrinterStatus,
    getPeelSensorStatus,
    startContinuousPrint,
    stopContinuousPrint,
    getContinuousPrintStatus,
  };
}

export default usePrinterAPI;
