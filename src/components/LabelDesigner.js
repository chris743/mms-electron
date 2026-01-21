import React, { useState, useCallback, useEffect } from 'react';
import {
  Box,
  AppBar,
  Toolbar as MuiToolbar,
  Typography,
  Button,
  Select,
  MenuItem,
  FormControl,
  Chip,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Tooltip,
  Divider,
} from '@mui/material';
import { Print, QrCode, Save, FolderOpen, Add, SaveAs, Clear } from '@mui/icons-material';

import { generateVoicePickCode, formatGTIN14 } from '../utils/pti';
import { generateZPL } from '../utils/zpl';
import { usePrinterAPI } from '../hooks/usePrinterAPI';
import { useTemplates } from '../hooks/useTemplates';
import { useVariables } from '../hooks/useVariables';

import Sidebar from './Sidebar';
import PropertiesPanel from './PropertiesPanel';
import Canvas from './Canvas';
import Toolbar from './Toolbar';
import ElementPropertiesModal from './ElementPropertiesModal';
import ProductSelector from './ProductSelector';
import ThemeToggle from './ThemeToggle';
import TemplateBrowser from './TemplateBrowser';

function LabelDesigner() {
  // Label dimensions (in dots at 203 DPI - standard 4x2 PTI label)
  const [labelWidth, setLabelWidth] = useState(812);
  const [labelHeight, setLabelHeight] = useState(406);
  const [dpi] = useState(203);
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [gridSize] = useState(20);

  // Elements on the label
  const [elements, setElements] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  // Properties modal state
  const [propertiesModalOpen, setPropertiesModalOpen] = useState(false);
  const [modalPosition, setModalPosition] = useState({ x: 100, y: 100 });

  // Printer API
  const { printers, printLabel } = usePrinterAPI();
  const [selectedPrinter, setSelectedPrinter] = useState('');

  // Templates
  const { templates, folders, createTemplate, updateTemplate, deleteTemplate, moveToFolder, loading: templatesLoading } = useTemplates();
  const [templateBrowserOpen, setTemplateBrowserOpen] = useState(false);
  const { saveVariables, fetchVariables } = useVariables();
  const [currentTemplate, setCurrentTemplate] = useState(null); // Track loaded template for updates
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveMode, setSaveMode] = useState('new'); // 'new' or 'update'
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [templateFolder, setTemplateFolder] = useState('');

  // Custom variables for templates
  const [customVariables, setCustomVariables] = useState([]);

  // Selected product for preview
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Snackbar for notifications
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
  });

  // PTI Data
  const [ptiData, setPtiData] = useState({
    companyPrefix: '',
    itemReference: '',
    indicator: '',
    lotNumber: '',
    packDate: '',
    commodity: '',
    packStyle: '',
    countryOfOrigin: '',
    companyName: '',
    companyAddress: '',
  });

  // Calculate derived values
  const gtin = formatGTIN14(
    ptiData.companyPrefix,
    ptiData.itemReference,
    ptiData.indicator
  );
  const voicePickCode = generateVoicePickCode(
    gtin,
    ptiData.lotNumber,
    ptiData.packDate
  );
  const gs1BarcodeData = `(01){{product.gtin}}(10){{lot_number}}`;

  const selectedElement = elements.find((el) => el.id === selectedId);

  // Add new element
  const addElement = useCallback(
    (type) => {
      const id = `el_${Date.now()}`;
      let newElement = {
        id,
        type,
        x: 50,
        y: 50,
        locked: false,
        visible: true,
      };

      switch (type) {
        case 'text':
          newElement = {
            ...newElement,
            text: 'Sample Text',
            fontSize: 24,
            fontFamily: 'Arial',
            bold: false,
            align: 'left',
            width: 200,
          };
          break;
        case 'barcode-gs1-128':
          newElement = {
            ...newElement,
            data: gs1BarcodeData,
            width: 400,
            height: 80,
            showText: true,
            moduleWidth: 1,
          };
          break;
        case 'barcode-gs1-databar':
          newElement = {
            ...newElement,
            data: gtin,
            width: 200,
            height: 60,
            showText: true,
            subtype: 'omnidirectional',
          };
          break;
        case 'barcode-upc':
          newElement = {
            ...newElement,
            data: gtin.slice(1, 13),
            width: 200,
            height: 70,
            showText: true,
          };
          break;
        case 'barcode-ean':
          newElement = {
            ...newElement,
            data: gtin.slice(1, 14),
            width: 200,
            height: 70,
            showText: true,
          };
          break;
        case 'voicepick':
          newElement = {
            ...newElement,
            text: voicePickCode,
            fontSize: 36,
            fontFamily: 'Arial',
            bold: true,
            width: 100,
            height: 50,
          };
          break;
        case 'box':
          newElement = { ...newElement, width: 100, height: 50, borderWidth: 2 };
          break;
        case 'line':
          newElement = { ...newElement, width: 200, height: 2 };
          break;
        case 'datebox':
          newElement = {
            ...newElement,
            type: 'datebox',
            text: ptiData.packDate,
            fontSize: 18,
            width: 80,
            height: 40,
          };
          break;
        case 'image':
          // Handle image upload asynchronously
          const fileInput = document.createElement('input');
          fileInput.type = 'file';
          fileInput.accept = 'image/*';
          fileInput.onchange = (e) => {
            const file = e.target.files?.[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (evt) => {
              const img = new window.Image();
              img.onload = () => {
                // Scale image to fit label if too large
                let imgWidth = img.width;
                let imgHeight = img.height;
                const maxWidth = labelWidth * 0.8;
                const maxHeight = labelHeight * 0.8;

                if (imgWidth > maxWidth || imgHeight > maxHeight) {
                  const ratio = Math.min(maxWidth / imgWidth, maxHeight / imgHeight);
                  imgWidth = Math.round(imgWidth * ratio);
                  imgHeight = Math.round(imgHeight * ratio);
                }

                const imageElement = {
                  id: `el_${Date.now()}`,
                  type: 'image',
                  x: 50,
                  y: 50,
                  width: imgWidth,
                  height: imgHeight,
                  imageData: evt.target.result,
                  locked: false,
                  visible: true,
                };

                setElements((prev) => [...prev, imageElement]);
                setSelectedId(imageElement.id);
              };
              img.src = evt.target.result;
            };
            reader.readAsDataURL(file);
          };
          fileInput.click();
          return; // Don't create element synchronously
        default:
          break;
      }

      setElements((prev) => [...prev, newElement]);
      setSelectedId(id);
    },
    [gs1BarcodeData, gtin, voicePickCode, ptiData.packDate, labelWidth, labelHeight]
  );

  // Delete element
  const deleteElement = useCallback(
    (id) => {
      setElements((prev) => prev.filter((el) => el.id !== id));
      if (selectedId === id) setSelectedId(null);
    },
    [selectedId]
  );

  // Duplicate element
  const duplicateElement = useCallback(
    (id) => {
      const el = elements.find((e) => e.id === id);
      if (el) {
        const newEl = {
          ...el,
          id: `el_${Date.now()}`,
          x: el.x + 20,
          y: el.y + 20,
        };
        setElements((prev) => [...prev, newEl]);
        setSelectedId(newEl.id);
      }
    },
    [elements]
  );

  // Update element property
  const updateElement = useCallback((id, updates) => {
    setElements((prev) =>
      prev.map((el) => (el.id === id ? { ...el, ...updates } : el))
    );
  }, []);

  // Create PTI template
  const createPTITemplate = useCallback(() => {
    const newElements = [
      {
        id: `el_${Date.now()}_1`,
        type: 'text',
        x: 20,
        y: 10,
        text: ptiData.companyName,
        fontSize: 20,
        fontFamily: 'Arial',
        bold: true,
        width: 400,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_2`,
        type: 'text',
        x: 20,
        y: 35,
        text: ptiData.companyAddress,
        fontSize: 12,
        fontFamily: 'Arial',
        bold: false,
        width: 400,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_3`,
        type: 'text',
        x: 20,
        y: 60,
        text: ptiData.commodity,
        fontSize: 28,
        fontFamily: 'Arial',
        bold: true,
        width: 500,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_4`,
        type: 'text',
        x: 20,
        y: 95,
        text: ptiData.packStyle,
        fontSize: 16,
        fontFamily: 'Arial',
        bold: false,
        width: 300,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_5`,
        type: 'text',
        x: 20,
        y: 120,
        text: ptiData.countryOfOrigin,
        fontSize: 14,
        fontFamily: 'Arial',
        bold: true,
        width: 200,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_6`,
        type: 'barcode-gs1-128',
        x: 20,
        y: 160,
        data: gs1BarcodeData,
        width: 500,
        height: 80,
        showText: true,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_7`,
        type: 'text',
        x: 20,
        y: 250,
        text: `(01) ${gtin}`,
        fontSize: 12,
        fontFamily: 'monospace',
        bold: false,
        width: 200,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_8`,
        type: 'text',
        x: 250,
        y: 250,
        text: `(10) ${ptiData.lotNumber}`,
        fontSize: 12,
        fontFamily: 'monospace',
        bold: false,
        width: 150,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_9`,
        type: 'datebox',
        x: 550,
        y: 160,
        text: ptiData.packDate,
        fontSize: 20,
        width: 90,
        height: 45,
        locked: false,
        visible: true,
      },
      {
        id: `el_${Date.now()}_10`,
        type: 'voicepick',
        x: 660,
        y: 160,
        text: voicePickCode,
        fontSize: 32,
        fontFamily: 'Arial',
        bold: true,
        width: 100,
        height: 45,
        locked: false,
        visible: true,
      },
    ];

    setElements(newElements);
    setSelectedId(null);
  }, [ptiData, gs1BarcodeData, gtin, voicePickCode]);

  // Generate ZPL (async for image support)
  const getZPL = useCallback(async () => {
    return await generateZPL(elements, labelWidth, labelHeight);
  }, [elements, labelWidth, labelHeight]);

  // Print
  const handlePrint = async () => {
    if (!selectedPrinter) {
      setSnackbar({
        open: true,
        message: 'Please select a printer',
        severity: 'warning',
      });
      return;
    }

    try {
      const zpl = await getZPL();
      await printLabel(selectedPrinter, zpl);
      setSnackbar({
        open: true,
        message: 'Label sent to printer!',
        severity: 'success',
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Print failed: ${err.message}`,
        severity: 'error',
      });
    }
  };

  // Copy ZPL
  const handleCopyZPL = async () => {
    const zpl = await getZPL();
    navigator.clipboard.writeText(zpl);
    setSnackbar({
      open: true,
      message: 'ZPL copied to clipboard!',
      severity: 'success',
    });
  };

  // Cached ZPL for preview display (updated async when elements change)
  const [zplPreview, setZplPreview] = useState('');
  useEffect(() => {
    const updateZplPreview = async () => {
      const zpl = await getZPL();
      setZplPreview(zpl);
    };
    updateZplPreview();
  }, [getZPL]);

  // Add custom variable
  const handleAddCustomVariable = useCallback((variable) => {
    setCustomVariables((prev) => {
      // Don't add duplicates
      if (prev.some((v) => v.key === variable.key)) {
        return prev;
      }
      return [...prev, variable];
    });
  }, []);

  // Remove custom variable
  const handleRemoveCustomVariable = useCallback((key) => {
    setCustomVariables((prev) => prev.filter((v) => v.key !== key));
  }, []);

  // Save template (create new or update existing)
  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      setSnackbar({
        open: true,
        message: 'Please enter a template name',
        severity: 'warning',
      });
      return;
    }

    try {
      let template;

      if (saveMode === 'update' && currentTemplate?.id) {
        // Update existing template
        template = await updateTemplate(currentTemplate.id, {
          name: templateName.trim(),
          description: templateDescription.trim(),
          folder: templateFolder || null,
          elements: elements,
          label_width: labelWidth,
          label_height: labelHeight,
        });

        // Update variables
        await saveVariables(currentTemplate.id, customVariables);

        // Update currentTemplate reference
        setCurrentTemplate({ ...currentTemplate, ...template, name: templateName.trim(), description: templateDescription.trim(), folder: templateFolder });

        setSnackbar({
          open: true,
          message: 'Template updated successfully!',
          severity: 'success',
        });
      } else {
        // Create new template
        template = await createTemplate({
          name: templateName.trim(),
          description: templateDescription.trim(),
          folder: templateFolder || null,
          elements: elements,
          label_width: labelWidth,
          label_height: labelHeight,
        });

        // Save variables to the database if any exist
        if (customVariables.length > 0 && template?.id) {
          await saveVariables(template.id, customVariables);
        }

        // Set as current template
        setCurrentTemplate(template);

        setSnackbar({
          open: true,
          message: 'Template saved successfully!',
          severity: 'success',
        });
      }

      setSaveDialogOpen(false);
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Failed to save template: ${err.message}`,
        severity: 'error',
      });
    }
  };

  // Quick save (update current template without dialog)
  const handleQuickSave = async () => {
    if (!currentTemplate?.id) {
      // No template loaded, open save dialog
      setSaveMode('new');
      setSaveDialogOpen(true);
      return;
    }

    try {
      await updateTemplate(currentTemplate.id, {
        name: currentTemplate.name,
        description: currentTemplate.description || '',
        elements: elements,
        label_width: labelWidth,
        label_height: labelHeight,
      });

      // Update variables
      await saveVariables(currentTemplate.id, customVariables);

      setSnackbar({
        open: true,
        message: `Saved changes to "${currentTemplate.name}"`,
        severity: 'success',
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: `Failed to save: ${err.message}`,
        severity: 'error',
      });
    }
  };

  // Load template
  const handleLoadTemplate = async (template) => {
    if (template) {
      setElements(template.elements || []);
      setLabelWidth(template.label_width || 812);
      setLabelHeight(template.label_height || 406);
      setSelectedId(null);
      setCurrentTemplate(template); // Track loaded template for updates
      setTemplateName(template.name);
      setTemplateDescription(template.description || '');
      setTemplateFolder(template.folder || '');

      // Fetch variables from the database
      try {
        const vars = await fetchVariables(template.id);
        // Convert from database format to local format
        const localVars = vars.map((v) => ({
          key: v.key,
          label: v.label,
          defaultValue: v.default_value,
          fieldType: v.field_type,
          options: v.options,
          required: v.required,
        }));
        setCustomVariables(localVars);
      } catch (err) {
        console.error('Failed to fetch variables:', err);
        setCustomVariables([]);
      }

      setSnackbar({
        open: true,
        message: `Loaded template: ${template.name}`,
        severity: 'success',
      });
    }
  };

  // Clear current template (start fresh)
  const handleNewTemplate = () => {
    setElements([]);
    setCurrentTemplate(null);
    setTemplateName('');
    setTemplateDescription('');
    setTemplateFolder('');
    setCustomVariables([]);
    setSelectedId(null);
    setSnackbar({
      open: true,
      message: 'Started new template',
      severity: 'info',
    });
  };

  // Handle double-click on element to open properties modal
  const handleElementDoubleClick = useCallback((id, e) => {
    setSelectedId(id);
    setPropertiesModalOpen(true);
    // Position modal near the click location
    setModalPosition({
      x: Math.min(e.clientX, window.innerWidth - 420),
      y: Math.min(e.clientY, window.innerHeight - 500),
    });
  }, []);

  // Close properties modal
  const handleClosePropertiesModal = useCallback(() => {
    setPropertiesModalOpen(false);
  }, []);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <AppBar position="static" color="default" elevation={1}>
        <MuiToolbar variant="dense">
          <QrCode sx={{ mr: 1 }} />
          <Typography variant="h6" component="h1" sx={{ flexGrow: 0, mr: 2 }}>
            PTI Label Designer
          </Typography>
          {/* Current Template Indicator */}
          {currentTemplate ? (
            <Chip
              label={currentTemplate.name}
              size="small"
              color="secondary"
              onDelete={handleNewTemplate}
              sx={{ mr: 1 }}
            />
          ) : (
            <Chip label="New Template" size="small" variant="outlined" sx={{ mr: 1 }} />
          )}

          <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

          {/* Product Selector for Preview */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Preview:
            </Typography>
            <ProductSelector
              selectedProduct={selectedProduct}
              onProductSelect={setSelectedProduct}
              size="small"
            />
            {selectedProduct && (
              <Tooltip title="Clear product">
                <IconButton size="small" onClick={() => setSelectedProduct(null)}>
                  <Clear fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          {/* Template Controls */}
          <Tooltip title="New Template">
            <IconButton onClick={handleNewTemplate} sx={{ mr: 0.5 }}>
              <Add />
            </IconButton>
          </Tooltip>

          <Button
            variant="outlined"
            size="small"
            startIcon={<FolderOpen />}
            onClick={() => setTemplateBrowserOpen(true)}
            disabled={templatesLoading}
            sx={{ mr: 1, textTransform: 'none' }}
          >
            {currentTemplate ? currentTemplate.name : 'Load Template...'}
          </Button>

          <Tooltip title={currentTemplate ? `Save "${currentTemplate.name}"` : 'Save Template'}>
            <IconButton
              onClick={handleQuickSave}
              disabled={elements.length === 0}
            >
              <Save />
            </IconButton>
          </Tooltip>

          <Tooltip title="Save as New Template">
            <IconButton
              onClick={() => {
                setSaveMode('new');
                if (!currentTemplate) {
                  setTemplateName('');
                  setTemplateDescription('');
                }
                setSaveDialogOpen(true);
              }}
              disabled={elements.length === 0}
              sx={{ mr: 1 }}
            >
              <SaveAs />
            </IconButton>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

          <FormControl size="small" sx={{ minWidth: 200, mr: 2 }}>
            <Select
              value={selectedPrinter}
              onChange={(e) => setSelectedPrinter(e.target.value)}
              displayEmpty
            >
              <MenuItem value="">
                <em>Select Printer...</em>
              </MenuItem>
              {printers.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} ({p.status})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <ThemeToggle />

          <Button
            variant="contained"
            startIcon={<Print />}
            onClick={handlePrint}
          >
            Print
          </Button>
        </MuiToolbar>
      </AppBar>

      {/* Main Content */}
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Sidebar */}
        <Sidebar
          ptiData={ptiData}
          setPtiData={setPtiData}
          gtin={gtin}
          voicePickCode={voicePickCode}
          addElement={addElement}
          createPTITemplate={createPTITemplate}
        />

        {/* Main Canvas Area */}
        <Box
          component="main"
          sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        >
          <Toolbar
            zoom={zoom}
            setZoom={setZoom}
            showGrid={showGrid}
            setShowGrid={setShowGrid}
            labelWidth={labelWidth}
            setLabelWidth={setLabelWidth}
            labelHeight={labelHeight}
            setLabelHeight={setLabelHeight}
            dpi={dpi}
            onCopyZPL={handleCopyZPL}
          />

          <Canvas
            elements={elements}
            selectedId={selectedId}
            setSelectedId={setSelectedId}
            updateElement={updateElement}
            labelWidth={labelWidth}
            labelHeight={labelHeight}
            zoom={zoom}
            showGrid={showGrid}
            gridSize={gridSize}
            onDoubleClick={handleElementDoubleClick}
            previewProduct={selectedProduct}
          />
        </Box>

        {/* Right Panel */}
        <PropertiesPanel
          selectedElement={selectedElement}
          selectedId={selectedId}
          updateElement={updateElement}
          deleteElement={deleteElement}
          duplicateElement={duplicateElement}
          elements={elements}
          setSelectedId={setSelectedId}
          zpl={zplPreview}
          customVariables={customVariables}
          onAddCustomVariable={handleAddCustomVariable}
          onRemoveCustomVariable={handleRemoveCustomVariable}
        />
      </Box>

      {/* Save Template Dialog */}
      <Dialog
        open={saveDialogOpen}
        onClose={() => setSaveDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {saveMode === 'update' ? 'Update Template' : 'Save as New Template'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="Template Name"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="My PTI Label Template"
              fullWidth
              autoFocus
            />
            <TextField
              label="Folder (optional)"
              value={templateFolder}
              onChange={(e) => setTemplateFolder(e.target.value)}
              placeholder="Type folder name or leave empty"
              fullWidth
              helperText={folders.length > 0 ? `Existing: ${folders.join(', ')}` : 'No folders yet - type a name to create one'}
            />
            <TextField
              label="Description (optional)"
              value={templateDescription}
              onChange={(e) => setTemplateDescription(e.target.value)}
              placeholder="Template for organic produce labels"
              fullWidth
              multiline
              rows={2}
            />
            <Typography variant="body2" color="text.secondary">
              {saveMode === 'update'
                ? `This will update "${currentTemplate?.name}" with the current design.`
                : `This will create a new template with ${elements.length} element(s) at ${labelWidth}x${labelHeight} dots.`}
            </Typography>
            {saveMode === 'new' && currentTemplate && (
              <Button
                variant="outlined"
                size="small"
                onClick={() => setSaveMode('update')}
                sx={{ alignSelf: 'flex-start' }}
              >
                Update "{currentTemplate.name}" instead
              </Button>
            )}
            {saveMode === 'update' && (
              <Button
                variant="outlined"
                size="small"
                onClick={() => {
                  setSaveMode('new');
                  setTemplateName('');
                  setTemplateDescription('');
                }}
                sx={{ alignSelf: 'flex-start' }}
              >
                Save as new template instead
              </Button>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSaveDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSaveTemplate}
            variant="contained"
            startIcon={<Save />}
            disabled={!templateName.trim()}
          >
            {saveMode === 'update' ? 'Update Template' : 'Save Template'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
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

      {/* Element Properties Modal (opens on double-click) */}
      {propertiesModalOpen && selectedElement && (
        <ElementPropertiesModal
          element={selectedElement}
          onUpdate={updateElement}
          onDelete={deleteElement}
          onDuplicate={duplicateElement}
          onClose={handleClosePropertiesModal}
          initialPosition={modalPosition}
        />
      )}

      {/* Template Browser */}
      <TemplateBrowser
        open={templateBrowserOpen}
        onClose={() => setTemplateBrowserOpen(false)}
        templates={templates}
        folders={folders}
        onSelect={handleLoadTemplate}
        onMoveToFolder={moveToFolder}
        onDeleteTemplate={deleteTemplate}
      />
    </Box>
  );
}

export default LabelDesigner;
