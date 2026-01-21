import React, { useState, useEffect } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { Minimize, Crop32, Close } from '@mui/icons-material';

function TitleBar({ title = 'PTI Label Manager' }) {
  const [isMaximized, setIsMaximized] = useState(false);
  const isElectron = window.electronAPI !== undefined;

  useEffect(() => {
    if (isElectron) {
      // Check initial maximized state
      window.electronAPI.windowIsMaximized().then(setIsMaximized);
    }
  }, [isElectron]);

  const handleMinimize = () => {
    if (isElectron) {
      window.electronAPI.windowMinimize();
    }
  };

  const handleMaximize = () => {
    if (isElectron) {
      window.electronAPI.windowMaximize();
      setIsMaximized(!isMaximized);
    }
  };

  const handleClose = () => {
    if (isElectron) {
      window.electronAPI.windowClose();
    }
  };

  // Only show title bar in Electron
  if (!isElectron) {
    return null;
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 32,
        backgroundColor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
        WebkitAppRegion: 'drag', // Make the title bar draggable
        userSelect: 'none',
        position: 'relative',
        zIndex: 9999,
      }}
    >
      {/* App title */}
      <Box sx={{ display: 'flex', alignItems: 'center', pl: 1.5, gap: 1 }}>
        <Typography
          variant="caption"
          sx={{
            fontWeight: 500,
            color: 'text.secondary',
            fontSize: '0.75rem',
          }}
        >
          {title}
        </Typography>
      </Box>

      {/* Window controls */}
      <Box
        sx={{
          display: 'flex',
          WebkitAppRegion: 'no-drag', // Make buttons clickable
        }}
      >
        <IconButton
          size="small"
          onClick={handleMinimize}
          sx={{
            borderRadius: 0,
            width: 46,
            height: 32,
            '&:hover': {
              backgroundColor: 'action.hover',
            },
          }}
        >
          <Minimize sx={{ fontSize: 16 }} />
        </IconButton>
        <IconButton
          size="small"
          onClick={handleMaximize}
          sx={{
            borderRadius: 0,
            width: 46,
            height: 32,
            '&:hover': {
              backgroundColor: 'action.hover',
            },
          }}
        >
          <Crop32 sx={{ fontSize: 16 }} />
        </IconButton>
        <IconButton
          size="small"
          onClick={handleClose}
          sx={{
            borderRadius: 0,
            width: 46,
            height: 32,
            '&:hover': {
              backgroundColor: 'error.main',
              color: 'white',
            },
          }}
        >
          <Close sx={{ fontSize: 16 }} />
        </IconButton>
      </Box>
    </Box>
  );
}

export default TitleBar;
