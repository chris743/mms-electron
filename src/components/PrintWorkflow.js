import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Card,
  CardContent,
  Grid,
  TextField,
  Autocomplete,
  Paper,
  Chip,
  Divider,
  CircularProgress,
  Snackbar,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Badge,
} from '@mui/material';
import {
  Print,
  CheckCircle,
  Cancel,
  PlayArrow,
  Stop,
  Refresh,
  Clear,
  FolderOpen,
} from '@mui/icons-material';
import { usePrinterAPI } from '../hooks/usePrinterAPI';
import { useTemplates } from '../hooks/useTemplates';
import { useProducts } from '../hooks/useProducts';
import { useVariables } from '../hooks/useVariables';
import { usePrinterConfig } from '../hooks/usePrinterConfig';
import { generateVoicePickCode } from '../utils/pti';
import { generateZPL } from '../utils/zpl';
import ThemeToggle from './ThemeToggle';
import TemplateBrowser from './TemplateBrowser';

const PRINTER_LIST_WIDTH = 280;

function PrintWorkflow() {
  const navigate = useNavigate();
  const { printers, printLabel, startContinuousPrint, stopContinuousPrint, fetchPrinters, checkPrinterStatus } = usePrinterAPI();
  const { templates, folders, loading: templatesLoading, moveToFolder, deleteTemplate } = useTemplates();
  const [templateBrowserOpen, setTemplateBrowserOpen] = useState(false);
  const { searchProducts } = useProducts();
  const { fetchVariables } = useVariables();
  const { configs, fetchAllConfigs, fetchConfig, saveConfig, clearConfig } = usePrinterConfig();
  const canvasRef = useRef(null);

  // Track if we're loading config to prevent save loops
  const [loadingConfig, setLoadingConfig] = useState(false);

  // Selection state
  const [selectedPrinterId, setSelectedPrinterId] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Print options
  const [lotNumber, setLotNumber] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [continuousMode, setContinuousMode] = useState(false);

  // Pack date settings for voice pick code
  const [packDateFormat, setPackDateFormat] = useState('YYMMDD');
  const [packDateOffset, setPackDateOffset] = useState(0);

  // Date format options
  const DATE_FORMAT_OPTIONS = [
    { value: 'YYMMDD', label: 'YYMMDD (PTI Standard)' },
    { value: 'MMDDYY', label: 'MMDDYY' },
    { value: 'DDMMYY', label: 'DDMMYY' },
    { value: 'MM/DD/YY', label: 'MM/DD/YY' },
    { value: 'YYDDD', label: 'YYDDD (Julian)' },
    { value: 'MMMDDYY', label: 'MMMDDYY (e.g., JAN1525)' },
  ];

  // Base pack date (today)
  const basePackDate = new Date();

  // Format pack date with given format and offset
  const formatPackDateValue = useCallback((format, offsetDays = 0) => {
    const dateObj = new Date(basePackDate);
    if (offsetDays !== 0) {
      dateObj.setDate(dateObj.getDate() + offsetDays);
    }

    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    const yy = String(dateObj.getFullYear()).slice(-2);
    const yyyy = String(dateObj.getFullYear());
    const mmm = months[dateObj.getMonth()];

    // Calculate Julian day
    const startOfYear = new Date(dateObj.getFullYear(), 0, 0);
    const diff = dateObj - startOfYear;
    const oneDay = 1000 * 60 * 60 * 24;
    const julian = String(Math.floor(diff / oneDay)).padStart(3, '0');

    const formats = {
      'MMMDD': `${mmm}${dd}`,
      'DDMMM': `${dd}${mmm}`,
      'MMMDDYY': `${mmm}${dd}${yy}`,
      'DDMMMYY': `${dd}${mmm}${yy}`,
      'MMDDYY': `${mm}${dd}${yy}`,
      'DDMMYY': `${dd}${mm}${yy}`,
      'YYMMDD': `${yy}${mm}${dd}`,
      'MM/DD/YY': `${mm}/${dd}/${yy}`,
      'DD/MM/YY': `${dd}/${mm}/${yy}`,
      'MM-DD-YY': `${mm}-${dd}-${yy}`,
      'YYYY-MM-DD': `${yyyy}-${mm}-${dd}`,
      'julian': julian,
      'YYDDD': `${yy}${julian}`,
      'YYYYDDD': `${yyyy}${julian}`,
    };

    return formats[format] || `${mm}/${dd}/${yy}`;
  }, [basePackDate]);

  // Display pack date (MM/DD/YY format)
  const packDate = formatPackDateValue('MM/DD/YY', 0);

  // Pack date for voice pick code (uses configured format and offset)
  const voicePickPackDate = formatPackDateValue(packDateFormat, packDateOffset);

  // Custom variable values (keyed by variable key)
  const [customVarValues, setCustomVarValues] = useState({});
  // Template variables (fetched from database)
  const [templateVariables, setTemplateVariables] = useState([]);

  // Product search
  const [productOptions, setProductOptions] = useState([]);
  const [productSearchLoading, setProductSearchLoading] = useState(false);

  // Ensure selected product is always in options
  useEffect(() => {
    if (selectedProduct) {
      setProductOptions(prev => {
        const exists = prev.some(p => p.id === selectedProduct.id);
        if (exists) return prev;
        return [selectedProduct, ...prev];
      });
    }
  }, [selectedProduct]);

  // UI state
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [printing, setPrinting] = useState(false);

  // Get selected printer object
  const selectedPrinter = printers.find((p) => p.id === selectedPrinterId);

  // Load all printer configs on mount
  useEffect(() => {
    fetchAllConfigs();
  }, [fetchAllConfigs]);

  // Auto-select first printer on load
  useEffect(() => {
    if (printers.length > 0 && !selectedPrinterId) {
      setSelectedPrinterId(printers[0].id);
    }
  }, [printers, selectedPrinterId]);

  // Apply saved config when printer is selected
  useEffect(() => {
    const applyConfig = async () => {
      if (!selectedPrinterId) return;

      setLoadingConfig(true);
      try {
        const config = await fetchConfig(selectedPrinterId);
        if (config) {
          // Apply saved template
          if (config.template) {
            setSelectedTemplate(config.template);
          } else {
            setSelectedTemplate(null);
          }

          // Apply saved product
          if (config.product) {
            setSelectedProduct(config.product);
            setProductOptions([config.product]); // Add to options so it shows in autocomplete
          } else {
            setSelectedProduct(null);
          }

          // Apply saved lot number
          if (config.lot_number) {
            setLotNumber(config.lot_number);
          }

          // Apply saved variable values
          if (config.variable_values && Object.keys(config.variable_values).length > 0) {
            setCustomVarValues(config.variable_values);
          }
        } else {
          // No saved config - reset to defaults
          setSelectedTemplate(null);
          setSelectedProduct(null);
          setLotNumber('');
          setCustomVarValues({});
        }
      } catch (err) {
        console.error('Failed to load printer config:', err);
      } finally {
        setLoadingConfig(false);
      }
    };

    applyConfig();
  }, [selectedPrinterId, fetchConfig]);

  // Fetch variables from database and initialize values when template changes
  useEffect(() => {
    const loadVariables = async () => {
      if (selectedTemplate?.id) {
        try {
          const vars = await fetchVariables(selectedTemplate.id);
          setTemplateVariables(vars);

          // Only initialize values with defaults if not loading from config
          if (!loadingConfig) {
            const initialValues = {};
            vars.forEach((v) => {
              initialValues[v.key] = v.default_value || '';
            });
            setCustomVarValues(initialValues);
          }
        } catch (err) {
          console.error('Failed to fetch variables:', err);
          setTemplateVariables([]);
          setCustomVarValues({});
        }
      } else {
        setTemplateVariables([]);
        setCustomVarValues({});
      }
    };

    loadVariables();
  }, [selectedTemplate, fetchVariables, loadingConfig]);

  // Auto-save config when selections change
  useEffect(() => {
    // Don't save while loading config or if no printer selected
    if (loadingConfig || !selectedPrinterId) return;

    // Debounce the save
    const saveTimeout = setTimeout(() => {
      saveConfig(selectedPrinterId, {
        template_id: selectedTemplate?.id || null,
        product_id: selectedProduct?.id || null,
        lot_number: lotNumber,
        variable_values: customVarValues,
      }).catch((err) => {
        console.error('Failed to save printer config:', err);
      });
    }, 500);

    return () => clearTimeout(saveTimeout);
  }, [selectedPrinterId, selectedTemplate, selectedProduct, lotNumber, customVarValues, loadingConfig, saveConfig, packDateFormat, packDateOffset]);

  // Handle product search
  const handleProductSearch = useCallback(
    async (query) => {
      if (!query || query.length < 2) {
        // Keep selected product in options so it stays visible
        setProductOptions(selectedProduct ? [selectedProduct] : []);
        return;
      }

      setProductSearchLoading(true);
      try {
        const results = await searchProducts(query);
        setProductOptions(results);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setProductSearchLoading(false);
      }
    },
    [searchProducts, selectedProduct]
  );

  // Merge template with product data
  const mergeTemplateWithData = useCallback(() => {
    if (!selectedTemplate) return [];

    const product = selectedProduct || {};
    const voicePickCode = generateVoicePickCode(
      product.gtin || '00000000000000',
      lotNumber || 'LOT000',
      voicePickPackDate
    );

    // Parse date and create formatting helper with optional day offset
    const formatDate = (format, offsetDays = 0) => {
      if (!packDate) return '';

      // Parse the base date - handle various input formats
      let baseDateObj;
      if (packDate.includes('/')) {
        // MM/DD/YY or MM/DD/YYYY format
        const parts = packDate.split('/');
        const month = parseInt(parts[0], 10) - 1;
        const day = parseInt(parts[1], 10);
        let year = parseInt(parts[2], 10);
        if (year < 100) year += 2000;
        baseDateObj = new Date(year, month, day);
      } else if (packDate.includes('-')) {
        // YYYY-MM-DD or similar
        baseDateObj = new Date(packDate);
      } else {
        // Try direct parse
        baseDateObj = new Date(packDate);
      }

      if (isNaN(baseDateObj.getTime())) return packDate; // Return original if can't parse

      // Apply day offset
      const dateObj = new Date(baseDateObj);
      if (offsetDays !== 0) {
        dateObj.setDate(dateObj.getDate() + offsetDays);
      }

      const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
      const dd = String(dateObj.getDate()).padStart(2, '0');
      const yy = String(dateObj.getFullYear()).slice(-2);
      const yyyy = String(dateObj.getFullYear());
      const mmm = months[dateObj.getMonth()];

      // Calculate Julian day (day of year)
      const startOfYear = new Date(dateObj.getFullYear(), 0, 0);
      const diff = dateObj - startOfYear;
      const oneDay = 1000 * 60 * 60 * 24;
      const julian = String(Math.floor(diff / oneDay)).padStart(3, '0');

      // Format mapping
      const formats = {
        'MMMDD': `${mmm}${dd}`,
        'DDMMM': `${dd}${mmm}`,
        'MMMDDYY': `${mmm}${dd}${yy}`,
        'DDMMMYY': `${dd}${mmm}${yy}`,
        'MMDDYY': `${mm}${dd}${yy}`,
        'DDMMYY': `${dd}${mm}${yy}`,
        'YYMMDD': `${yy}${mm}${dd}`,
        'MM/DD/YY': `${mm}/${dd}/${yy}`,
        'DD/MM/YY': `${dd}/${mm}/${yy}`,
        'MM-DD-YY': `${mm}-${dd}-${yy}`,
        'YYYY-MM-DD': `${yyyy}-${mm}-${dd}`,
        'julian': julian,
        'YYDDD': `${yy}${julian}`,
        'YYYYDDD': `${yyyy}${julian}`,
        'month': mm,
        'day': dd,
        'year': yyyy,
        'year2': yy,
        'MMM': mmm,
        'raw': packDate
      };

      return formats[format] || packDate;
    };

    // Helper to replace all variable placeholders in a string
    // Supports fallback syntax: {{variable|fallback}}
    const replaceVariables = (str, keepPlaceholders = false) => {
      if (!str) return str;

      let result = str;

      // Replace product variables dynamically - handles any field from the products table
      // Supports: {{product.field}} or {{product.field|fallback}}
      result = result.replace(/\{\{product\.(\w+)(?:\|([^}]*))?\}\}/g, (match, field, fallback) => {
        const value = product[field];
        if (value !== undefined && value !== null && value !== '') {
          return String(value);
        }
        // Use fallback if provided, otherwise keep placeholder or empty
        if (fallback !== undefined) return fallback;
        return keepPlaceholders ? match : '';
      });

      // Replace date format variables - {{date.FORMAT}}, {{date.FORMAT(offset)}}, or with fallback
      // Supports: {{date.FORMAT|fallback}} or {{date.FORMAT(offset)|fallback}}
      result = result.replace(/\{\{date\.(\w+(?:[-/]\w+)*)(?:\(([+-]?\d+)\))?(?:\|([^}]*))?\}\}/g, (match, format, offset, fallback) => {
        const offsetDays = offset ? parseInt(offset, 10) : 0;
        const formatted = formatDate(format, offsetDays);
        if (formatted) return formatted;
        if (fallback !== undefined) return fallback;
        return keepPlaceholders ? match : '';
      });

      // Replace system variables with fallback support
      // {{lot_number}}, {{lot_number|fallback}}, etc.
      result = result.replace(/\{\{lot_number(?:\|([^}]*))?\}\}/g, (match, fallback) => {
        if (lotNumber) return lotNumber;
        if (fallback !== undefined) return fallback;
        return keepPlaceholders ? '{{lot_number}}' : '';
      });

      result = result.replace(/\{\{pack_date(?:\|([^}]*))?\}\}/g, (match, fallback) => {
        if (packDate) return packDate;
        if (fallback !== undefined) return fallback;
        return keepPlaceholders ? '{{pack_date}}' : '';
      });

      result = result.replace(/\{\{voice_pick(?:\|([^}]*))?\}\}/g, (match, fallback) => {
        if (voicePickCode) return voicePickCode;
        if (fallback !== undefined) return fallback;
        return keepPlaceholders ? '{{voice_pick}}' : '';
      });

      // Replace custom variables with fallback support
      // First, handle variables with fallbacks
      result = result.replace(/\{\{custom\.(\w+)(?:\|([^}]*))?\}\}/g, (match, key, fallback) => {
        const value = customVarValues[key];
        if (value !== undefined && value !== null && value !== '') {
          return String(value);
        }
        if (fallback !== undefined) return fallback;
        return keepPlaceholders ? `{{custom.${key}}}` : '';
      });

      return result;
    };

    return selectedTemplate.elements.map((element) => {
      const newElement = { ...element };

      // Replace text placeholders (keep placeholders visible if no data)
      if (newElement.text) {
        newElement.text = replaceVariables(newElement.text, true);
      }

      // Replace barcode data placeholders (use safe defaults for barcodes)
      if (newElement.data) {
        newElement.data = replaceVariables(newElement.data, false)
          || (element.type === 'barcode-gs1' ? '00000000000000' : '');
      }

      return newElement;
    });
  }, [selectedTemplate, selectedProduct, lotNumber, customVarValues, voicePickPackDate]);

  // Generate ZPL from merged template (async for image support)
  const getMergedZPL = useCallback(async () => {
    if (!selectedTemplate) return '';
    const mergedElements = mergeTemplateWithData();
    return await generateZPL(
      mergedElements,
      selectedTemplate.label_width || 812,
      selectedTemplate.label_height || 406
    );
  }, [selectedTemplate, mergeTemplateWithData]);

  // Draw label preview
  useEffect(() => {
    if (!canvasRef.current || !selectedTemplate) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const elements = mergeTemplateWithData();
    const labelWidth = selectedTemplate.label_width || 812;
    const labelHeight = selectedTemplate.label_height || 406;

    // Scale to fit container
    const scale = Math.min(canvas.width / labelWidth, canvas.height / labelHeight);
    const offsetX = (canvas.width - labelWidth * scale) / 2;
    const offsetY = (canvas.height - labelHeight * scale) / 2;

    // Clear and draw background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Draw label border
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 1 / scale;
    ctx.strokeRect(0, 0, labelWidth, labelHeight);

    // Draw elements
    elements.forEach((el) => {
      if (!el.visible) return;

      ctx.save();
      ctx.translate(el.x || 0, el.y || 0);

      if (el.type === 'text' || el.type === 'voicepick') {
        ctx.fillStyle = '#000';
        ctx.font = `${el.bold ? 'bold ' : ''}${el.fontSize || 14}px ${el.fontFamily || 'Arial'}`;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text || '', 0, 0);
      } else if (el.type === 'datebox') {
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, el.width || 80, el.height || 40);
        ctx.fillStyle = '#000';
        ctx.font = `bold ${el.fontSize || 18}px Arial`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(el.text || '', (el.width || 80) / 2, (el.height || 40) / 2);
        ctx.textAlign = 'left';
      } else if (el.type === 'box') {
        ctx.strokeStyle = '#000';
        ctx.lineWidth = el.borderWidth || 2;
        ctx.strokeRect(0, 0, el.width || 100, el.height || 50);
      } else if (el.type === 'line') {
        ctx.strokeStyle = '#000';
        ctx.lineWidth = el.height || 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(el.width || 200, 0);
        ctx.stroke();
      } else if (el.type?.startsWith('barcode')) {
        // Draw placeholder barcode
        ctx.fillStyle = '#000';
        const barWidth = el.width || 200;
        const barHeight = el.height || 60;
        for (let i = 0; i < barWidth; i += 4) {
          if (Math.random() > 0.3) {
            ctx.fillRect(i, 0, 2, barHeight * 0.8);
          }
        }
        if (el.showText && el.data) {
          ctx.font = '10px monospace';
          ctx.textBaseline = 'top';
          ctx.fillText(el.data.substring(0, 30), 0, barHeight * 0.85);
        }
      } else if (el.type === 'image' && el.imageData) {
        // Draw image - load and draw asynchronously
        const img = new window.Image();
        img.onload = () => {
          ctx.save();
          ctx.translate(offsetX, offsetY);
          ctx.scale(scale, scale);
          ctx.translate(el.x || 0, el.y || 0);
          ctx.drawImage(img, 0, 0, el.width || 100, el.height || 100);
          ctx.restore();
        };
        img.src = el.imageData;
      }

      ctx.restore();
    });

    ctx.restore();
  }, [selectedTemplate, mergeTemplateWithData]);

  // Handle print
  const handlePrint = async () => {
    if (!selectedPrinter || !selectedTemplate || !selectedProduct) return;

    setPrinting(true);
    try {
      const zpl = await getMergedZPL();

      if (continuousMode) {
        await startContinuousPrint(selectedPrinter.id, zpl);
        setSnackbar({
          open: true,
          message: 'Continuous printing started',
          severity: 'success',
        });
      } else {
        for (let i = 0; i < quantity; i++) {
          await printLabel(selectedPrinter.id, zpl);
        }
        setSnackbar({
          open: true,
          message: `${quantity} label(s) sent to ${selectedPrinter.name}`,
          severity: 'success',
        });
      }
      fetchPrinters(); // Refresh to get updated print counts
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Print failed: ${err.message}`,
        severity: 'error',
      });
    } finally {
      setPrinting(false);
    }
  };

  // Handle stop continuous print
  const handleStopContinuous = async () => {
    if (!selectedPrinter) return;
    try {
      await stopContinuousPrint(selectedPrinter.id);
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

  // Start continuous print on a specific printer
  const handleStartPrinter = async (printerId) => {
    if (!selectedTemplate || !selectedProduct || !lotNumber) {
      setSnackbar({
        open: true,
        message: 'Please select a template, product, and enter lot number first',
        severity: 'warning',
      });
      return;
    }

    const printer = printers.find((p) => p.id === printerId);
    if (!printer) return;

    try {
      const zpl = await getMergedZPL();
      await startContinuousPrint(printerId, zpl);
      setSnackbar({
        open: true,
        message: `Continuous printing started on ${printer.name}`,
        severity: 'success',
      });
      fetchPrinters();
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Failed to start: ${err.message}`,
        severity: 'error',
      });
    }
  };

  // Stop continuous print on a specific printer
  const handleStopPrinter = async (printerId) => {
    const printer = printers.find((p) => p.id === printerId);
    if (!printer) return;

    try {
      await stopContinuousPrint(printerId);
      setSnackbar({
        open: true,
        message: `Printing stopped on ${printer.name}`,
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

  // Refresh printer status
  const handleRefreshStatus = async (printerId) => {
    try {
      await checkPrinterStatus(printerId);
    } catch (err) {
      // Ignore errors
    }
  };

  // Clear printer config
  const handleClearConfig = async (printerId) => {
    const printer = printers.find((p) => p.id === printerId);
    if (!printer) return;

    try {
      await clearConfig(printerId);

      // If this is the selected printer, reset the UI state
      if (printerId === selectedPrinterId) {
        setSelectedTemplate(null);
        setSelectedProduct(null);
        setLotNumber('');
        setCustomVarValues({});
        setTemplateVariables([]);
      }

      setSnackbar({
        open: true,
        message: `Cleared config for ${printer.name}`,
        severity: 'success',
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Failed to clear config: ${err.message}`,
        severity: 'error',
      });
    }
  };

  const canPrint = selectedPrinter && selectedTemplate && selectedProduct && lotNumber;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <AppBar position="static" color="default" elevation={1}>
        <Toolbar>
          <Print sx={{ mr: 1 }} />
          <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
            Print Workflow
          </Typography>
          <ThemeToggle />
          <IconButton onClick={() => fetchPrinters()}>
            <Refresh />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Sidebar: Printer List */}
        <Paper
          sx={{
            width: PRINTER_LIST_WIDTH,
            flexShrink: 0,
            borderRadius: 0,
            borderRight: 1,
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="subtitle2" color="text.secondary">
              PRINTERS
            </Typography>
          </Box>
          <List sx={{ flex: 1, overflow: 'auto', p: 0 }}>
            {printers.map((printer) => (
              <Box
                key={printer.id}
                sx={{
                  borderBottom: 1,
                  borderColor: 'divider',
                  bgcolor: selectedPrinterId === printer.id ? 'action.selected' : 'transparent',
                  borderLeft: selectedPrinterId === printer.id ? 3 : 0,
                  borderLeftColor: 'primary.main',
                }}
              >
                <ListItemButton
                  selected={selectedPrinterId === printer.id}
                  onClick={() => setSelectedPrinterId(printer.id)}
                  sx={{ py: 1 }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Badge
                      badgeContent={printer.continuousPrint?.active ? printer.continuousPrint.count : null}
                      color="primary"
                      max={999}
                    >
                      <Print
                        color={printer.status === 'online' ? 'success' : 'error'}
                      />
                    </Badge>
                  </ListItemIcon>
                  <ListItemText
                    primary={printer.name}
                    secondary={
                      <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {printer.status === 'online' ? (
                          <CheckCircle sx={{ fontSize: 12 }} color="success" />
                        ) : (
                          <Cancel sx={{ fontSize: 12 }} color="error" />
                        )}
                        <Typography variant="caption" component="span">
                          {printer.status}
                        </Typography>
                      </Box>
                    }
                    slotProps={{
                      primary: { noWrap: true, sx: { fontSize: '0.9rem' } },
                    }}
                  />
                </ListItemButton>
                {/* Start/Stop/Clear Buttons */}
                <Box sx={{ display: 'flex', gap: 1, px: 2, pb: 1 }}>
                  {printer.continuousPrint?.active ? (
                    <Button
                      size="small"
                      variant="contained"
                      color="error"
                      startIcon={<Stop />}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStopPrinter(printer.id);
                      }}
                      sx={{ flex: 1 }}
                    >
                      Stop ({printer.continuousPrint.count})
                    </Button>
                  ) : (
                    <Button
                      size="small"
                      variant="contained"
                      color="success"
                      startIcon={<PlayArrow />}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartPrinter(printer.id);
                      }}
                      disabled={!selectedTemplate || !selectedProduct || !lotNumber || printer.status !== 'online'}
                      sx={{ flex: 1 }}
                    >
                      Start
                    </Button>
                  )}
                  <IconButton
                    size="small"
                    color="default"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearConfig(printer.id);
                    }}
                    title="Clear saved config"
                    sx={{
                      border: 1,
                      borderColor: 'divider',
                      '&:hover': { bgcolor: 'error.light', color: 'white' }
                    }}
                  >
                    <Clear fontSize="small" />
                  </IconButton>
                </Box>
              </Box>
            ))}
            {printers.length === 0 && (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography color="text.secondary" variant="body2">
                  No printers configured
                </Typography>
                <Button size="small" onClick={() => navigate('/printers')} sx={{ mt: 1 }}>
                  Add Printer
                </Button>
              </Box>
            )}
          </List>
        </Paper>

        {/* Right Panel: Job Management */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {selectedPrinter ? (
            <>
              {/* Printer Status Bar */}
              <Paper sx={{ p: 2, borderRadius: 0, borderBottom: 1, borderColor: 'divider' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h6">{selectedPrinter.name}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                      {selectedPrinter.ip}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    {selectedPrinter.continuousPrint?.active && (
                      <Chip
                        icon={<PlayArrow />}
                        label={`Continuous: ${selectedPrinter.continuousPrint.count} labels`}
                        color="primary"
                        onDelete={handleStopContinuous}
                        deleteIcon={<Stop />}
                      />
                    )}
                    <Chip
                      icon={selectedPrinter.status === 'online' ? <CheckCircle /> : <Cancel />}
                      label={selectedPrinter.status}
                      color={selectedPrinter.status === 'online' ? 'success' : 'error'}
                    />
                    <IconButton size="small" onClick={() => handleRefreshStatus(selectedPrinter.id)}>
                      <Refresh />
                    </IconButton>
                  </Box>
                </Box>
              </Paper>

              {/* Main Content */}
              <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
                <Grid container spacing={3}>
                  {/* Left Column: Selectors & Options */}
                  <Grid item xs={12} md={6}>
                    {/* Template Selection */}
                    <Card sx={{ mb: 3 }}>
                      <CardContent>
                        <Typography variant="subtitle2" gutterBottom>
                          Label Template
                        </Typography>
                        <Button
                          variant="outlined"
                          fullWidth
                          startIcon={<FolderOpen />}
                          onClick={() => setTemplateBrowserOpen(true)}
                          disabled={templatesLoading}
                          sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                        >
                          {selectedTemplate ? selectedTemplate.name : 'Select Template...'}
                        </Button>
                        {templates.length === 0 && !templatesLoading && (
                          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                            No templates available.{' '}
                            <Button size="small" onClick={() => navigate('/designer')}>
                              Create one
                            </Button>
                          </Typography>
                        )}
                      </CardContent>
                    </Card>

                    {/* Product Selection */}
                    <Card sx={{ mb: 3 }}>
                      <CardContent>
                        <Typography variant="subtitle2" gutterBottom>
                          Product
                        </Typography>
                        <Autocomplete
                          options={productOptions}
                          getOptionLabel={(option) => option.description || ''}
                          loading={productSearchLoading}
                          onInputChange={(_, value) => handleProductSearch(value)}
                          onChange={(_, value) => setSelectedProduct(value)}
                          value={selectedProduct}
                          size="small"
                          isOptionEqualToValue={(option, value) => option?.id === value?.id}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder="Search by description or GTIN..."
                              InputProps={{
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    {productSearchLoading && <CircularProgress size={16} />}
                                    {params.InputProps.endAdornment}
                                  </>
                                ),
                              }}
                            />
                          )}
                          renderOption={(props, option) => {
                            const { key, ...otherProps } = props;
                            return (
                              <Box component="li" key={key} {...otherProps}>
                                <Box>
                                  <Typography variant="body2">{option.description}</Typography>
                                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                                    {option.gtin}
                                  </Typography>
                                </Box>
                              </Box>
                            );
                          }}
                        />
                        {selectedProduct && (
                          <Box sx={{ mt: 2, p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
                            <Typography variant="body2" fontWeight="bold">
                              {selectedProduct.description}
                            </Typography>
                            <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                              GTIN: {selectedProduct.gtin}
                            </Typography>
                            {selectedProduct.company_name && (
                              <Typography variant="caption" display="block" color="text.secondary">
                                {selectedProduct.company_name}
                              </Typography>
                            )}
                          </Box>
                        )}
                      </CardContent>
                    </Card>

                    {/* Template Variables - Prominent Section */}
                    {templateVariables.length > 0 && (
                      <Card sx={{ mb: 3, border: 2, borderColor: 'primary.main' }}>
                        <CardContent>
                          <Typography variant="subtitle2" gutterBottom color="primary">
                            Label Variables
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                            Fill in these values for the label
                          </Typography>
                          <Grid container spacing={2}>
                            {templateVariables.map((v) => (
                              <Grid item xs={6} key={v.key}>
                                {v.field_type === 'select' && v.options ? (
                                  <FormControl fullWidth size="small" required={v.required}>
                                    <InputLabel>{v.label}</InputLabel>
                                    <Select
                                      value={customVarValues[v.key] || ''}
                                      label={v.label}
                                      onChange={(e) =>
                                        setCustomVarValues((prev) => ({
                                          ...prev,
                                          [v.key]: e.target.value,
                                        }))
                                      }
                                    >
                                      {v.options.map((opt) => (
                                        <MenuItem key={opt} value={opt}>
                                          {opt}
                                        </MenuItem>
                                      ))}
                                    </Select>
                                  </FormControl>
                                ) : (
                                  <TextField
                                    label={v.label}
                                    value={customVarValues[v.key] || ''}
                                    onChange={(e) =>
                                      setCustomVarValues((prev) => ({
                                        ...prev,
                                        [v.key]: e.target.value,
                                      }))
                                    }
                                    fullWidth
                                    size="small"
                                    type={v.field_type === 'number' ? 'number' : 'text'}
                                    placeholder={v.default_value || ''}
                                    required={v.required}
                                    helperText={v.required ? 'Required' : ''}
                                  />
                                )}
                              </Grid>
                            ))}
                          </Grid>
                        </CardContent>
                      </Card>
                    )}

                    {/* Print Options */}
                    <Card>
                      <CardContent>
                        <Typography variant="subtitle2" gutterBottom>
                          Print Options
                        </Typography>
                        <Grid container spacing={2}>
                          <Grid item xs={6}>
                            <TextField
                              label="Lot Number"
                              value={lotNumber}
                              onChange={(e) => setLotNumber(e.target.value.toUpperCase())}
                              fullWidth
                              size="small"
                              required
                            />
                          </Grid>
                          <Grid item xs={6}>
                            <FormControl fullWidth size="small">
                              <InputLabel>Mode</InputLabel>
                              <Select
                                value={continuousMode ? 'continuous' : 'single'}
                                label="Mode"
                                onChange={(e) => setContinuousMode(e.target.value === 'continuous')}
                              >
                                <MenuItem value="single">Single Print</MenuItem>
                                <MenuItem value="continuous">Continuous</MenuItem>
                              </Select>
                            </FormControl>
                          </Grid>
                          {!continuousMode && (
                            <Grid item xs={6}>
                              <TextField
                                label="Quantity"
                                type="number"
                                value={quantity}
                                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                                fullWidth
                                size="small"
                                slotProps={{ htmlInput: { min: 1, max: 100 } }}
                              />
                            </Grid>
                          )}
                        </Grid>

                        <Divider sx={{ my: 2 }} />

                        {/* Pack Date Settings for Voice Pick */}
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                          Pack Date (for Voice Pick Code)
                        </Typography>
                        <Grid container spacing={2} sx={{ mb: 2 }}>
                          <Grid item xs={6}>
                            <FormControl fullWidth size="small">
                              <InputLabel>Date Format</InputLabel>
                              <Select
                                value={packDateFormat}
                                label="Date Format"
                                onChange={(e) => setPackDateFormat(e.target.value)}
                              >
                                {DATE_FORMAT_OPTIONS.map((opt) => (
                                  <MenuItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          </Grid>
                          <Grid item xs={6}>
                            <TextField
                              label="Day Offset"
                              type="number"
                              value={packDateOffset}
                              onChange={(e) => setPackDateOffset(parseInt(e.target.value) || 0)}
                              fullWidth
                              size="small"
                              slotProps={{ htmlInput: { min: -365, max: 365 } }}
                              helperText={packDateOffset ? `${packDateOffset > 0 ? '+' : ''}${packDateOffset} days` : 'Today'}
                            />
                          </Grid>
                        </Grid>

                        {/* Voice Pick Display */}
                        {selectedProduct && (
                          <Box sx={{ mb: 2, p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                              <Typography variant="caption" color="text.secondary">
                                Voice Pick Code
                              </Typography>
                              <Chip
                                label={generateVoicePickCode(selectedProduct.gtin, lotNumber || 'LOT', voicePickPackDate)}
                                color="primary"
                                sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}
                              />
                            </Box>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              Pack Date: <strong>{voicePickPackDate}</strong>
                            </Typography>
                          </Box>
                        )}

                        <Button
                          variant="contained"
                          fullWidth
                          size="large"
                          startIcon={printing ? <CircularProgress size={20} color="inherit" /> : <PlayArrow />}
                          onClick={handlePrint}
                          disabled={!canPrint || printing}
                        >
                          {continuousMode
                            ? 'Start Continuous Print'
                            : `Print ${quantity} Label${quantity > 1 ? 's' : ''}`}
                        </Button>
                      </CardContent>
                    </Card>
                  </Grid>

                  {/* Right Column: Live Preview */}
                  <Grid item xs={12} md={6}>
                    <Card sx={{ height: '100%', minHeight: 400 }}>
                      <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="subtitle2" gutterBottom>
                          Label Preview
                        </Typography>
                        <Box
                          sx={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: '#f5f5f5',
                            borderRadius: 1,
                            p: 2,
                          }}
                        >
                          {selectedTemplate ? (
                            <canvas
                              ref={canvasRef}
                              width={500}
                              height={250}
                              style={{ maxWidth: '100%', border: '1px solid #ddd' }}
                            />
                          ) : (
                            <Typography color="text.secondary" textAlign="center">
                              Select a template to see preview
                            </Typography>
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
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
              <Print sx={{ fontSize: 64, opacity: 0.3, mb: 2 }} />
              <Typography color="text.secondary">
                Select a printer from the list to get started
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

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

      {/* Template Browser */}
      <TemplateBrowser
        open={templateBrowserOpen}
        onClose={() => setTemplateBrowserOpen(false)}
        templates={templates}
        folders={folders}
        onSelect={(template) => {
          setSelectedTemplate(template);
          setTemplateBrowserOpen(false);
        }}
        onMoveToFolder={moveToFolder}
        onDeleteTemplate={deleteTemplate}
      />
    </Box>
  );
}

export default PrintWorkflow;
