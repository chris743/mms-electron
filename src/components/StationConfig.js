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
  Divider,
  Tooltip,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Collapse,
  CircularProgress,
} from '@mui/material';
import {
  Add,
  Edit,
  Scanner,
  Print,
  Refresh,
  ExpandLess,
  ExpandMore,
  Label,
  Settings,
  Link as LinkIcon,
  LinkOff,
  CheckCircle,
  Error as ErrorIcon,
  HourglassEmpty,
} from '@mui/icons-material';
import LabelConfigPanel from './LabelConfigPanel';
import ThemeToggle from './ThemeToggle';
import { getApiUrl } from '../config/api';
import useScannerAPI from '../hooks/useScannerAPI';

const API_URL = getApiUrl();

function StationConfig() {

  const [scanners, setScanners] = useState([]);
  const [printers, setPrinters] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Scanner connection status
  const {
    scannerStatus,
    fetchStatus: fetchScannerStatus,
    connectScanner,
    disconnectScanner,
    testConnection,
    startPolling,
    stopPolling,
    getStatusForScanner,
    loading: connectionLoading,
  } = useScannerAPI();

  // Expanded scanners in the list
  const [expandedScanners, setExpandedScanners] = useState({});

  // Selected location for configuration
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedScanner, setSelectedScanner] = useState(null);

  // Scanner dialog
  const [scannerDialogOpen, setScannerDialogOpen] = useState(false);
  const [editingScanner, setEditingScanner] = useState(null);
  const [scannerForm, setScannerForm] = useState({
    name: '',
    description: '',
    connection_type: 'network',
    connection_string: '',
    enabled: true,
  });
  const [testingConnection, setTestingConnection] = useState(false);

  // Location dialog
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState(null);
  const [locationForm, setLocationForm] = useState({ name: '', printer_id: '', location_number: 1 });

  // Location config (template, product, variables) - used by LabelConfigPanel
  const [locationConfig, setLocationConfig] = useState({
    template_id: '',
    product: null,
    copies: 1,
    lot_number: '',
    pack_date_format: 'YYMMDD',
    pack_date_offset: 0,
    variable_values: {},
    license_plate_code: '',
  });

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [scannersRes, printersRes, templatesRes] = await Promise.all([
        fetch(`${API_URL}/api/scanners`),
        fetch(`${API_URL}/api/printers`),
        fetch(`${API_URL}/api/templates`),
      ]);

      const scannersData = await scannersRes.json();
      const printersData = await printersRes.json();
      const templatesData = await templatesRes.json();

      if (scannersData.success) {
        // Fetch locations for each scanner
        const scannersWithLocations = await Promise.all(
          scannersData.scanners.map(async (scanner) => {
            const locRes = await fetch(`${API_URL}/api/scanners/${scanner.id}/locations`);
            const locData = await locRes.json();

            // Fetch config for each location
            const locationsWithConfig = await Promise.all(
              (locData.success ? locData.locations : []).map(async (loc) => {
                const configRes = await fetch(`${API_URL}/api/locations/${loc.id}/configs`);
                const configData = await configRes.json();
                // Get the first config (we're simplifying to one config per location)
                const config = configData.success && configData.configs.length > 0 ? configData.configs[0] : null;
                return { ...loc, config };
              })
            );

            return { ...scanner, locations: locationsWithConfig };
          })
        );
        setScanners(scannersWithLocations);

        // Expand all by default
        const expanded = {};
        scannersWithLocations.forEach(s => { expanded[s.id] = true; });
        setExpandedScanners(expanded);
      }

      if (printersData.success) setPrinters(printersData.printers);
      if (templatesData.success) setTemplates(templatesData.templates);
    } catch (error) {
      console.error('Error fetching data:', error);
      setSnackbar({ open: true, message: 'Failed to load data', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    startPolling(); // Start polling for scanner connection status
    return () => stopPolling();
  }, [fetchData, startPolling, stopPolling]);

  // Toggle scanner expansion
  const toggleScanner = (scannerId) => {
    setExpandedScanners(prev => ({ ...prev, [scannerId]: !prev[scannerId] }));
  };

  // Select a location for configuration
  const handleSelectLocation = (scanner, location) => {
    setSelectedScanner(scanner);
    setSelectedLocation(location);
    // Load existing config if any
    if (location.config && location.config.product_id) {
      const product = {
        id: location.config.product_id,
        description: location.config.product_description,
        gtin: location.config.gtin,
        company_name: location.config.company_name,
        company_prefix: location.config.company_prefix,
        item_reference: location.config.item_reference,
        indicator_digit: location.config.indicator_digit,
        external_upc: location.config.external_upc,
        external_plu: location.config.external_plu,
        commodity: location.config.commodity,
        style: location.config.style,
      };
      setLocationConfig({
        template_id: location.config.template_id || '',
        product,
        copies: location.config.copies || 1,
        lot_number: location.config.lot_number || '',
        pack_date_format: location.config.pack_date_format || 'YYMMDD',
        pack_date_offset: location.config.pack_date_offset || 0,
        variable_values: location.config.variable_values || {},
        license_plate_code: location.config.license_plate_code || '',
      });
    } else if (location.config) {
      // Config exists but no product
      setLocationConfig({
        template_id: location.config.template_id || '',
        product: null,
        copies: location.config.copies || 1,
        lot_number: location.config.lot_number || '',
        pack_date_format: location.config.pack_date_format || 'YYMMDD',
        pack_date_offset: location.config.pack_date_offset || 0,
        variable_values: location.config.variable_values || {},
        license_plate_code: location.config.license_plate_code || '',
      });
    } else {
      // No config at all
      setLocationConfig({
        template_id: '',
        product: null,
        copies: 1,
        lot_number: '',
        pack_date_format: 'YYMMDD',
        pack_date_offset: 0,
        variable_values: {},
        license_plate_code: '',
      });
    }
  };

  // Save location configuration
  const handleSaveLocationConfig = async () => {
    if (!selectedLocation) return;

    const locationId = selectedLocation.id;
    const scannerId = selectedScanner?.id;

    try {
      const res = await fetch(`${API_URL}/api/license-plate-configs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          license_plate_code: locationConfig.license_plate_code || 'DEFAULT',
          location_id: selectedLocation.id,
          template_id: locationConfig.template_id || null,
          product_id: locationConfig.product?.id || null,
          copies: locationConfig.copies || 1,
          lot_number: locationConfig.lot_number || '',
          pack_date_format: locationConfig.pack_date_format || 'YYMMDD',
          pack_date_offset: locationConfig.pack_date_offset || 0,
          variable_values: locationConfig.variable_values || {},
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSnackbar({ open: true, message: 'Location configured', severity: 'success' });

        // Refresh data and re-select the same location with updated config
        setLoading(true);
        try {
          const [scannersRes, printersRes, templatesRes] = await Promise.all([
            fetch(`${API_URL}/api/scanners`),
            fetch(`${API_URL}/api/printers`),
            fetch(`${API_URL}/api/templates`),
          ]);

          const scannersData = await scannersRes.json();
          const printersData = await printersRes.json();
          const templatesData = await templatesRes.json();

          if (scannersData.success) {
            const scannersWithLocations = await Promise.all(
              scannersData.scanners.map(async (scanner) => {
                const locRes = await fetch(`${API_URL}/api/scanners/${scanner.id}/locations`);
                const locData = await locRes.json();

                const locationsWithConfig = await Promise.all(
                  (locData.success ? locData.locations : []).map(async (loc) => {
                    const configRes = await fetch(`${API_URL}/api/locations/${loc.id}/configs`);
                    const configData = await configRes.json();
                    const config = configData.success && configData.configs.length > 0 ? configData.configs[0] : null;
                    return { ...loc, config };
                  })
                );

                return { ...scanner, locations: locationsWithConfig };
              })
            );
            setScanners(scannersWithLocations);

            // Re-select the same location with updated data
            if (scannerId && locationId) {
              const updatedScanner = scannersWithLocations.find(s => s.id === scannerId);
              const updatedLocation = updatedScanner?.locations?.find(l => l.id === locationId);
              if (updatedScanner && updatedLocation) {
                handleSelectLocation(updatedScanner, updatedLocation);
              }
            }
          }

          if (printersData.success) setPrinters(printersData.printers);
          if (templatesData.success) setTemplates(templatesData.templates);
        } finally {
          setLoading(false);
        }
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: 'error' });
    }
  };

  // Scanner CRUD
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
        setSnackbar({ open: true, message: `Scanner ${editingScanner ? 'updated' : 'created'}`, severity: 'success' });
        setScannerDialogOpen(false);
        fetchData();
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: 'error' });
    }
  };

  const handleDeleteScanner = async (id) => {
    if (!window.confirm('Delete this scanner and all its locations?')) return;

    try {
      const res = await fetch(`${API_URL}/api/scanners/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setSnackbar({ open: true, message: 'Scanner deleted', severity: 'success' });
        if (selectedScanner?.id === id) {
          setSelectedScanner(null);
          setSelectedLocation(null);
        }
        fetchData();
      }
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: 'error' });
    }
  };

  // Location CRUD
  const handleSaveLocation = async () => {
    try {
      const url = editingLocation
        ? `${API_URL}/api/locations/${editingLocation.id}`
        : `${API_URL}/api/scanners/${selectedScanner.id}/locations`;
      const method = editingLocation ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(locationForm),
      });

      const data = await res.json();
      if (data.success) {
        setSnackbar({ open: true, message: `Location ${editingLocation ? 'updated' : 'created'}`, severity: 'success' });
        setLocationDialogOpen(false);
        fetchData();
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: 'error' });
    }
  };

  const handleDeleteLocation = async (id) => {
    if (!window.confirm('Delete this location?')) return;

    try {
      const res = await fetch(`${API_URL}/api/locations/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setSnackbar({ open: true, message: 'Location deleted', severity: 'success' });
        if (selectedLocation?.id === id) {
          setSelectedLocation(null);
        }
        fetchData();
      }
    } catch (error) {
      setSnackbar({ open: true, message: error.message, severity: 'error' });
    }
  };

  const openAddScanner = () => {
    setEditingScanner(null);
    setScannerForm({
      name: '',
      description: '',
      connection_type: 'network',
      connection_string: '',
      enabled: true,
    });
    setScannerDialogOpen(true);
  };

  const openEditScanner = (scanner, e) => {
    e.stopPropagation();
    setEditingScanner(scanner);
    setScannerForm({
      name: scanner.name,
      description: scanner.description || '',
      connection_type: scanner.connection_type || 'network',
      connection_string: scanner.connection_string || '',
      enabled: scanner.enabled !== false,
    });
    setScannerDialogOpen(true);
  };

  // Handle test connection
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

  // Handle connect/disconnect scanner
  const handleToggleConnection = async (scanner, e) => {
    e.stopPropagation();
    const status = getStatusForScanner(scanner.id);
    try {
      if (status.connected) {
        await disconnectScanner(scanner.id);
        setSnackbar({ open: true, message: `Disconnected from ${scanner.name}`, severity: 'info' });
      } else {
        const result = await connectScanner(scanner.id);
        setSnackbar({
          open: true,
          message: result.connected ? `Connected to ${scanner.name}` : `Failed to connect to ${scanner.name}`,
          severity: result.connected ? 'success' : 'warning',
        });
      }
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  // Get status chip for scanner
  const getScannerStatusChip = (scanner) => {
    const status = getStatusForScanner(scanner.id);

    if (!scanner.enabled) {
      return <Chip label="Disabled" size="small" sx={{ ml: 1 }} />;
    }

    if (scanner.connection_type !== 'network') {
      return <Chip label={scanner.connection_type || 'N/A'} size="small" sx={{ ml: 1 }} />;
    }

    switch (status.status) {
      case 'connected':
        return <Chip icon={<CheckCircle />} label="Connected" size="small" color="success" sx={{ ml: 1 }} />;
      case 'connecting':
        return <Chip icon={<HourglassEmpty />} label="Connecting" size="small" color="warning" sx={{ ml: 1 }} />;
      case 'error':
        return (
          <Tooltip title={status.lastError || 'Connection error'}>
            <Chip icon={<ErrorIcon />} label="Error" size="small" color="error" sx={{ ml: 1 }} />
          </Tooltip>
        );
      case 'disconnected':
        return <Chip icon={<LinkOff />} label="Disconnected" size="small" sx={{ ml: 1 }} />;
      default:
        return <Chip label="Unknown" size="small" sx={{ ml: 1 }} />;
    }
  };

  const openAddLocation = (scanner, e) => {
    e.stopPropagation();
    setSelectedScanner(scanner);
    setEditingLocation(null);
    const nextNum = scanner.locations.length > 0
      ? Math.max(...scanner.locations.map(l => l.location_number)) + 1
      : 1;
    setLocationForm({ name: `Location ${nextNum}`, printer_id: '', location_number: nextNum });
    setLocationDialogOpen(true);
  };

  const openEditLocation = (scanner, location, e) => {
    e.stopPropagation();
    setSelectedScanner(scanner);
    setEditingLocation(location);
    setLocationForm({
      name: location.name,
      printer_id: location.printer_id || '',
      location_number: location.location_number,
    });
    setLocationDialogOpen(true);
  };

  const getTemplateById = (id) => templates.find(t => t.id === id);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <AppBar position="static" color="default" elevation={1}>
        <Toolbar variant="dense">
          <Scanner sx={{ mr: 1 }} />
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Station Configuration
          </Typography>
          <ThemeToggle />
          <Button startIcon={<Refresh />} onClick={fetchData} sx={{ mr: 1 }}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={openAddScanner}>
            Add Scanner
          </Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Panel - Scanner/Location List */}
        <Paper sx={{ width: 350, overflow: 'auto', borderRight: 1, borderColor: 'divider' }}>
          <List disablePadding>
            {scanners.map((scanner) => (
              <React.Fragment key={scanner.id}>
                <ListItemButton onClick={() => toggleScanner(scanner.id)}>
                  <ListItemIcon>
                    <Scanner />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        {scanner.name}
                        {getScannerStatusChip(scanner)}
                      </Box>
                    }
                    secondary={
                      <Box component="span">
                        {scanner.locations?.length || 0} locations
                        {scanner.connection_string && (
                          <Typography variant="caption" component="span" sx={{ ml: 1, opacity: 0.7 }}>
                            ({scanner.connection_string})
                          </Typography>
                        )}
                      </Box>
                    }
                  />
                  {scanner.connection_type === 'network' && scanner.enabled && (
                    <Tooltip title={getStatusForScanner(scanner.id).connected ? 'Disconnect' : 'Connect'}>
                      <IconButton
                        size="small"
                        onClick={(e) => handleToggleConnection(scanner, e)}
                        disabled={connectionLoading}
                      >
                        {getStatusForScanner(scanner.id).connected ? <LinkOff fontSize="small" /> : <LinkIcon fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                  )}
                  <Tooltip title="Add Location">
                    <IconButton size="small" onClick={(e) => openAddLocation(scanner, e)}>
                      <Add fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Edit Scanner">
                    <IconButton size="small" onClick={(e) => openEditScanner(scanner, e)}>
                      <Edit fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {expandedScanners[scanner.id] ? <ExpandLess /> : <ExpandMore />}
                </ListItemButton>

                <Collapse in={expandedScanners[scanner.id]} timeout="auto">
                  <List disablePadding>
                    {scanner.locations?.map((location) => (
                      <ListItemButton
                        key={location.id}
                        sx={{ pl: 4 }}
                        selected={selectedLocation?.id === location.id}
                        onClick={() => handleSelectLocation(scanner, location)}
                      >
                        <ListItemIcon>
                          <Label color={location.config ? 'primary' : 'disabled'} />
                        </ListItemIcon>
                        <ListItemText
                          primary={`${location.location_number}. ${location.name}`}
                          secondary={
                            <Box component="span">
                              {location.printer_id ? (
                                <Chip label={location.printer_id} size="small" sx={{ mr: 0.5 }} />
                              ) : (
                                <Chip label="No printer" size="small" variant="outlined" sx={{ mr: 0.5 }} />
                              )}
                              {location.config && (
                                <Chip
                                  label={getTemplateById(location.config.template_id)?.name || 'Configured'}
                                  size="small"
                                  color="primary"
                                  variant="outlined"
                                />
                              )}
                            </Box>
                          }
                        />
                        <Tooltip title="Edit Location">
                          <IconButton size="small" onClick={(e) => openEditLocation(scanner, location, e)}>
                            <Settings fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </ListItemButton>
                    ))}
                    {(!scanner.locations || scanner.locations.length === 0) && (
                      <ListItem sx={{ pl: 4 }}>
                        <ListItemText
                          secondary="No locations configured"
                          secondaryTypographyProps={{ fontStyle: 'italic' }}
                        />
                      </ListItem>
                    )}
                  </List>
                </Collapse>
                <Divider />
              </React.Fragment>
            ))}
            {scanners.length === 0 && !loading && (
              <ListItem>
                <ListItemText
                  primary="No scanners configured"
                  secondary="Click 'Add Scanner' to get started"
                />
              </ListItem>
            )}
          </List>
        </Paper>

        {/* Right Panel - Location Configuration */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {selectedLocation ? (
            <>
              {/* Location Header */}
              <Paper sx={{ p: 2, borderRadius: 0, borderBottom: 1, borderColor: 'divider' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h6">{selectedLocation.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Scanner: {selectedScanner?.name} | Location #{selectedLocation.location_number}
                    </Typography>
                  </Box>
                  {selectedLocation.printer_id && (
                    <Chip
                      icon={<Print />}
                      label={selectedLocation.printer_id}
                      color="primary"
                    />
                  )}
                </Box>
              </Paper>

              {/* Main Content - Using shared LabelConfigPanel */}
              <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
                {/* License Plate Code Configuration */}
                <Paper sx={{ p: 2, mb: 3 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Trigger Code
                  </Typography>
                  <TextField
                    label="License Plate Code"
                    value={locationConfig.license_plate_code}
                    onChange={(e) => setLocationConfig({ ...locationConfig, license_plate_code: e.target.value.toUpperCase() })}
                    fullWidth
                    placeholder="e.g., A-1, B-2, DEFAULT"
                    helperText="The scanned code that will trigger printing at this location. Use 'DEFAULT' or leave empty to match any code."
                    InputProps={{
                      style: { textTransform: 'uppercase' }
                    }}
                  />
                </Paper>

                <LabelConfigPanel
                  config={locationConfig}
                  onConfigChange={setLocationConfig}
                  showCopies={true}
                  actionButton={
                    <Button
                      variant="contained"
                      fullWidth
                      size="large"
                      onClick={handleSaveLocationConfig}
                      disabled={!locationConfig.template_id}
                    >
                      Save Configuration
                    </Button>
                  }
                />
              </Box>
            </>
          ) : (
            <Box
              sx={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
              }}
            >
              <Settings sx={{ fontSize: 64, opacity: 0.3, mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                Select a location to configure
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Choose a scanner location from the list to set up its label template and product
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* Scanner Dialog */}
      <Dialog open={scannerDialogOpen} onClose={() => setScannerDialogOpen(false)} maxWidth="sm" fullWidth>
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
              <Typography variant="caption" color="text.secondary">Connection Settings</Typography>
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
          <Button onClick={() => setScannerDialogOpen(false)}>Cancel</Button>
          {editingScanner && (
            <Button color="error" onClick={() => { handleDeleteScanner(editingScanner.id); setScannerDialogOpen(false); }}>
              Delete
            </Button>
          )}
          <Button onClick={handleSaveScanner} variant="contained" disabled={!scannerForm.name}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Location Dialog */}
      <Dialog open={locationDialogOpen} onClose={() => setLocationDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingLocation ? 'Edit Location' : 'Add Location'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              label="Location Number"
              type="number"
              value={locationForm.location_number}
              onChange={(e) => setLocationForm({ ...locationForm, location_number: parseInt(e.target.value) || 1 })}
              inputProps={{ min: 1, max: 10 }}
              disabled={!!editingLocation}
            />
            <TextField
              label="Name"
              value={locationForm.name}
              onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })}
              fullWidth
              required
              placeholder="e.g., Top Label, Side Label"
            />
            <FormControl fullWidth>
              <InputLabel>Printer</InputLabel>
              <Select
                value={locationForm.printer_id}
                label="Printer"
                onChange={(e) => setLocationForm({ ...locationForm, printer_id: e.target.value })}
              >
                <MenuItem value="">
                  <em>None</em>
                </MenuItem>
                {printers.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name} ({p.status})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLocationDialogOpen(false)}>Cancel</Button>
          {editingLocation && (
            <Button color="error" onClick={() => { handleDeleteLocation(editingLocation.id); setLocationDialogOpen(false); }}>
              Delete
            </Button>
          )}
          <Button onClick={handleSaveLocation} variant="contained" disabled={!locationForm.name}>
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

export default StationConfig;
