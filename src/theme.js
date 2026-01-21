import { createTheme } from '@mui/material/styles';

const common = {
  typography: {
    fontFamily: 'Roboto, sans-serif',
    h1: {
      fontSize: '1.5rem',
      fontWeight: 600,
    },
    h2: {
      fontSize: '1.25rem',
      fontWeight: 600,
    },
    h3: {
      fontSize: '1rem',
      fontWeight: 600,
    },
    body1: {
      fontSize: '0.875rem',
    },
    body2: {
      fontSize: '0.75rem',
    },
  },
  shape: {
    borderRadius: 8,
  },
  palette: {
    primary: {
      main: '#1E4B32', // deep green
    },
    secondary: {
      main: '#DA762D', // orange
    },
    error: {
      main: '#ef4444',
    },
    warning: {
      main: '#f59e0b',
    },
    success: {
      main: '#22c55e',
    },
  },
};

export const lightTheme = createTheme({
  ...common,
  palette: {
    ...common.palette,
    mode: 'light',
    background: {
      default: '#FDFBF8',
      paper: '#ffffff',
    },
    text: {
      primary: '#1E1E1E',
      secondary: '#4F4F4F',
    },
    divider: '#E0E0E0',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 500,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
        variant: 'outlined',
      },
    },
    MuiSelect: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundImage: 'none',
        },
      },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          '&:before': {
            display: 'none',
          },
        },
      },
    },
  },
});

export const darkTheme = createTheme({
  ...common,
  palette: {
    ...common.palette,
    mode: 'dark',
    background: {
      default: '#1A1A1A',
      paper: '#232323',
    },
    primary: {
      main: '#DA762D', // Vibrant orange for primary in dark mode
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#7C7C7C',
    },
    text: {
      primary: '#F1F1F1',
      secondary: '#B0B0B0',
    },
    divider: '#3A3A3A',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 500,
        },
        containedPrimary: {
          backgroundColor: '#DA762D',
          '&:hover': {
            backgroundColor: '#b65f22',
          },
        },
        outlinedPrimary: {
          borderColor: '#DA762D',
          color: '#DA762D',
          '&:hover': {
            borderColor: '#b65f22',
            color: '#b65f22',
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
        variant: 'outlined',
      },
    },
    MuiSelect: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundImage: 'none',
        },
      },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          '&:before': {
            display: 'none',
          },
        },
      },
    },
  },
});

// Default export for backward compatibility
export default darkTheme;
