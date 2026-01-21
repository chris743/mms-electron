import React from 'react';
import {
  Box,
  Drawer,
  Button,
  TextField,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  Divider,
} from '@mui/material';
import {
  ExpandMore,
  TextFields,
  QrCode,
  Layers,
  CheckBoxOutlineBlank,
  Remove,
  RecordVoiceOver,
  Image,
} from '@mui/icons-material';

const DRAWER_WIDTH = 280;

function Sidebar({
  ptiData,
  setPtiData,
  gtin,
  voicePickCode,
  addElement,
  createPTITemplate,
}) {

  return (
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
        },
      }}
    >
      <Box sx={{ overflow: 'auto', p: 1 }}>
        {/* Add Elements */}
        <Accordion defaultExpanded>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Typography variant="subtitle2">Add Elements</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<TextFields />}
                onClick={() => addElement('text')}
                sx={{ justifyContent: 'flex-start' }}
              >
                Text
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<CheckBoxOutlineBlank />}
                onClick={() => addElement('box')}
                sx={{ justifyContent: 'flex-start' }}
              >
                Box
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<Remove />}
                onClick={() => addElement('line')}
                sx={{ justifyContent: 'flex-start' }}
              >
                Line
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<RecordVoiceOver />}
                onClick={() => addElement('voicepick')}
                sx={{ justifyContent: 'flex-start' }}
              >
                Voice Pick
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<Image />}
                onClick={() => addElement('image')}
                sx={{ justifyContent: 'flex-start' }}
              >
                Image
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Barcodes */}
        <Accordion defaultExpanded>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Typography variant="subtitle2">Barcodes</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<QrCode />}
                onClick={() => addElement('barcode-gs1-128')}
                sx={{ justifyContent: 'flex-start' }}
              >
                GS1-128
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<QrCode />}
                onClick={() => addElement('barcode-gs1-databar')}
                sx={{ justifyContent: 'flex-start' }}
              >
                GS1 DataBar
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<QrCode />}
                onClick={() => addElement('barcode-upc')}
                sx={{ justifyContent: 'flex-start' }}
              >
                UPC-A
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<QrCode />}
                onClick={() => addElement('barcode-ean')}
                sx={{ justifyContent: 'flex-start' }}
              >
                EAN-13
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* PTI Data Fields */}
        <Accordion defaultExpanded>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Typography variant="subtitle2">PTI Data</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Button
                variant="contained"
                fullWidth
                startIcon={<Layers />}
                onClick={createPTITemplate}
              >
              Create PTI Template
            </Button>
              <TextField
                label="Company Prefix"
                value={ptiData.companyPrefix}
                onChange={(e) =>
                  setPtiData({ ...ptiData, companyPrefix: e.target.value })
                }
                fullWidth
              />
              <TextField
                label="Item Reference"
                value={ptiData.itemReference}
                onChange={(e) =>
                  setPtiData({ ...ptiData, itemReference: e.target.value })
                }
                fullWidth
              />
              <TextField
                label="Lot Number"
                value={ptiData.lotNumber}
                onChange={(e) =>
                  setPtiData({ ...ptiData, lotNumber: e.target.value })
                }
                fullWidth
              />
              <TextField
                label="Pack Date"
                value={ptiData.packDate}
                onChange={(e) =>
                  setPtiData({ ...ptiData, packDate: e.target.value })
                }
                fullWidth
              />
              <TextField
                label="Commodity"
                value={ptiData.commodity}
                onChange={(e) =>
                  setPtiData({ ...ptiData, commodity: e.target.value })
                }
                fullWidth
              />
              <TextField
                label="Pack Style"
                value={ptiData.packStyle}
                onChange={(e) =>
                  setPtiData({ ...ptiData, packStyle: e.target.value })
                }
                fullWidth
              />
              <TextField
                label="Company Name"
                value={ptiData.companyName}
                onChange={(e) =>
                  setPtiData({ ...ptiData, companyName: e.target.value })
                }
                fullWidth
              />

              <Divider sx={{ my: 1 }} />

              {/* Generated values */}
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Generated GTIN-14
                </Typography>
                <Chip
                  label={gtin}
                  size="small"
                  sx={{ mt: 0.5, fontFamily: 'monospace', width: '100%' }}
                />
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Voice Pick Code
                </Typography>
                <Chip
                  label={voicePickCode}
                  color="primary"
                  size="small"
                  sx={{ mt: 0.5, fontFamily: 'monospace', fontWeight: 'bold' }}
                />
              </Box>
            </Box>
          </AccordionDetails>
        </Accordion>
      </Box>
    </Drawer>
  );
}

export default Sidebar;
