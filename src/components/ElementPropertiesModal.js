import React, { useState, useRef, useEffect } from 'react';
import {
  Paper,
  Typography,
  IconButton,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Switch,
  Box,
  Divider,
  Button,
} from '@mui/material';
import { Close, Delete, ContentCopy, DragIndicator } from '@mui/icons-material';
import VariableEditor from './VariableEditor';

function ElementPropertiesModal({
  element,
  onUpdate,
  onDelete,
  onDuplicate,
  onClose,
  initialPosition,
}) {
  const [position, setPosition] = useState(initialPosition || { x: 100, y: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const modalRef = useRef(null);

  // Handle dragging
  const handleMouseDown = (e) => {
    if (e.target.closest('.drag-handle')) {
      setIsDragging(true);
      setDragOffset({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y,
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragOffset]);

  if (!element) return null;

  const renderTextProperties = () => (
    <>
      <TextField
        label="Text Content"
        value={element.text || ''}
        onChange={(e) => onUpdate(element.id, { text: e.target.value })}
        fullWidth
        multiline
        rows={2}
        sx={{ mb: 2 }}
        helperText="Use {{product.field}}, {{date.FORMAT}}, {{custom.key}}, etc."
      />

      {/* Variable Editor for text content */}
      {element.text && element.text.includes('{{') && (
        <Box sx={{ mb: 2 }}>
          <VariableEditor
            text={element.text}
            onTextChange={(newText) => onUpdate(element.id, { text: newText })}
          />
        </Box>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <TextField
          label="Font Size"
          type="number"
          value={element.fontSize || 24}
          onChange={(e) => onUpdate(element.id, { fontSize: parseInt(e.target.value) || 24 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 8, max: 200 }}
        />
        <FormControl sx={{ flex: 1 }}>
          <InputLabel>Font Family</InputLabel>
          <Select
            value={element.fontFamily || 'Arial'}
            label="Font Family"
            onChange={(e) => onUpdate(element.id, { fontFamily: e.target.value })}
          >
            <MenuItem value="Arial">Arial</MenuItem>
            <MenuItem value="Helvetica">Helvetica</MenuItem>
            <MenuItem value="Times New Roman">Times New Roman</MenuItem>
            <MenuItem value="Courier New">Courier New</MenuItem>
            <MenuItem value="monospace">Monospace</MenuItem>
          </Select>
        </FormControl>
      </Box>
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <FormControlLabel
          control={
            <Checkbox
              checked={element.bold || false}
              onChange={(e) => onUpdate(element.id, { bold: e.target.checked })}
            />
          }
          label="Bold"
        />
        <FormControl sx={{ flex: 1 }}>
          <InputLabel>Align</InputLabel>
          <Select
            value={element.align || 'left'}
            label="Align"
            onChange={(e) => onUpdate(element.id, { align: e.target.value })}
          >
            <MenuItem value="left">Left</MenuItem>
            <MenuItem value="center">Center</MenuItem>
            <MenuItem value="right">Right</MenuItem>
          </Select>
        </FormControl>
      </Box>
    </>
  );

  const renderBarcodeProperties = () => (
    <>
      <TextField
        label="Barcode Data"
        value={element.data || ''}
        onChange={(e) => onUpdate(element.id, { data: e.target.value })}
        fullWidth
        sx={{ mb: 2 }}
        helperText={element.type === 'barcode-gs1-128' ? 'Use format: (01){{product.gtin}}(10){{lot_number}}' : 'Use {{product.gtin}} for dynamic data'}
      />

      {/* Variable Editor for barcode data */}
      {element.data && element.data.includes('{{') && (
        <Box sx={{ mb: 2 }}>
          <VariableEditor
            text={element.data}
            onTextChange={(newData) => onUpdate(element.id, { data: newData })}
          />
        </Box>
      )}
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <TextField
          label="Height"
          type="number"
          value={element.height || 80}
          onChange={(e) => onUpdate(element.id, { height: parseInt(e.target.value) || 80 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 20, max: 300 }}
        />
        {element.type === 'barcode-gs1-128' && (
          <TextField
            label="Module Width"
            type="number"
            value={element.moduleWidth || 1}
            onChange={(e) =>
              onUpdate(element.id, {
                moduleWidth: Math.max(1, Math.min(10, parseInt(e.target.value) || 1)),
              })
            }
            sx={{ flex: 1 }}
            inputProps={{ min: 1, max: 10 }}
            helperText="1-10 (narrower to wider)"
          />
        )}
      </Box>
      <FormControlLabel
        control={
          <Switch
            checked={element.showText || false}
            onChange={(e) => onUpdate(element.id, { showText: e.target.checked })}
          />
        }
        label="Show Human Readable Text"
        sx={{ mb: 2 }}
      />
      {element.type === 'barcode-gs1-databar' && (
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>DataBar Type</InputLabel>
          <Select
            value={element.subtype || 'omnidirectional'}
            label="DataBar Type"
            onChange={(e) => onUpdate(element.id, { subtype: e.target.value })}
          >
            <MenuItem value="omnidirectional">Omnidirectional</MenuItem>
            <MenuItem value="truncated">Truncated</MenuItem>
            <MenuItem value="stacked">Stacked</MenuItem>
            <MenuItem value="stacked-omnidirectional">Stacked Omnidirectional</MenuItem>
            <MenuItem value="limited">Limited</MenuItem>
            <MenuItem value="expanded">Expanded</MenuItem>
            <MenuItem value="expanded-stacked">Expanded Stacked</MenuItem>
          </Select>
        </FormControl>
      )}
    </>
  );

  const renderBoxProperties = () => (
    <>
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <TextField
          label="Width"
          type="number"
          value={element.width || 100}
          onChange={(e) => onUpdate(element.id, { width: parseInt(e.target.value) || 100 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 10, max: 800 }}
        />
        <TextField
          label="Height"
          type="number"
          value={element.height || 50}
          onChange={(e) => onUpdate(element.id, { height: parseInt(e.target.value) || 50 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 10, max: 400 }}
        />
      </Box>
      {element.type === 'box' && (
        <TextField
          label="Border Width"
          type="number"
          value={element.borderWidth || 2}
          onChange={(e) => onUpdate(element.id, { borderWidth: parseInt(e.target.value) || 2 })}
          fullWidth
          sx={{ mb: 2 }}
          inputProps={{ min: 1, max: 20 }}
        />
      )}
    </>
  );

  const renderVoicePickProperties = () => (
    <>
      <TextField
        label="Voice Pick Code"
        value={element.text || ''}
        onChange={(e) => onUpdate(element.id, { text: e.target.value })}
        fullWidth
        sx={{ mb: 2 }}
        helperText="Use {{voice_pick}} for auto-generated code"
      />

      {/* Variable Editor for voice pick text */}
      {element.text && element.text.includes('{{') && (
        <Box sx={{ mb: 2 }}>
          <VariableEditor
            text={element.text}
            onTextChange={(newText) => onUpdate(element.id, { text: newText })}
          />
        </Box>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <TextField
          label="Font Size"
          type="number"
          value={element.fontSize || 36}
          onChange={(e) => onUpdate(element.id, { fontSize: parseInt(e.target.value) || 36 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 12, max: 100 }}
        />
        <TextField
          label="Box Width"
          type="number"
          value={element.width || 100}
          onChange={(e) => onUpdate(element.id, { width: parseInt(e.target.value) || 100 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 40, max: 300 }}
        />
        <TextField
          label="Box Height"
          type="number"
          value={element.height || 50}
          onChange={(e) => onUpdate(element.id, { height: parseInt(e.target.value) || 50 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 30, max: 200 }}
        />
      </Box>
    </>
  );

  const renderDateBoxProperties = () => (
    <>
      <TextField
        label="Date Text"
        value={element.text || ''}
        onChange={(e) => onUpdate(element.id, { text: e.target.value })}
        fullWidth
        sx={{ mb: 2 }}
        helperText="Use {{date.MMDDYY}} or {{date.julian(+90)}} for dates"
      />

      {/* Variable Editor for date text */}
      {element.text && element.text.includes('{{') && (
        <Box sx={{ mb: 2 }}>
          <VariableEditor
            text={element.text}
            onTextChange={(newText) => onUpdate(element.id, { text: newText })}
          />
        </Box>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <TextField
          label="Font Size"
          type="number"
          value={element.fontSize || 18}
          onChange={(e) => onUpdate(element.id, { fontSize: parseInt(e.target.value) || 18 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 10, max: 60 }}
        />
        <TextField
          label="Box Width"
          type="number"
          value={element.width || 80}
          onChange={(e) => onUpdate(element.id, { width: parseInt(e.target.value) || 80 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 30, max: 200 }}
        />
        <TextField
          label="Box Height"
          type="number"
          value={element.height || 40}
          onChange={(e) => onUpdate(element.id, { height: parseInt(e.target.value) || 40 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 20, max: 150 }}
        />
      </Box>
    </>
  );

  const handleImageReplace = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new window.Image();
      img.onload = () => {
        // Keep aspect ratio when replacing, use current width as reference
        const currentWidth = element.width || 100;
        const aspectRatio = img.height / img.width;
        const newHeight = Math.round(currentWidth * aspectRatio);

        onUpdate(element.id, {
          imageData: evt.target.result,
          height: newHeight,
        });
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  };

  const renderImageProperties = () => (
    <>
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <TextField
          label="Width"
          type="number"
          value={element.width || 100}
          onChange={(e) => onUpdate(element.id, { width: parseInt(e.target.value) || 100 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 10, max: 800 }}
        />
        <TextField
          label="Height"
          type="number"
          value={element.height || 100}
          onChange={(e) => onUpdate(element.id, { height: parseInt(e.target.value) || 100 })}
          sx={{ flex: 1 }}
          inputProps={{ min: 10, max: 400 }}
        />
      </Box>
      <Button
        variant="outlined"
        component="label"
        fullWidth
        sx={{ mb: 2 }}
      >
        Replace Image
        <input
          type="file"
          hidden
          accept="image/*"
          onChange={handleImageReplace}
        />
      </Button>
      {element.imageData && (
        <Box sx={{ textAlign: 'center', mb: 2 }}>
          <Typography variant="caption" color="text.secondary" gutterBottom display="block">
            Preview
          </Typography>
          <img
            src={element.imageData}
            alt="Preview"
            style={{
              maxWidth: '100%',
              maxHeight: 150,
              border: '1px solid #ddd',
              borderRadius: 4,
            }}
          />
        </Box>
      )}
      <Typography variant="caption" color="text.secondary">
        Images are converted to black & white when printed on Zebra printers.
      </Typography>
    </>
  );

  const getElementTypeLabel = () => {
    const labels = {
      text: 'Text Element',
      'barcode-gs1-128': 'GS1-128 Barcode',
      'barcode-gs1-databar': 'GS1 DataBar',
      'barcode-upc': 'UPC-A Barcode',
      'barcode-ean': 'EAN-13 Barcode',
      voicepick: 'Voice Pick Box',
      datebox: 'Date Box',
      box: 'Box',
      line: 'Line',
      image: 'Image',
    };
    return labels[element.type] || element.type;
  };

  return (
    <Paper
      ref={modalRef}
      elevation={8}
      onMouseDown={handleMouseDown}
      sx={{
        position: 'fixed',
        left: position.x,
        top: position.y,
        width: 400,
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1300,
        borderRadius: 2,
      }}
    >
      {/* Header - Draggable (sticky) */}
      <Box
        className="drag-handle"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: 1.5,
          bgcolor: 'primary.main',
          color: 'white',
          cursor: 'move',
          borderRadius: '8px 8px 0 0',
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <DragIndicator fontSize="small" />
          <Typography variant="subtitle1" fontWeight="bold">
            {getElementTypeLabel()}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose} sx={{ color: 'white' }}>
          <Close fontSize="small" />
        </IconButton>
      </Box>

      {/* Content - Scrollable */}
      <Box sx={{ p: 2, overflow: 'auto', flex: 1 }}>
        {/* Position */}
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          Position
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <TextField
            label="X"
            type="number"
            value={Math.round(element.x || 0)}
            onChange={(e) => onUpdate(element.id, { x: parseInt(e.target.value) || 0 })}
            size="small"
            sx={{ flex: 1 }}
          />
          <TextField
            label="Y"
            type="number"
            value={Math.round(element.y || 0)}
            onChange={(e) => onUpdate(element.id, { y: parseInt(e.target.value) || 0 })}
            size="small"
            sx={{ flex: 1 }}
          />
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* Type-specific properties */}
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          Properties
        </Typography>

        {element.type === 'text' && renderTextProperties()}
        {(element.type === 'barcode-gs1-128' ||
          element.type === 'barcode-gs1-databar' ||
          element.type === 'barcode-upc' ||
          element.type === 'barcode-ean') &&
          renderBarcodeProperties()}
        {(element.type === 'box' || element.type === 'line') && renderBoxProperties()}
        {element.type === 'voicepick' && renderVoicePickProperties()}
        {element.type === 'datebox' && renderDateBoxProperties()}
        {element.type === 'image' && renderImageProperties()}

        <Divider sx={{ my: 2 }} />

        {/* Visibility and Lock */}
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <FormControlLabel
            control={
              <Switch
                checked={element.visible !== false}
                onChange={(e) => onUpdate(element.id, { visible: e.target.checked })}
              />
            }
            label="Visible"
          />
          <FormControlLabel
            control={
              <Switch
                checked={element.locked || false}
                onChange={(e) => onUpdate(element.id, { locked: e.target.checked })}
              />
            }
            label="Locked"
          />
        </Box>

        {/* Actions */}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<ContentCopy />}
            onClick={() => onDuplicate(element.id)}
            size="small"
          >
            Duplicate
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<Delete />}
            onClick={() => {
              onDelete(element.id);
              onClose();
            }}
            size="small"
          >
            Delete
          </Button>
        </Box>
      </Box>
    </Paper>
  );
}

export default ElementPropertiesModal;
