import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Chip,
  Autocomplete,
  CircularProgress,
  Divider,
  Button,
} from '@mui/material';
import { FolderOpen } from '@mui/icons-material';
import { useTemplates } from '../hooks/useTemplates';
import { useProducts } from '../hooks/useProducts';
import { useVariables } from '../hooks/useVariables';
import { generateVoicePickCode } from '../utils/pti';
import { generateZPL } from '../utils/zpl';
import TemplateBrowser from './TemplateBrowser';

// Date format options for pack date
const DATE_FORMAT_OPTIONS = [
  { value: 'YYMMDD', label: 'YYMMDD (PTI Standard)' },
  { value: 'MMDDYY', label: 'MMDDYY' },
  { value: 'DDMMYY', label: 'DDMMYY' },
  { value: 'MM/DD/YY', label: 'MM/DD/YY' },
  { value: 'YYDDD', label: 'YYDDD (Julian)' },
  { value: 'MMMDDYY', label: 'MMMDDYY (e.g., JAN1525)' },
];

/**
 * Shared Label Configuration Panel
 * Used by both PrintWorkflow and StationConfig to configure label printing
 *
 * Props:
 * - config: { template_id, product, lot_number, copies, variable_values, pack_date_format, pack_date_offset }
 * - onConfigChange: (newConfig) => void
 * - showCopies: boolean (default: true)
 * - actionButton: React node for custom action button (e.g., Save, Print)
 * - disabled: boolean
 */
function LabelConfigPanel({
  config,
  onConfigChange,
  showCopies = true,
  actionButton,
  disabled = false,
}) {
  const canvasRef = useRef(null);
  const { templates, folders, loading: templatesLoading, moveToFolder, deleteTemplate } = useTemplates();
  const [templateBrowserOpen, setTemplateBrowserOpen] = useState(false);
  const { searchProducts } = useProducts();
  const { fetchVariables } = useVariables();

  // Template variables
  const [templateVariables, setTemplateVariables] = useState([]);

  // Product search
  const [productOptions, setProductOptions] = useState([]);
  const [productSearchLoading, setProductSearchLoading] = useState(false);

  // Auto-generated base pack date (today)
  const basePackDate = useMemo(() => new Date(), []);

  // Format a date with the given format and offset
  const formatPackDate = useCallback((format, offsetDays = 0) => {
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

  // Display pack date (used for preview, defaults to MM/DD/YY)
  const packDate = useMemo(() => formatPackDate('MM/DD/YY', 0), [formatPackDate]);

  // Pack date for voice pick code (uses configured format and offset)
  const voicePickPackDate = useMemo(() => {
    const format = config.pack_date_format || 'YYMMDD';
    const offset = config.pack_date_offset || 0;
    return formatPackDate(format, offset);
  }, [formatPackDate, config.pack_date_format, config.pack_date_offset]);

  // Initialize product options when config.product changes
  useEffect(() => {
    if (config.product) {
      // Always ensure the config product is in the options
      setProductOptions(prev => {
        const exists = prev.some(p => p.id === config.product.id);
        if (exists) return prev;
        return [config.product, ...prev];
      });
    }
  }, [config.product]);

  // Handle product search
  const handleProductSearch = useCallback(
    async (query) => {
      if (!query || query.length < 2) {
        setProductOptions(config.product ? [config.product] : []);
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
    [searchProducts, config.product]
  );

  // Load template variables when template changes
  useEffect(() => {
    const loadVariables = async () => {
      if (config.template_id) {
        try {
          const vars = await fetchVariables(config.template_id);
          setTemplateVariables(vars);
          // Initialize variable values with defaults
          const initialValues = {};
          vars.forEach((v) => {
            initialValues[v.key] = config.variable_values?.[v.key] || v.default_value || '';
          });
          // Only update if there are new variables to initialize
          const hasNewVars = vars.some(v => config.variable_values?.[v.key] === undefined);
          if (hasNewVars) {
            onConfigChange({
              ...config,
              variable_values: { ...initialValues, ...config.variable_values },
            });
          }
        } catch (err) {
          console.error('Failed to fetch variables:', err);
          setTemplateVariables([]);
        }
      } else {
        setTemplateVariables([]);
      }
    };
    loadVariables();
  }, [config.template_id, fetchVariables]);

  // Get selected template
  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === config.template_id),
    [templates, config.template_id]
  );

  // Generate voice pick code using configured date format and offset
  const voicePickCode = useMemo(() => {
    const product = config.product || {};
    return generateVoicePickCode(
      product.gtin || '00000000000000',
      config.lot_number || 'LOT000',
      voicePickPackDate
    );
  }, [config.product, config.lot_number, voicePickPackDate]);

  // Date formatting helper with offset support
  const formatDate = useCallback((format, offsetDays = 0) => {
    if (!packDate) return '';

    // Parse the base date
    let baseDateObj;
    if (packDate.includes('/')) {
      const parts = packDate.split('/');
      const month = parseInt(parts[0], 10) - 1;
      const day = parseInt(parts[1], 10);
      let year = parseInt(parts[2], 10);
      if (year < 100) year += 2000;
      baseDateObj = new Date(year, month, day);
    } else if (packDate.includes('-')) {
      baseDateObj = new Date(packDate);
    } else {
      baseDateObj = new Date(packDate);
    }

    if (isNaN(baseDateObj.getTime())) return packDate;

    // Apply offset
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
      'month': mm,
      'day': dd,
      'year': yyyy,
      'year2': yy,
      'MMM': mmm,
      'raw': packDate
    };

    return formats[format] || packDate;
  }, [packDate]);

  // Merge template with data for preview
  const mergeTemplateWithData = useCallback(() => {
    if (!selectedTemplate) return [];

    const product = config.product || {};
    const lotNumber = config.lot_number || '';
    const customVarValues = config.variable_values || {};

    // Replace variables in a string with fallback support
    const replaceVariables = (str, keepPlaceholders = false) => {
      if (!str) return str;
      let result = str;

      // Replace product variables dynamically with fallback
      result = result.replace(/\{\{product\.(\w+)(?:\|([^}]*))?\}\}/g, (match, field, fallback) => {
        const value = product[field];
        if (value !== undefined && value !== null && value !== '') {
          return String(value);
        }
        if (fallback !== undefined) return fallback;
        return keepPlaceholders ? match : '';
      });

      // Replace date format variables with offset and fallback
      result = result.replace(/\{\{date\.(\w+(?:[-/]\w+)*)(?:\(([+-]?\d+)\))?(?:\|([^}]*))?\}\}/g, (match, format, offset, fallback) => {
        const offsetDays = offset ? parseInt(offset, 10) : 0;
        const formatted = formatDate(format, offsetDays);
        if (formatted) return formatted;
        if (fallback !== undefined) return fallback;
        return keepPlaceholders ? match : '';
      });

      // Replace system variables with fallback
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

      // Replace custom variables with fallback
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
      if (newElement.text) {
        newElement.text = replaceVariables(newElement.text, true);
      }
      if (newElement.data) {
        newElement.data = replaceVariables(newElement.data, false);
      }
      return newElement;
    });
  }, [selectedTemplate, config.product, config.lot_number, config.variable_values, packDate, voicePickCode, formatDate]);

  // Generate ZPL (async for image support)
  const getMergedZPL = useCallback(async () => {
    if (!selectedTemplate) return '';
    const mergedElements = mergeTemplateWithData();
    return await generateZPL(
      mergedElements,
      selectedTemplate.label_width || 812,
      selectedTemplate.label_height || 406
    );
  }, [selectedTemplate, mergeTemplateWithData]);

  // Draw canvas preview
  useEffect(() => {
    if (!canvasRef.current || !selectedTemplate) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const elements = mergeTemplateWithData();
    const labelWidth = selectedTemplate.label_width || 812;
    const labelHeight = selectedTemplate.label_height || 406;

    const scale = Math.min(canvas.width / labelWidth, canvas.height / labelHeight);
    const offsetX = (canvas.width - labelWidth * scale) / 2;
    const offsetY = (canvas.height - labelHeight * scale) / 2;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 1 / scale;
    ctx.strokeRect(0, 0, labelWidth, labelHeight);

    elements.forEach((el) => {
      if (el.visible === false) return;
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

  // Update config helper
  const updateConfig = (updates) => {
    onConfigChange({ ...config, ...updates });
  };

  return (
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
              disabled={disabled || templatesLoading}
              sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
            >
              {selectedTemplate ? selectedTemplate.name : 'Select Template...'}
            </Button>
            {templatesLoading && (
              <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <CircularProgress size={16} />
                <Typography variant="caption">Loading templates...</Typography>
              </Box>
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
              onChange={(_, value) => updateConfig({ product: value })}
              value={config.product || null}
              size="small"
              disabled={disabled}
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
            {config.product && (
              <Box sx={{ mt: 2, p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
                <Typography variant="body2" fontWeight="bold">
                  {config.product.description}
                </Typography>
                <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                  GTIN: {config.product.gtin}
                </Typography>
                {config.product.company_name && (
                  <Typography variant="caption" display="block" color="text.secondary">
                    {config.product.company_name}
                  </Typography>
                )}
                {config.product.commodity && (
                  <Chip label={config.product.commodity} size="small" sx={{ mt: 0.5 }} />
                )}
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Template Variables */}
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
                      <FormControl fullWidth size="small" required={v.required} disabled={disabled}>
                        <InputLabel>{v.label}</InputLabel>
                        <Select
                          value={config.variable_values?.[v.key] || ''}
                          label={v.label}
                          onChange={(e) =>
                            updateConfig({
                              variable_values: {
                                ...config.variable_values,
                                [v.key]: e.target.value,
                              },
                            })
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
                        value={config.variable_values?.[v.key] || ''}
                        onChange={(e) =>
                          updateConfig({
                            variable_values: {
                              ...config.variable_values,
                              [v.key]: e.target.value,
                            },
                          })
                        }
                        fullWidth
                        size="small"
                        type={v.field_type === 'number' ? 'number' : 'text'}
                        placeholder={v.default_value || ''}
                        required={v.required}
                        disabled={disabled}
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
              <Grid item xs={showCopies ? 6 : 12}>
                <TextField
                  label="Lot Number"
                  value={config.lot_number || ''}
                  onChange={(e) => updateConfig({ lot_number: e.target.value.toUpperCase() })}
                  fullWidth
                  size="small"
                  required
                  disabled={disabled}
                />
              </Grid>
              {showCopies && (
                <Grid item xs={6}>
                  <TextField
                    label="Copies"
                    type="number"
                    value={config.copies || 1}
                    onChange={(e) => updateConfig({ copies: Math.max(1, parseInt(e.target.value) || 1) })}
                    inputProps={{ min: 1, max: 100 }}
                    fullWidth
                    size="small"
                    disabled={disabled}
                  />
                </Grid>
              )}
            </Grid>

            {/* Pack Date Settings for Voice Pick */}
            <Divider sx={{ my: 2 }} />
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Pack Date (for Voice Pick Code)
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <FormControl fullWidth size="small" disabled={disabled}>
                  <InputLabel>Date Format</InputLabel>
                  <Select
                    value={config.pack_date_format || 'YYMMDD'}
                    label="Date Format"
                    onChange={(e) => updateConfig({ pack_date_format: e.target.value })}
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
                  value={config.pack_date_offset || 0}
                  onChange={(e) => updateConfig({ pack_date_offset: parseInt(e.target.value) || 0 })}
                  inputProps={{ min: -365, max: 365 }}
                  fullWidth
                  size="small"
                  disabled={disabled}
                  helperText={config.pack_date_offset ? `${config.pack_date_offset > 0 ? '+' : ''}${config.pack_date_offset} days` : 'Today'}
                />
              </Grid>
            </Grid>

            {/* Voice Pick Display */}
            {config.product && (
              <Box sx={{ mt: 2, mb: 2, p: 1.5, bgcolor: 'action.hover', borderRadius: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Voice Pick Code
                  </Typography>
                  <Chip
                    label={voicePickCode}
                    color="primary"
                    sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}
                  />
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Pack Date: <strong>{voicePickPackDate}</strong>
                </Typography>
              </Box>
            )}

            {actionButton && (
              <>
                <Divider sx={{ my: 2 }} />
                {actionButton}
              </>
            )}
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
              {config.template_id ? (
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

      {/* Template Browser */}
      <TemplateBrowser
        open={templateBrowserOpen}
        onClose={() => setTemplateBrowserOpen(false)}
        templates={templates}
        folders={folders}
        onSelect={(template) => {
          updateConfig({ template_id: template.id });
          setTemplateBrowserOpen(false);
        }}
        onMoveToFolder={moveToFolder}
        onDeleteTemplate={deleteTemplate}
      />
    </Grid>
  );
}

export default LabelConfigPanel;
