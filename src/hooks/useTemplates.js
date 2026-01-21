import { useState, useEffect, useCallback } from 'react';
import { getApiUrl } from '../config/api';

const API_URL = getApiUrl();

export function useTemplates() {
  const [templates, setTemplates] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch all folders
  const fetchFolders = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/templates/folders`);
      const data = await response.json();

      if (data.success) {
        setFolders(data.folders);
      }
    } catch (err) {
      console.error('Failed to fetch folders:', err);
    }
  }, []);

  // Fetch all templates
  const fetchTemplates = useCallback(async (folder = undefined) => {
    setLoading(true);
    setError(null);

    try {
      let url = `${API_URL}/api/templates`;
      if (folder !== undefined) {
        url += `?folder=${encodeURIComponent(folder)}`;
      }

      const response = await fetch(url);
      const data = await response.json();

      if (data.success) {
        setTemplates(data.templates);
      } else {
        setError(data.error || 'Failed to fetch templates');
      }
    } catch (err) {
      setError(err.message);
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load templates and folders on mount
  useEffect(() => {
    fetchTemplates();
    fetchFolders();
  }, [fetchTemplates, fetchFolders]);

  // Get single template
  const getTemplate = useCallback(async (id) => {
    try {
      const response = await fetch(`${API_URL}/api/templates/${id}`);
      const data = await response.json();

      if (data.success) {
        return data.template;
      }
      throw new Error(data.error || 'Template not found');
    } catch (err) {
      throw err;
    }
  }, []);

  // Create template
  const createTemplate = useCallback(async (templateData) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(templateData),
      });
      const data = await response.json();

      if (data.success) {
        await fetchTemplates();
        return data.template;
      }
      throw new Error(data.error || 'Failed to create template');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchTemplates]);

  // Update template
  const updateTemplate = useCallback(async (id, updates) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/templates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await response.json();

      if (data.success) {
        await fetchTemplates();
        return data.template;
      }
      throw new Error(data.error || 'Failed to update template');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchTemplates]);

  // Delete template
  const deleteTemplate = useCallback(async (id) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/templates/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (data.success) {
        await fetchTemplates();
        return true;
      }
      throw new Error(data.error || 'Failed to delete template');
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchTemplates]);

  // Get default template
  const getDefaultTemplate = useCallback(() => {
    return templates.find((t) => t.is_default) || templates[0] || null;
  }, [templates]);

  // Move template to folder
  const moveToFolder = useCallback(async (templateId, folder) => {
    try {
      const response = await fetch(`${API_URL}/api/templates/${templateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder: folder || null }),
      });
      const data = await response.json();

      if (data.success) {
        await fetchTemplates();
        await fetchFolders();
        return data.template;
      }
      throw new Error(data.error || 'Failed to move template');
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, [fetchTemplates, fetchFolders]);

  // Get templates grouped by folder
  const getTemplatesByFolder = useCallback(() => {
    const grouped = { '': [] }; // Root folder

    // Initialize all folders
    folders.forEach(f => {
      grouped[f] = [];
    });

    // Group templates
    templates.forEach(t => {
      const folder = t.folder || '';
      if (!grouped[folder]) {
        grouped[folder] = [];
      }
      grouped[folder].push(t);
    });

    return grouped;
  }, [templates, folders]);

  return {
    templates,
    folders,
    loading,
    error,
    fetchTemplates,
    fetchFolders,
    getTemplate,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    getDefaultTemplate,
    moveToFolder,
    getTemplatesByFolder,
  };
}

export default useTemplates;
