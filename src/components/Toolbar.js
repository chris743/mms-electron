import React from 'react';
import {
  Box,
  IconButton,
  TextField,
  Button,
  Divider,
  Typography,
  Tooltip,
} from '@mui/material';
import {
  ZoomIn,
  ZoomOut,
  GridOn,
  GridOff,
  ContentCopy,
} from '@mui/icons-material';

function Toolbar({
  zoom,
  setZoom,
  showGrid,
  setShowGrid,
  labelWidth,
  setLabelWidth,
  labelHeight,
  setLabelHeight,
  dpi,
  onCopyZPL,
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        p: 1,
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      {/* Zoom Controls */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Tooltip title="Zoom Out">
          <IconButton
            size="small"
            onClick={() => setZoom(Math.max(0.25, zoom - 0.25))}
          >
            <ZoomOut fontSize="small" />
          </IconButton>
        </Tooltip>
        <Typography variant="body2" sx={{ minWidth: 45, textAlign: 'center' }}>
          {Math.round(zoom * 100)}%
        </Typography>
        <Tooltip title="Zoom In">
          <IconButton
            size="small"
            onClick={() => setZoom(Math.min(2, zoom + 0.25))}
          >
            <ZoomIn fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Divider orientation="vertical" flexItem />

      {/* Grid Toggle */}
      <Tooltip title="Toggle Grid">
        <IconButton
          size="small"
          onClick={() => setShowGrid(!showGrid)}
          color={showGrid ? 'primary' : 'default'}
        >
          {showGrid ? <GridOn fontSize="small" /> : <GridOff fontSize="small" />}
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem />

      {/* Label Size */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="body2" color="text.secondary">
          Label:
        </Typography>
        <TextField
          type="number"
          value={Math.round((labelWidth / dpi) * 1000) / 1000}
          onChange={(e) =>
            setLabelWidth(Math.round(parseFloat(e.target.value || 0) * dpi))
          }
          slotProps={{ htmlInput: { step: 0.1, min: 0.5, max: 10 } }}
          sx={{ width: 70 }}
        />
        <Typography variant="body2" color="text.secondary">
          ×
        </Typography>
        <TextField
          type="number"
          value={Math.round((labelHeight / dpi) * 1000) / 1000}
          onChange={(e) =>
            setLabelHeight(Math.round(parseFloat(e.target.value || 0) * dpi))
          }
          slotProps={{ htmlInput: { step: 0.1, min: 0.5, max: 10 } }}
          sx={{ width: 70 }}
        />
        <Typography variant="body2" color="text.secondary">
          in
        </Typography>
      </Box>

      <Box sx={{ flexGrow: 1 }} />

      {/* Copy ZPL */}
      <Button
        variant="outlined"
        size="small"
        startIcon={<ContentCopy />}
        onClick={onCopyZPL}
      >
        Copy ZPL
      </Button>
    </Box>
  );
}

export default Toolbar;
