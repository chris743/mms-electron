import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Button,
  Paper,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  CircularProgress,
  Divider,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Refresh,
  Link as LinkIcon,
  LinkOff,
  CheckCircle,
  Error as ErrorIcon,
  HourglassEmpty,
  Sensors,
} from '@mui/icons-material';
import ThemeToggle from './ThemeToggle';
import { getApiUrl } from '../config/api';
import useScannerAPI from '../hooks/useScannerAPI';

const API_URL = getApiUrl();

function ScannerManagement() {
  const [scanners, setScanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Scanner connection status
  const {
    fetchStatus: fetchScannerStatus,
    connectScanner,
    disconnectScanner,
    testConnection,
    startPolling,
    stopPolling,
    getStatusForScanner,
    loading: connectionLoading,
  } = useScannerAPI();

  // Scanner dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingScanner, setEditingScanner] = useState(null);
  const [scannerForm, setScannerForm] = useState({
    name: '',
    description: '',
    connection_type: 'network',
    connection_string: '',
    enabled: true,
  });
  const [testingConnection, setTestingConnection] = useState(false);

  // Fetch scanners
  const fetchScanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/scanners`);
      const data = await res.json();
      if (data.success) {
        setScanners(data.scanners);
      }
    } catch (error) {
      console.error('Error fetching scanners:', error);
      setSnackbar({ open: true, message: 'Failed to load scanners', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScanners();
    startPolling();
    return () => stopPolling();
  }, [fetchScanners, startPolling, stopPolling]);

  // Open dialogs
  const openAddScanner = () => {
    setEditingScanner(null);
    setScannerForm({
      name: '',
      description: '',
      connection_type: 'network',
      connection_string: '',
      enabled: true,
    });
    setDialogOpen(true);
  };

  const openEditScanner = (scanner) => {
    setEditingScanner(scanner);
    setScannerForm({
      name: scanner.name,
      description: scanner.description || '',
      connection_type: scanner.connection_type || 'network',
      connection_string: scanner.connection_string || '',
      enabled: scanner.enabled !== false,
    });
    setDialogOpen(true);
  };

  // Save scanner
  const handleSaveScanner = async () => {
    try {
      const url = editingScanner
        ? `${API_URL}/api/scanners/${editingScanner.id}`
        : `${API_URL}/api/scanners`;
      const method = editingScanner ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scannerForm),
      });

      const data = await res.json();
      if (data.success) {
        setSnackbar({
          open: true,
          message: `Scanner ${editingScanner ? 'updated' : 'created'}`,
          severity: 'success',
        });
        setDialogOpen(false);
        fetchScanners();
        fetchScannerStatus();
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: 'error' });
    }
  };

  // Delete scanner
  const handleDeleteScanner = async (id) => {
    if (!window.confirm('Delete this scanner?')) return;

    try {
      const res = await fetch(`${API_URL}/api/scanners/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setSnackbar({ open: true, message: 'Scanner deleted', severity: 'success' });
        fetchScanners();
      }
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: 'error' });
    }
  };

  // Test connection
  const handleTestConnection = async () => {
    if (!editingScanner?.id) return;
    setTestingConnection(true);
    try {
      const result = await testConnection(editingScanner.id);
      setSnackbar({
        open: true,
        message: result.success ? 'Connection successful!' : result.message || 'Connection failed',
        severity: result.success ? 'success' : 'error',
      });
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    } finally {
      setTestingConnection(false);
    }
  };

  // Connect/disconnect
  const handleToggleConnection = async (scanner) => {
    const status = getStatusForScanner(scanner.id);
    try {
      if (status.connected) {
        await disconnectScanner(scanner.id);
        setSnackbar({ open: true, message: `Disconnected from ${scanner.name}`, severity: 'info' });
      } else {
        const result = await connectScanner(scanner.id);
        setSnackbar({
          open: true,
          message: result.connected
            ? `Connected to ${scanner.name}`
            : `Failed to connect to ${scanner.name}`,
          severity: result.connected ? 'success' : 'warning',
        });
      }
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  // Get status chip
  const getStatusChip = (scanner) => {
    const status = getStatusForScanner(scanner.id);

    if (!scanner.enabled) {
      return <Chip label="Disabled" size="small" />;
    }

    if (scanner.connection_type !== 'network') {
      return <Chip label={scanner.connection_type || 'N/A'} size="small" />;
    }

    switch (status.status) {
      case 'connected':
        return <Chip icon={<CheckCircle />} label="Connected" size="small" color="success" />;
      case 'connecting':
        return <Chip icon={<HourglassEmpty />} label="Connecting" size="small" color="warning" />;
      case 'error':
        return (
          <Tooltip title={status.lastError || 'Connection error'}>
            <Chip icon={<ErrorIcon />} label="Error" size="small" color="error" />
          </Tooltip>
        );
      case 'disconnected':
        return <Chip icon={<LinkOff />} label="Disconnected" size="small" />;
      default:
        return <Chip label="Unknown" size="small" />;
    }
  };

  // Format last activity
  const formatLastActivity = (scanner) => {
    const status = getStatusForScanner(scanner.id);
    if (!status.lastActivity) return '-';
    const date = new Date(status.lastActivity);
    return date.toLocaleTimeString();
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <AppBar position="static" color="default" elevation={1}>
        <Toolbar variant="dense">
          <Sensors sx={{ mr: 1 }} />
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Scanner Management
          </Typography>
          <ThemeToggle />
          <Button startIcon={<Refresh />} onClick={() => { fetchScanners(); fetchScannerStatus(); }} sx={{ mr: 1 }}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={openAddScanner}>
            Add Scanner
          </Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ flex: 1, p: 3, overflow: 'auto' }}>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Connection</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Last Activity</TableCell>
                <TableCell>Errors</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {scanners.map((scanner) => {
                const status = getStatusForScanner(scanner.id);
                return (
                  <TableRow key={scanner.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {scanner.name}
                      </Typography>
                      {scanner.description && (
                        <Typography variant="caption" color="text.secondary">
                          {scanner.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {scanner.connection_type === 'network' ? 'TCP' : scanner.connection_type}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {scanner.connection_string || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>{getStatusChip(scanner)}</TableCell>
                    <TableCell>{formatLastActivity(scanner)}</TableCell>
                    <TableCell>
                      {status.errorCount > 0 ? (
                        <Tooltip title={status.lastError || ''}>
                          <Chip label={status.errorCount} size="small" color="error" variant="outlined" />
                        </Tooltip>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {scanner.connection_type === 'network' && scanner.enabled && (
                        <Tooltip title={status.connected ? 'Disconnect' : 'Connect'}>
                          <IconButton
                            onClick={() => handleToggleConnection(scanner)}
                            disabled={connectionLoading}
                            color={status.connected ? 'error' : 'success'}
                          >
                            {status.connected ? <LinkOff /> : <LinkIcon />}
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Edit">
                        <IconButton onClick={() => openEditScanner(scanner)}>
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton onClick={() => handleDeleteScanner(scanner.id)} color="error">
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
              {scanners.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">
                      No scanners configured. Click "Add Scanner" to get started.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Scanner Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingScanner ? 'Edit Scanner' : 'Add Scanner'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              label="Name"
              value={scannerForm.name}
              onChange={(e) => setScannerForm({ ...scannerForm, name: e.target.value })}
              fullWidth
              required
              placeholder="e.g., Line 1 Scanner"
            />
            <TextField
              label="Description"
              value={scannerForm.description}
              onChange={(e) => setScannerForm({ ...scannerForm, description: e.target.value })}
              fullWidth
              placeholder="Optional description"
            />

            <Divider sx={{ my: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Connection Settings
              </Typography>
            </Divider>

            <FormControl fullWidth>
              <InputLabel>Connection Type</InputLabel>
              <Select
                value={scannerForm.connection_type}
                label="Connection Type"
                onChange={(e) => setScannerForm({ ...scannerForm, connection_type: e.target.value })}
              >
                <MenuItem value="network">Network (TCP)</MenuItem>
                <MenuItem value="serial">Serial (COM)</MenuItem>
                <MenuItem value="usb">USB</MenuItem>
              </Select>
            </FormControl>

            {scannerForm.connection_type === 'network' && (
              <TextField
                label="Connection String"
                value={scannerForm.connection_string}
                onChange={(e) => setScannerForm({ ...scannerForm, connection_string: e.target.value })}
                fullWidth
                placeholder="e.g., 192.168.1.100:9100"
                helperText="Host:Port format for TCP connection"
              />
            )}

            {scannerForm.connection_type === 'serial' && (
              <TextField
                label="COM Port"
                value={scannerForm.connection_string}
                onChange={(e) => setScannerForm({ ...scannerForm, connection_string: e.target.value })}
                fullWidth
                placeholder="e.g., COM3"
                helperText="Serial port name"
              />
            )}

            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={scannerForm.enabled ? 'enabled' : 'disabled'}
                label="Status"
                onChange={(e) => setScannerForm({ ...scannerForm, enabled: e.target.value === 'enabled' })}
              >
                <MenuItem value="enabled">Enabled</MenuItem>
                <MenuItem value="disabled">Disabled</MenuItem>
              </Select>
            </FormControl>

            {editingScanner && scannerForm.connection_type === 'network' && scannerForm.connection_string && (
              <Button
                variant="outlined"
                onClick={handleTestConnection}
                disabled={testingConnection}
                startIcon={testingConnection ? <CircularProgress size={16} /> : <LinkIcon />}
              >
                {testingConnection ? 'Testing...' : 'Test Connection'}
              </Button>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveScanner} variant="contained" disabled={!scannerForm.name}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default ScannerManagement;
