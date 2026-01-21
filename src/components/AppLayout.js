import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Typography,
} from '@mui/material';
import {
  Scanner as ScannerIcon,
  Print as PrintIcon,
  DesignServices as DesignIcon,
  LocalPrintshop as PrinterIcon,
  Settings as SettingsIcon,
  Sensors as SensorsIcon,
} from '@mui/icons-material';

const DRAWER_WIDTH = 220;

const navItems = [
  { path: '/', label: 'Stations', icon: <ScannerIcon /> },
  { path: '/print', label: 'Print Workflow', icon: <PrintIcon /> },
  { path: '/designer', label: 'Label Designer', icon: <DesignIcon /> },
  { path: '/printers', label: 'Printers', icon: <PrinterIcon /> },
  { path: '/scanners', label: 'Scanners', icon: <SensorsIcon /> },
];

const bottomNavItems = [
  { path: '/settings', label: 'Settings', icon: <SettingsIcon /> },
];

function AppLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const renderNavItem = (item) => {
    const isActive = location.pathname === item.path;

    return (
      <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
        <ListItemButton
          onClick={() => navigate(item.path)}
          sx={{
            mx: 1,
            borderRadius: 1,
            backgroundColor: isActive ? 'action.selected' : 'transparent',
            '&:hover': {
              backgroundColor: isActive ? 'action.selected' : 'action.hover',
            },
          }}
        >
          <ListItemIcon
            sx={{
              minWidth: 40,
              color: isActive ? 'primary.main' : 'text.secondary',
            }}
          >
            {item.icon}
          </ListItemIcon>
          <ListItemText
            primary={item.label}
            primaryTypographyProps={{
              fontSize: '0.875rem',
              fontWeight: isActive ? 600 : 400,
              color: isActive ? 'text.primary' : 'text.secondary',
            }}
          />
        </ListItemButton>
      </ListItem>
    );
  };

  return (
    <Box sx={{ display: 'flex', height: '100%' }}>
      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            position: 'relative',
            height: '100%',
            borderRight: 1,
            borderColor: 'divider',
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: 'primary.main',
              fontSize: '1rem',
            }}
          >
            PTI Label Manager
          </Typography>
        </Box>

        <Divider sx={{ mx: 1 }} />

        <List sx={{ flex: 1, pt: 1 }}>
          {navItems.map(renderNavItem)}
        </List>

        <Divider sx={{ mx: 1 }} />

        <List sx={{ pb: 1 }}>
          {bottomNavItems.map(renderNavItem)}
        </List>
      </Drawer>

      <Box
        component="main"
        sx={{
          flex: 1,
          overflow: 'hidden',
          backgroundColor: 'background.default',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export default AppLayout;
