import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Box } from '@mui/material';
import { ThemeProvider } from './contexts/ThemeContext';
import App from './App';
import TitleBar from './components/TitleBar';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ThemeProvider>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
        <TitleBar />
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </Box>
      </Box>
    </ThemeProvider>
  </React.StrictMode>
);
