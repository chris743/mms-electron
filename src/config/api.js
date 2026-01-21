// API Configuration
// In development, uses localhost. In Electron, can be configured to point to your server.

// Default to localhost for development
const DEFAULT_API_URL = 'http://localhost:3000';

// Check if we're running in Electron
const isElectron = () => {
  return window.electronAPI !== undefined;
};

// Get the API URL - can be overridden in Electron via settings
export const getApiUrl = () => {
  // Check localStorage for custom API URL (can be set in Electron settings)
  const savedUrl = localStorage.getItem('apiUrl');
  if (savedUrl) {
    return savedUrl;
  }

  // Check if Electron provided a default
  if (isElectron() && window.electronAPI?.getApiUrl) {
    return window.electronAPI.getApiUrl();
  }

  return DEFAULT_API_URL;
};

// Set a custom API URL (persists to localStorage)
export const setApiUrl = (url) => {
  if (url) {
    localStorage.setItem('apiUrl', url);
  } else {
    localStorage.removeItem('apiUrl');
  }
};

// Get the current API URL (reactive getter for use in components)
export const API_URL = getApiUrl();

export default API_URL;
