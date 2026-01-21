import React, { useState, useEffect } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Card,
  CardContent,
  CardActions,
  Grid,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Snackbar,
  Alert,
  CircularProgress,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  Print,
  Add,
  Edit,
  Delete,
  Refresh,
  CheckCircle,
  Cancel,
  PlayArrow,
  Stop,
  Sensors,
} from '@mui/icons-material';
import { usePrinterAPI } from '../hooks/usePrinterAPI';
import ThemeToggle from './ThemeToggle';

function PrinterManagement() {
  const {
    printers,
    loading,
    fetchPrinters,
    addPrinter,
    updatePrinter,
    deletePrinter,
    checkPrinterStatus,
    getPeelSensorStatus,
    startContinuousPrint,
    stopContinuousPrint,
  } = usePrinterAPI();

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState(null);
  const [formData, setFormData] = useState({ ip: '', name: '', description: '' });

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [printerToDelete, setPrinterToDelete] = useState(null);

  // Continuous print dialog
  const [continuousDialogOpen, setContinuousDialogOpen] = useState(false);
  const [continuousPrinter, setContinuousPrinter] = useState(null);
  const [zplInput, setZplInput] = useState('^XA^FO50,50^A0N,50,50^FDTest Label^FS^XZ');

  // Snackbar
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
  });

  // Status polling
  const [statusPolling, setStatusPolling] = useState({});

  // Poll printer statuses periodically
  useEffect(() => {
    const pollStatuses = async () => {
      for (const printer of printers) {
        try {
          await checkPrinterStatus(printer.id);
        } catch (err) {
          // Ignore polling errors
        }
      }
    };

    pollStatuses();
    const interval = setInterval(pollStatuses, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printers.length, checkPrinterStatus]);

  // Open add dialog
  const handleAddClick = () => {
    setEditingPrinter(null);
    setFormData({ ip: '', name: '', description: '' });
    setDialogOpen(true);
  };

  // Open edit dialog
  const handleEditClick = (printer) => {
    setEditingPrinter(printer);
    setFormData({
      ip: printer.ip,
      name: printer.name,
      description: printer.description || '',
    });
    setDialogOpen(true);
  };

  // Save printer (add or edit)
  const handleSave = async () => {
    try {
      if (editingPrinter) {
        await updatePrinter(editingPrinter.id, formData);
        setSnackbar({
          open: true,
          message: 'Printer updated successfully',
          severity: 'success',
        });
      } else {
        await addPrinter(formData.ip, formData.name, formData.description);
        setSnackbar({
          open: true,
          message: 'Printer added successfully',
          severity: 'success',
        });
      }
      setDialogOpen(false);
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.message,
        severity: 'error',
      });
    }
  };

  // Delete printer
  const handleDeleteClick = (printer) => {
    setPrinterToDelete(printer);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      await deletePrinter(printerToDelete.id);
      setSnackbar({
        open: true,
        message: 'Printer deleted successfully',
        severity: 'success',
      });
      setDeleteDialogOpen(false);
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.message,
        severity: 'error',
      });
    }
  };

  // Refresh status
  const handleRefreshStatus = async (printerId) => {
    setStatusPolling((prev) => ({ ...prev, [printerId]: true }));
    try {
      await checkPrinterStatus(printerId);
      setSnackbar({
        open: true,
        message: 'Status refreshed',
        severity: 'success',
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Failed to check status: ${err.message}`,
        severity: 'error',
      });
    } finally {
      setStatusPolling((prev) => ({ ...prev, [printerId]: false }));
    }
  };

  // Check peel sensor
  const handleCheckPeelSensor = async (printerId) => {
    try {
      const result = await getPeelSensorStatus(printerId);
      setSnackbar({
        open: true,
        message: `Peel Sensor: ${result.peelSensorStatus || 'Unknown'}`,
        severity: 'info',
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Failed to check peel sensor: ${err.message}`,
        severity: 'error',
      });
    }
  };

  // Continuous print
  const handleContinuousClick = (printer) => {
    setContinuousPrinter(printer);
    setContinuousDialogOpen(true);
  };

  const handleStartContinuous = async () => {
    try {
      await startContinuousPrint(continuousPrinter.id, zplInput);
      setSnackbar({
        open: true,
        message: 'Continuous printing started',
        severity: 'success',
      });
      setContinuousDialogOpen(false);
      fetchPrinters();
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Failed to start: ${err.message}`,
        severity: 'error',
      });
    }
  };

  const handleStopContinuous = async (printerId) => {
    try {
      await stopContinuousPrint(printerId);
      setSnackbar({
        open: true,
        message: 'Continuous printing stopped',
        severity: 'success',
      });
      fetchPrinters();
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Failed to stop: ${err.message}`,
        severity: 'error',
      });
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <AppBar position="static" color="default" elevation={1}>
        <Toolbar>
          <Print sx={{ mr: 1 }} />
          <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
            Printer Management
          </Typography>
          <ThemeToggle />
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleAddClick}
            sx={{ ml: 1 }}
          >
            Add Printer
          </Button>
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <Box sx={{ flex: 1, p: 3, overflow: 'auto' }}>
        {loading && printers.length === 0 ? (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              height: 200,
            }}
          >
            <CircularProgress />
          </Box>
        ) : printers.length === 0 ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: 300,
              color: 'text.secondary',
            }}
          >
            <Print sx={{ fontSize: 64, mb: 2, opacity: 0.5 }} />
            <Typography variant="h6">No printers configured</Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
              Add a printer to get started
            </Typography>
            <Button variant="contained" startIcon={<Add />} onClick={handleAddClick}>
              Add Printer
            </Button>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {printers.map((printer) => (
              <Grid item xs={12} sm={6} md={4} key={printer.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <CardContent sx={{ flex: 1 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        mb: 1,
                      }}
                    >
                      <Typography variant="h6" component="h2">
                        {printer.name}
                      </Typography>
                      <Chip
                        icon={
                          printer.status === 'online' ? (
                            <CheckCircle />
                          ) : (
                            <Cancel />
                          )
                        }
                        label={printer.status}
                        color={printer.status === 'online' ? 'success' : 'error'}
                        size="small"
                      />
                    </Box>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ fontFamily: 'monospace', mb: 1 }}
                    >
                      {printer.ip}
                    </Typography>

                    {printer.description && (
                      <Typography variant="body2" color="text.secondary">
                        {printer.description}
                      </Typography>
                    )}

                    {printer.continuousPrint?.active && (
                      <Box sx={{ mt: 2 }}>
                        <Chip
                          icon={<PlayArrow />}
                          label={`Continuous: ${printer.continuousPrint.count} labels`}
                          color="primary"
                          size="small"
                        />
                      </Box>
                    )}

                    {printer.lastPrint && (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ mt: 1 }}
                      >
                        Last print:{' '}
                        {new Date(printer.lastPrint).toLocaleString()}
                      </Typography>
                    )}
                  </CardContent>

                  <Divider />

                  <CardActions sx={{ justifyContent: 'space-between', px: 2 }}>
                    <Box>
                      <Tooltip title="Refresh Status">
                        <IconButton
                          size="small"
                          onClick={() => handleRefreshStatus(printer.id)}
                          disabled={statusPolling[printer.id]}
                        >
                          {statusPolling[printer.id] ? (
                            <CircularProgress size={20} />
                          ) : (
                            <Refresh />
                          )}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Check Peel Sensor">
                        <IconButton
                          size="small"
                          onClick={() => handleCheckPeelSensor(printer.id)}
                        >
                          <Sensors />
                        </IconButton>
                      </Tooltip>
                      {printer.continuousPrint?.active ? (
                        <Tooltip title="Stop Continuous Print">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleStopContinuous(printer.id)}
                          >
                            <Stop />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <Tooltip title="Start Continuous Print">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleContinuousClick(printer)}
                          >
                            <PlayArrow />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                    <Box>
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => handleEditClick(printer)}
                        >
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteClick(printer)}
                        >
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingPrinter ? 'Edit Printer' : 'Add Printer'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="IP Address"
              value={formData.ip}
              onChange={(e) => setFormData({ ...formData, ip: e.target.value })}
              placeholder="192.168.1.100"
              fullWidth
              autoFocus
            />
            <TextField
              label="Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Warehouse Printer 1"
              fullWidth
            />
            <TextField
              label="Description (optional)"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Located near shipping dock"
              fullWidth
              multiline
              rows={2}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSave}
            variant="contained"
            disabled={!formData.ip || !formData.name}
          >
            {editingPrinter ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Delete Printer?</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{printerToDelete?.name}"? This
            action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Continuous Print Dialog */}
      <Dialog
        open={continuousDialogOpen}
        onClose={() => setContinuousDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Start Continuous Printing</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter ZPL code for continuous label printing. The printer will
            automatically print the next label when the peel sensor detects a
            label has been taken.
          </Typography>
          <TextField
            label="ZPL Code"
            value={zplInput}
            onChange={(e) => setZplInput(e.target.value)}
            fullWidth
            multiline
            rows={8}
            sx={{ fontFamily: 'monospace' }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setContinuousDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleStartContinuous}
            variant="contained"
            startIcon={<PlayArrow />}
            disabled={!zplInput}
          >
            Start
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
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

export default PrinterManagement;
