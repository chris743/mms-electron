import React, { useState, useEffect } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Paper,
  TextField,
  Button,
  Snackbar,
  Alert,
  Divider,
  Card,
  CardContent,
} from '@mui/material';
import { Settings as SettingsIcon, Save } from '@mui/icons-material';
import { getApiUrl, setApiUrl } from '../config/api';
import ThemeToggle from './ThemeToggle';
import { useThemeMode } from '../contexts/ThemeContext';

function Settings() {
  const { mode } = useThemeMode();
  const [apiUrlInput, setApiUrlInput] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [appVersion, setAppVersion] = useState('');
  const [platform, setPlatform] = useState('');

  useEffect(() => {
    // Load current API URL
    setApiUrlInput(getApiUrl());

    // Get app info if running in Electron
    if (window.electronAPI) {
      window.electronAPI.getAppVersion().then(setAppVersion);
      window.electronAPI.getPlatform().then(setPlatform);
    }
  }, []);

  const handleSaveApiUrl = () => {
    setApiUrl(apiUrlInput);
    setSnackbar({
      open: true,
      message: 'API URL saved. Please refresh the app for changes to take effect.',
      severity: 'success',
    });
  };

  const handleResetApiUrl = () => {
    setApiUrl(null); // Clear from localStorage
    setApiUrlInput('http://localhost:3000');
    setSnackbar({
      open: true,
      message: 'API URL reset to default.',
      severity: 'info',
    });
  };

  const isElectron = window.electronAPI !== undefined;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <AppBar position="static" color="default" elevation={1}>
        <Toolbar>
          <SettingsIcon sx={{ mr: 1 }} />
          <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
            Settings
          </Typography>
          <ThemeToggle />
        </Toolbar>
      </AppBar>

      <Box sx={{ flex: 1, p: 3, maxWidth: 800, mx: 'auto', width: '100%', overflow: 'auto' }}>
        {/* Server Configuration */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Server Configuration
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Configure the API server URL. This is where the label manager backend is running.
            </Typography>

            <TextField
              label="API Server URL"
              value={apiUrlInput}
              onChange={(e) => setApiUrlInput(e.target.value)}
              fullWidth
              placeholder="http://localhost:3000"
              helperText="Example: http://192.168.1.100:3000 or https://your-server.com"
              sx={{ mb: 2 }}
            />

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="contained"
                startIcon={<Save />}
                onClick={handleSaveApiUrl}
              >
                Save
              </Button>
              <Button
                variant="outlined"
                onClick={handleResetApiUrl}
              >
                Reset to Default
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Appearance
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Current theme: {mode === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Use the theme toggle button in the header to switch between light and dark modes.
            </Typography>
          </CardContent>
        </Card>

        {/* About */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              About
            </Typography>
            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: 'grid', gap: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Application</Typography>
                <Typography variant="body2">PTI Label Manager</Typography>
              </Box>

              {isElectron && appVersion && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Version</Typography>
                  <Typography variant="body2">{appVersion}</Typography>
                </Box>
              )}

              {isElectron && platform && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Platform</Typography>
                  <Typography variant="body2">{platform}</Typography>
                </Box>
              )}

              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Running in</Typography>
                <Typography variant="body2">{isElectron ? 'Desktop App (Electron)' : 'Web Browser'}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">API Server</Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>{getApiUrl()}</Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default Settings;
