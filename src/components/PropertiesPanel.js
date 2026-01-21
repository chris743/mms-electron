import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  IconButton,
  Checkbox,
  FormControlLabel,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Tooltip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  OpenWith,
  TextFields,
  QrCode,
  Delete,
  ContentCopy,
  Visibility,
  VisibilityOff,
  Lock,
  LockOpen,
  ExpandMore,
  Add,
  DataObject,
  Input,
  Image,
} from '@mui/icons-material';

const PANEL_WIDTH = 300;

// Available product database columns
const PRODUCT_COLUMNS = [
  { key: 'product.description', label: 'Description', column: 'description' },
  { key: 'product.gtin', label: 'GTIN', column: 'gtin' },
  { key: 'product.company_name', label: 'Company Name', column: 'company_name' },
  { key: 'product.company_prefix', label: 'Company Prefix', column: 'company_prefix' },
  { key: 'product.item_reference', label: 'Item Reference', column: 'item_reference' },
  { key: 'product.indicator_digit', label: 'Indicator Digit', column: 'indicator_digit' },
  { key: 'product.external_upc', label: 'External UPC', column: 'external_upc' },
  { key: 'product.external_plu', label: 'External PLU', column: 'external_plu' },
];

// Built-in system variables
const SYSTEM_VARIABLES = [
  { key: 'lot_number', label: 'Lot Number' },
  { key: 'pack_date', label: 'Pack Date' },
  { key: 'voice_pick', label: 'Voice Pick Code' },
];

function PropertiesPanel({
  selectedElement,
  selectedId,
  updateElement,
  deleteElement,
  duplicateElement,
  elements,
  setSelectedId,
  zpl,
  customVariables = [],
  onAddCustomVariable,
  onRemoveCustomVariable,
}) {
  const [newVarDialogOpen, setNewVarDialogOpen] = useState(false);
  const [newVarName, setNewVarName] = useState('');
  const [newVarLabel, setNewVarLabel] = useState('');
  const [newVarDefault, setNewVarDefault] = useState('');

  // Insert variable placeholder at cursor or end of text
  const insertVariable = (varKey) => {
    if (!selectedElement || selectedElement.text === undefined) return;
    const placeholder = `{{${varKey}}}`;
    const newText = selectedElement.text + placeholder;
    updateElement(selectedId, { text: newText });
  };

  // Insert variable into barcode data
  const insertBarcodeVariable = (varKey) => {
    if (!selectedElement || selectedElement.data === undefined) return;
    const placeholder = `{{${varKey}}}`;
    const newData = selectedElement.data + placeholder;
    updateElement(selectedId, { data: newData });
  };

  // Handle adding a new custom variable
  const handleAddVariable = () => {
    if (!newVarName.trim()) return;

    const varKey = newVarName.trim().toLowerCase().replace(/\s+/g, '_');
    onAddCustomVariable({
      key: varKey,
      label: newVarLabel.trim() || newVarName.trim(),
      defaultValue: newVarDefault.trim(),
    });

    setNewVarDialogOpen(false);
    setNewVarName('');
    setNewVarLabel('');
    setNewVarDefault('');
  };

  return (
    <Paper
      elevation={0}
      sx={{
        width: PANEL_WIDTH,
        flexShrink: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderLeft: 1,
        borderColor: 'divider',
        overflow: 'hidden',
      }}
    >
      {selectedElement ? (
        <Box sx={{ overflow: 'auto', flex: 1 }}>
          {/* Header with actions */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              p: 2,
              pb: 1,
            }}
          >
            <Typography variant="subtitle2">Properties</Typography>
            <Box>
              <Tooltip title={selectedElement.locked ? 'Unlock' : 'Lock'}>
                <IconButton
                  size="small"
                  onClick={() =>
                    updateElement(selectedId, { locked: !selectedElement.locked })
                  }
                >
                  {selectedElement.locked ? (
                    <Lock fontSize="small" />
                  ) : (
                    <LockOpen fontSize="small" />
                  )}
                </IconButton>
              </Tooltip>
              <Tooltip title={selectedElement.visible ? 'Hide' : 'Show'}>
                <IconButton
                  size="small"
                  onClick={() =>
                    updateElement(selectedId, { visible: !selectedElement.visible })
                  }
                >
                  {selectedElement.visible ? (
                    <Visibility fontSize="small" />
                  ) : (
                    <VisibilityOff fontSize="small" />
                  )}
                </IconButton>
              </Tooltip>
              <Tooltip title="Duplicate">
                <IconButton
                  size="small"
                  onClick={() => duplicateElement(selectedId)}
                >
                  <ContentCopy fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Delete">
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => deleteElement(selectedId)}
                >
                  <Delete fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>

          <Box sx={{ px: 2 }}>
            {/* Position */}
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                label="X"
                type="number"
                size="small"
                value={Math.round(selectedElement.x)}
                onChange={(e) =>
                  updateElement(selectedId, { x: parseInt(e.target.value) || 0 })
                }
                fullWidth
              />
              <TextField
                label="Y"
                type="number"
                size="small"
                value={Math.round(selectedElement.y)}
                onChange={(e) =>
                  updateElement(selectedId, { y: parseInt(e.target.value) || 0 })
                }
                fullWidth
              />
            </Box>

            {/* Size */}
            {selectedElement.width !== undefined && (
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <TextField
                  label="Width"
                  type="number"
                  size="small"
                  value={selectedElement.width}
                  onChange={(e) =>
                    updateElement(selectedId, {
                      width: parseInt(e.target.value) || 100,
                    })
                  }
                  fullWidth
                />
                {selectedElement.height !== undefined && (
                  <TextField
                    label="Height"
                    type="number"
                    size="small"
                    value={selectedElement.height}
                    onChange={(e) =>
                      updateElement(selectedId, {
                        height: parseInt(e.target.value) || 50,
                      })
                    }
                    fullWidth
                  />
                )}
              </Box>
            )}

            {/* Text properties */}
            {selectedElement.text !== undefined && (
              <>
                <TextField
                  label="Text Content"
                  value={selectedElement.text}
                  onChange={(e) =>
                    updateElement(selectedId, { text: e.target.value })
                  }
                  fullWidth
                  multiline
                  rows={2}
                  size="small"
                  sx={{ mb: 1 }}
                  helperText="Use {{variable}} syntax for dynamic content"
                />

                {/* Variable Insertion for Text */}
                <Accordion defaultExpanded sx={{ mb: 2 }}>
                  <AccordionSummary expandIcon={<ExpandMore />} sx={{ minHeight: 40 }}>
                    <DataObject sx={{ mr: 1, fontSize: 18 }} />
                    <Typography variant="body2">Insert Variables</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0 }}>
                    {/* Product Database Columns */}
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                      Product Fields
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
                      {PRODUCT_COLUMNS.map((col) => (
                        <Chip
                          key={col.key}
                          label={col.label}
                          size="small"
                          variant="outlined"
                          onClick={() => insertVariable(col.key)}
                          sx={{ fontSize: '0.7rem' }}
                        />
                      ))}
                    </Box>

                    {/* System Variables */}
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                      System Variables
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
                      {SYSTEM_VARIABLES.map((v) => (
                        <Chip
                          key={v.key}
                          label={v.label}
                          size="small"
                          variant="outlined"
                          color="primary"
                          onClick={() => insertVariable(v.key)}
                          sx={{ fontSize: '0.7rem' }}
                        />
                      ))}
                    </Box>

                    {/* Custom Variables */}
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                      Custom Variables
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
                      {customVariables.map((v) => (
                        <Chip
                          key={v.key}
                          label={v.label}
                          size="small"
                          variant="outlined"
                          color="secondary"
                          onClick={() => insertVariable(`custom.${v.key}`)}
                          onDelete={() => onRemoveCustomVariable(v.key)}
                          sx={{ fontSize: '0.7rem' }}
                        />
                      ))}
                      <Chip
                        icon={<Add sx={{ fontSize: 14 }} />}
                        label="Add"
                        size="small"
                        variant="outlined"
                        onClick={() => setNewVarDialogOpen(true)}
                        sx={{ fontSize: '0.7rem' }}
                      />
                    </Box>
                  </AccordionDetails>
                </Accordion>

                {selectedElement.fontSize !== undefined && (
                  <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                    <TextField
                      label="Font Size"
                      type="number"
                      size="small"
                      value={selectedElement.fontSize}
                      onChange={(e) =>
                        updateElement(selectedId, {
                          fontSize: parseInt(e.target.value) || 12,
                        })
                      }
                      fullWidth
                    />
                    <FormControl fullWidth size="small">
                      <InputLabel>Font</InputLabel>
                      <Select
                        value={selectedElement.fontFamily || 'Arial'}
                        label="Font"
                        onChange={(e) =>
                          updateElement(selectedId, { fontFamily: e.target.value })
                        }
                      >
                        <MenuItem value="Arial">Arial</MenuItem>
                        <MenuItem value="monospace">Monospace</MenuItem>
                        <MenuItem value="Helvetica">Helvetica</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                )}

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={selectedElement.bold || false}
                      onChange={(e) =>
                        updateElement(selectedId, { bold: e.target.checked })
                      }
                      size="small"
                    />
                  }
                  label="Bold"
                  sx={{ mb: 1 }}
                />
              </>
            )}

            {/* Barcode properties */}
            {selectedElement.data !== undefined && (
              <>
                <TextField
                  label="Barcode Data"
                  value={selectedElement.data}
                  onChange={(e) =>
                    updateElement(selectedId, { data: e.target.value })
                  }
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                  sx={{ mb: 1, '& textarea': { fontFamily: 'monospace', fontSize: '0.8rem' } }}
                  helperText="Use {{variable}} syntax for dynamic content"
                />

                {/* Variable Insertion for Barcode */}
                <Accordion sx={{ mb: 2 }}>
                  <AccordionSummary expandIcon={<ExpandMore />} sx={{ minHeight: 40 }}>
                    <DataObject sx={{ mr: 1, fontSize: 18 }} />
                    <Typography variant="body2">Insert Variables</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                      GS1-128 Patterns (use parentheses around AIs)
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
                      <Chip
                        label="GTIN+Lot"
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          updateElement(selectedId, { data: '(01){{product.gtin}}(10){{lot_number}}' });
                        }}
                        sx={{ fontSize: '0.7rem' }}
                      />
                      <Chip
                        label="GTIN+Date+Lot"
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          updateElement(selectedId, { data: '(01){{product.gtin}}(13){{pack_date}}(10){{lot_number}}' });
                        }}
                        sx={{ fontSize: '0.7rem' }}
                      />
                      <Chip
                        label="GTIN Only"
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          updateElement(selectedId, { data: '(01){{product.gtin}}' });
                        }}
                        sx={{ fontSize: '0.7rem' }}
                      />
                    </Box>

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                      Product Fields
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
                      {PRODUCT_COLUMNS.slice(0, 4).map((col) => (
                        <Chip
                          key={col.key}
                          label={col.label}
                          size="small"
                          variant="outlined"
                          onClick={() => insertBarcodeVariable(col.key)}
                          sx={{ fontSize: '0.7rem' }}
                        />
                      ))}
                    </Box>

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                      Variables
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      <Chip
                        label="Lot Number"
                        size="small"
                        variant="outlined"
                        color="primary"
                        onClick={() => insertBarcodeVariable('lot_number')}
                        sx={{ fontSize: '0.7rem' }}
                      />
                      {customVariables.map((v) => (
                        <Chip
                          key={v.key}
                          label={v.label}
                          size="small"
                          variant="outlined"
                          color="secondary"
                          onClick={() => insertBarcodeVariable(`custom.${v.key}`)}
                          sx={{ fontSize: '0.7rem' }}
                        />
                      ))}
                    </Box>
                  </AccordionDetails>
                </Accordion>

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={selectedElement.showText}
                      onChange={(e) =>
                        updateElement(selectedId, { showText: e.target.checked })
                      }
                      size="small"
                    />
                  }
                  label="Show human readable"
                  sx={{ mb: 2 }}
                />

                {/* Module width for GS1-128 barcodes */}
                {selectedElement.type === 'barcode-gs1-128' && (
                  <TextField
                    label="Module Width"
                    type="number"
                    size="small"
                    value={selectedElement.moduleWidth || 1}
                    onChange={(e) =>
                      updateElement(selectedId, {
                        moduleWidth: Math.max(1, Math.min(10, parseInt(e.target.value) || 1)),
                      })
                    }
                    fullWidth
                    sx={{ mb: 2 }}
                    inputProps={{ min: 1, max: 10 }}
                    helperText="Bar thickness (1-10). Lower = narrower barcode"
                  />
                )}
              </>
            )}

            {/* DataBar subtype */}
            {selectedElement.type === 'barcode-gs1-databar' && (
              <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel>DataBar Type</InputLabel>
                <Select
                  value={selectedElement.subtype || 'omnidirectional'}
                  label="DataBar Type"
                  onChange={(e) =>
                    updateElement(selectedId, { subtype: e.target.value })
                  }
                >
                  <MenuItem value="omnidirectional">Omnidirectional</MenuItem>
                  <MenuItem value="truncated">Truncated</MenuItem>
                  <MenuItem value="stacked">Stacked</MenuItem>
                  <MenuItem value="expanded">Expanded</MenuItem>
                  <MenuItem value="limited">Limited</MenuItem>
                </Select>
              </FormControl>
            )}

            {/* Border width */}
            {selectedElement.borderWidth !== undefined && (
              <TextField
                label="Border Width"
                type="number"
                size="small"
                value={selectedElement.borderWidth}
                onChange={(e) =>
                  updateElement(selectedId, {
                    borderWidth: parseInt(e.target.value) || 1,
                  })
                }
                fullWidth
                sx={{ mb: 2 }}
              />
            )}

            {/* Image properties */}
            {selectedElement.type === 'image' && (
              <>
                <Button
                  variant="outlined"
                  component="label"
                  fullWidth
                  size="small"
                  sx={{ mb: 2 }}
                >
                  Replace Image
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (evt) => {
                        updateElement(selectedId, { imageData: evt.target.result });
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </Button>
                {selectedElement.imageData && (
                  <Box sx={{ textAlign: 'center', mb: 2 }}>
                    <img
                      src={selectedElement.imageData}
                      alt="Preview"
                      style={{
                        maxWidth: '100%',
                        maxHeight: 100,
                        border: '1px solid #ddd',
                        borderRadius: 4,
                      }}
                    />
                  </Box>
                )}
                <Typography variant="caption" color="text.secondary">
                  Images print as black & white
                </Typography>
              </>
            )}
          </Box>
        </Box>
      ) : (
        <Box
          sx={{
            p: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'text.secondary',
            textAlign: 'center',
          }}
        >
          <OpenWith sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
          <Typography variant="body2">
            Select an element to edit its properties
          </Typography>
        </Box>
      )}

      <Divider />

      {/* Custom Variables Summary */}
      {customVariables.length > 0 && (
        <>
          <Box sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center' }}>
              <Input sx={{ mr: 1, fontSize: 18 }} />
              Custom Variables ({customVariables.length})
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {customVariables.map((v) => (
                <Chip
                  key={v.key}
                  label={`${v.label}${v.defaultValue ? `: ${v.defaultValue}` : ''}`}
                  size="small"
                  color="secondary"
                  variant="outlined"
                  onDelete={() => onRemoveCustomVariable(v.key)}
                  sx={{ fontSize: '0.7rem' }}
                />
              ))}
            </Box>
          </Box>
          <Divider />
        </>
      )}

      {/* Layers */}
      <Box sx={{ flex: 1, overflow: 'auto', minHeight: 100 }}>
        <Typography variant="subtitle2" sx={{ px: 2, pt: 2, pb: 1 }}>
          Layers
        </Typography>
        <List dense disablePadding>
          {elements.map((el) => (
            <ListItemButton
              key={el.id}
              selected={el.id === selectedId}
              onClick={() => setSelectedId(el.id)}
              sx={{ py: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 32 }}>
                {el.type.includes('barcode') ? (
                  <QrCode fontSize="small" />
                ) : el.type === 'image' ? (
                  <Image fontSize="small" />
                ) : (
                  <TextFields fontSize="small" />
                )}
              </ListItemIcon>
              <ListItemText
                primary={el.text || el.data || el.type}
                slotProps={{
                  primary: {
                    variant: 'body2',
                    noWrap: true,
                    sx: { fontSize: '0.8rem' },
                  },
                }}
              />
              {el.locked && <Lock fontSize="small" sx={{ opacity: 0.5 }} />}
              {!el.visible && (
                <VisibilityOff fontSize="small" sx={{ opacity: 0.5, ml: 0.5 }} />
              )}
            </ListItemButton>
          ))}
        </List>
      </Box>

      <Divider />

      {/* ZPL Preview */}
      <Box sx={{ p: 2, maxHeight: 150, overflow: 'auto' }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          ZPL Preview
        </Typography>
        <Box
          component="pre"
          sx={{
            p: 1,
            bgcolor: 'background.default',
            borderRadius: 1,
            fontSize: '0.65rem',
            fontFamily: 'monospace',
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
            m: 0,
            maxHeight: 80,
          }}
        >
          {zpl}
        </Box>
      </Box>

      {/* Add Custom Variable Dialog */}
      <Dialog open={newVarDialogOpen} onClose={() => setNewVarDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add Custom Variable</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="Variable Name"
              value={newVarName}
              onChange={(e) => setNewVarName(e.target.value)}
              placeholder="e.g., batch_code"
              fullWidth
              autoFocus
              helperText="Used as {{custom.variable_name}} in templates"
            />
            <TextField
              label="Display Label"
              value={newVarLabel}
              onChange={(e) => setNewVarLabel(e.target.value)}
              placeholder="e.g., Batch Code"
              fullWidth
              helperText="Shown to user when printing"
            />
            <TextField
              label="Default Value (optional)"
              value={newVarDefault}
              onChange={(e) => setNewVarDefault(e.target.value)}
              placeholder="e.g., BATCH001"
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNewVarDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleAddVariable} variant="contained" disabled={!newVarName.trim()}>
            Add Variable
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}

export default PropertiesPanel;
