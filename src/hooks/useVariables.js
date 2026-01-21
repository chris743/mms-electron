import { useState, useCallback } from 'react';
import { getApiUrl } from '../config/api';

const API_URL = getApiUrl();

export function useVariables() {
  const [variables, setVariables] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch variables for a template
  const fetchVariables = useCallback(async (templateId) => {
    if (!templateId) {
      setVariables([]);
      return [];
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/templates/${templateId}/variables`);
      const data = await response.json();

      if (data.success) {
        setVariables(data.variables);
        return data.variables;
      } else {
        setError(data.error || 'Failed to fetch variables');
        return [];
      }
    } catch (err) {
      setError(err.message);
      setVariables([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Create a variable
  const createVariable = useCallback(async (templateId, variableData) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/templates/${templateId}/variables`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(variableData),
      });
      const data = await response.json();

      if (data.success) {
        // Refresh variables
        await fetchVariables(templateId);
        return data.variable;
      }
      throw new Error(data.error || 'Failed to create variable');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchVariables]);

  // Update a variable
  const updateVariable = useCallback(async (variableId, updates, templateId) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/variables/${variableId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await response.json();

      if (data.success) {
        // Refresh variables if templateId provided
        if (templateId) {
          await fetchVariables(templateId);
        }
        return data.variable;
      }
      throw new Error(data.error || 'Failed to update variable');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchVariables]);

  // Delete a variable
  const deleteVariable = useCallback(async (variableId, templateId) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/variables/${variableId}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        // Refresh variables if templateId provided
        if (templateId) {
          await fetchVariables(templateId);
        }
        return true;
      }
      throw new Error(data.error || 'Failed to delete variable');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchVariables]);

  // Bulk update variables for a template (replace all)
  const saveVariables = useCallback(async (templateId, variablesList) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/templates/${templateId}/variables`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variables: variablesList }),
      });
      const data = await response.json();

      if (data.success) {
        setVariables(data.variables);
        return data.variables;
      }
      throw new Error(data.error || 'Failed to save variables');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Clear variables (for when no template is selected)
  const clearVariables = useCallback(() => {
    setVariables([]);
    setError(null);
  }, []);

  return {
    variables,
    loading,
    error,
    fetchVariables,
    createVariable,
    updateVariable,
    deleteVariable,
    saveVariables,
    clearVariables,
  };
}

export default useVariables;
