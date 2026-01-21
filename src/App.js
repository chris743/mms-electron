import React from 'react';
import { Routes, Route } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import LabelDesigner from './components/LabelDesigner';
import PrinterManagement from './components/PrinterManagement';
import ScannerManagement from './components/ScannerManagement';
import PrintWorkflow from './components/PrintWorkflow';
import StationConfig from './components/StationConfig';
import Settings from './components/Settings';

function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<StationConfig />} />
        <Route path="/designer" element={<LabelDesigner />} />
        <Route path="/printers" element={<PrinterManagement />} />
        <Route path="/scanners" element={<ScannerManagement />} />
        <Route path="/print" element={<PrintWorkflow />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </AppLayout>
  );
}

export default App;
