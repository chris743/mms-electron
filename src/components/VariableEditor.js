import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import { ExpandMore, CalendarMonth, Inventory, Settings, Info } from '@mui/icons-material';

// Available date formats with descriptions
const DATE_FORMATS = [
  { value: 'MMMDD', label: 'MMMDD', example: 'JAN15' },
  { value: 'DDMMM', label: 'DDMMM', example: '15JAN' },
  { value: 'MMMDDYY', label: 'MMMDDYY', example: 'JAN1526' },
  { value: 'DDMMMYY', label: 'DDMMMYY', example: '15JAN26' },
  { value: 'MMDDYY', label: 'MMDDYY', example: '011526' },
  { value: 'DDMMYY', label: 'DDMMYY', example: '150126' },
  { value: 'YYMMDD', label: 'YYMMDD', example: '260115' },
  { value: 'MM/DD/YY', label: 'MM/DD/YY', example: '01/15/26' },
  { value: 'DD/MM/YY', label: 'DD/MM/YY', example: '15/01/26' },
  { value: 'MM-DD-YY', label: 'MM-DD-YY', example: '01-15-26' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD', example: '2026-01-15' },
  { value: 'julian', label: 'Julian', example: '015' },
  { value: 'YYDDD', label: 'YYDDD', example: '26015' },
  { value: 'YYYYDDD', label: 'YYYYDDD', example: '2026015' },
  { value: 'month', label: 'Month (MM)', example: '01' },
  { value: 'day', label: 'Day (DD)', example: '15' },
  { value: 'year', label: 'Year (YYYY)', example: '2026' },
  { value: 'year2', label: 'Year (YY)', example: '26' },
  { value: 'MMM', label: 'Month Name', example: 'JAN' },
  { value: 'raw', label: 'Raw Input', example: 'as entered' },
];

// Parse variables from text
function parseVariables(text) {
  if (!text) return [];

  const variables = [];

  // Match date variables: {{date.FORMAT}} or {{date.FORMAT(offset)}} with optional |fallback
  const dateRegex = /\{\{date\.(\w+(?:[-/]\w+)*)(?:\(([+-]?\d+)\))?(?:\|([^}]*))?\}\}/g;
  let match;
  while ((match = dateRegex.exec(text)) !== null) {
    variables.push({
      type: 'date',
      full: match[0],
      format: match[1],
      offset: match[2] ? parseInt(match[2], 10) : 0,
      fallback: match[3] || '',
      start: match.index,
    });
  }

  // Match product variables: {{product.field}} with optional |fallback
  const productRegex = /\{\{product\.(\w+)(?:\|([^}]*))?\}\}/g;
  while ((match = productRegex.exec(text)) !== null) {
    variables.push({
      type: 'product',
      full: match[0],
      field: match[1],
      fallback: match[2] || '',
      start: match.index,
    });
  }

  // Match custom variables: {{custom.key}} with optional |fallback
  const customRegex = /\{\{custom\.(\w+)(?:\|([^}]*))?\}\}/g;
  while ((match = customRegex.exec(text)) !== null) {
    variables.push({
      type: 'custom',
      full: match[0],
      key: match[1],
      fallback: match[2] || '',
      start: match.index,
    });
  }

  // Match system variables: {{lot_number}}, {{pack_date}}, {{voice_pick}} with optional |fallback
  const systemRegex = /\{\{(lot_number|pack_date|voice_pick)(?:\|([^}]*))?\}\}/g;
  while ((match = systemRegex.exec(text)) !== null) {
    variables.push({
      type: 'system',
      full: match[0],
      name: match[1],
      fallback: match[2] || '',
      start: match.index,
    });
  }

  // Sort by position in text
  variables.sort((a, b) => a.start - b.start);

  return variables;
}

// Build variable string from parts
function buildVariableString(variable) {
  let result = '{{';

  if (variable.type === 'date') {
    result += `date.${variable.format}`;
    if (variable.offset && variable.offset !== 0) {
      result += `(${variable.offset > 0 ? '+' : ''}${variable.offset})`;
    }
  } else if (variable.type === 'product') {
    result += `product.${variable.field}`;
  } else if (variable.type === 'custom') {
    result += `custom.${variable.key}`;
  } else if (variable.type === 'system') {
    result += variable.name;
  }

  if (variable.fallback) {
    result += `|${variable.fallback}`;
  }

  result += '}}';
  return result;
}

// Single variable editor with controlled state
function VariableItem({ variable, onChange, expanded, onExpandedChange, stableKey }) {
  // Local state for fallback to prevent accordion collapse while typing
  const [localFallback, setLocalFallback] = useState(variable.fallback);
  const fallbackTimeoutRef = useRef(null);

  // Sync local state when variable changes from outside
  useEffect(() => {
    setLocalFallback(variable.fallback);
  }, [variable.fallback]);

  const getIcon = () => {
    switch (variable.type) {
      case 'date': return <CalendarMonth fontSize="small" color="primary" />;
      case 'product': return <Inventory fontSize="small" color="secondary" />;
      case 'custom': return <Settings fontSize="small" color="action" />;
      default: return <Info fontSize="small" color="info" />;
    }
  };

  const getLabel = () => {
    switch (variable.type) {
      case 'date': return `Date: ${variable.format}`;
      case 'product': return `Product: ${variable.field}`;
      case 'custom': return `Custom: ${variable.key}`;
      case 'system': return `System: ${variable.name}`;
      default: return 'Unknown';
    }
  };

  const handleFormatChange = (newFormat) => {
    onChange({ ...variable, format: newFormat });
  };

  const handleOffsetChange = (newOffset) => {
    onChange({ ...variable, offset: newOffset });
  };

  // Debounced fallback change to prevent re-renders while typing
  const handleFallbackChange = (newFallback) => {
    setLocalFallback(newFallback);

    // Clear existing timeout
    if (fallbackTimeoutRef.current) {
      clearTimeout(fallbackTimeoutRef.current);
    }

    // Debounce the actual update
    fallbackTimeoutRef.current = setTimeout(() => {
      onChange({ ...variable, fallback: newFallback });
    }, 300);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (fallbackTimeoutRef.current) {
        clearTimeout(fallbackTimeoutRef.current);
      }
    };
  }, []);

  return (
    <Accordion
      expanded={expanded}
      onChange={(e, isExpanded) => onExpandedChange(stableKey, isExpanded)}
      sx={{
        '&:before': { display: 'none' },
        boxShadow: 1,
        mb: 1,
      }}
    >
      <AccordionSummary expandIcon={<ExpandMore />}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {getIcon()}
          <Typography variant="body2" fontWeight="medium">
            {getLabel()}
          </Typography>
          {variable.offset !== 0 && variable.type === 'date' && (
            <Chip
              size="small"
              label={`${variable.offset > 0 ? '+' : ''}${variable.offset} days`}
              color="primary"
              variant="outlined"
            />
          )}
        </Box>
      </AccordionSummary>
      <AccordionDetails>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Date-specific controls */}
          {variable.type === 'date' && (
            <>
              <FormControl fullWidth size="small">
                <InputLabel>Format</InputLabel>
                <Select
                  value={variable.format}
                  label="Format"
                  onChange={(e) => handleFormatChange(e.target.value)}
                >
                  {DATE_FORMATS.map((fmt) => (
                    <MenuItem key={fmt.value} value={fmt.value}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                        <span>{fmt.label}</span>
                        <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
                          {fmt.example}
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Box>
                <Typography variant="caption" color="text.secondary" gutterBottom>
                  Day Offset: {variable.offset > 0 ? '+' : ''}{variable.offset} days
                </Typography>
                <Slider
                  value={variable.offset}
                  onChange={(e, val) => handleOffsetChange(val)}
                  min={-365}
                  max={365}
                  step={1}
                  marks={[
                    { value: -90, label: '-90' },
                    { value: 0, label: '0' },
                    { value: 90, label: '+90' },
                  ]}
                  valueLabelDisplay="auto"
                  valueLabelFormat={(v) => `${v > 0 ? '+' : ''}${v}`}
                />
                <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                  {[-30, -7, -1, 0, 1, 7, 30, 90].map((preset) => (
                    <Chip
                      key={preset}
                      size="small"
                      label={preset === 0 ? 'Today' : `${preset > 0 ? '+' : ''}${preset}`}
                      onClick={() => handleOffsetChange(preset)}
                      variant={variable.offset === preset ? 'filled' : 'outlined'}
                      color={variable.offset === preset ? 'primary' : 'default'}
                      sx={{ cursor: 'pointer' }}
                    />
                  ))}
                </Box>
              </Box>
            </>
          )}

          {/* Fallback default for all variable types */}
          <TextField
            label="Fallback Default"
            value={localFallback}
            onChange={(e) => handleFallbackChange(e.target.value)}
            size="small"
            fullWidth
            helperText="Used if variable has no value"
            placeholder={variable.type === 'date' ? 'e.g., NO DATE' : 'e.g., N/A'}
          />

          {/* Preview of current variable syntax */}
          <Box sx={{ bgcolor: 'grey.100', p: 1, borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Variable syntax:
            </Typography>
            <Typography variant="body2" fontFamily="monospace" sx={{ wordBreak: 'break-all' }}>
              {buildVariableString({ ...variable, fallback: localFallback })}
            </Typography>
          </Box>
        </Box>
      </AccordionDetails>
    </Accordion>
  );
}

// Generate a stable key for a variable based on its type and identifying info
function getVariableStableKey(variable, index) {
  if (variable.type === 'date') return `date-${variable.format}-${index}`;
  if (variable.type === 'product') return `product-${variable.field}-${index}`;
  if (variable.type === 'custom') return `custom-${variable.key}-${index}`;
  if (variable.type === 'system') return `system-${variable.name}-${index}`;
  return `var-${index}`;
}

// Main VariableEditor component
function VariableEditor({ text, onTextChange }) {
  const variables = useMemo(() => parseVariables(text), [text]);

  // Track expanded state by stable key
  const [expandedState, setExpandedState] = useState(() => {
    // Initialize with date variables expanded
    const initial = {};
    parseVariables(text).forEach((v, i) => {
      const key = getVariableStableKey(v, i);
      initial[key] = v.type === 'date';
    });
    return initial;
  });

  const handleExpandedChange = useCallback((stableKey, isExpanded) => {
    setExpandedState(prev => ({
      ...prev,
      [stableKey]: isExpanded
    }));
  }, []);

  const handleVariableChange = useCallback((index, updatedVariable) => {
    // Rebuild the text with the updated variable
    const oldVariable = variables[index];
    const newVariableStr = buildVariableString(updatedVariable);

    // Replace the old variable with the new one
    const newText = text.substring(0, oldVariable.start) +
              newVariableStr +
              text.substring(oldVariable.start + oldVariable.full.length);

    onTextChange(newText);
  }, [text, variables, onTextChange]);

  if (variables.length === 0) {
    return (
      <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          No variables detected in this field.
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Add variables like {'{{product.gtin}}'} or {'{{date.MMDDYY}}'} to configure them here.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
        Variables ({variables.length})
      </Typography>
      {variables.map((variable, index) => {
        const stableKey = getVariableStableKey(variable, index);
        return (
          <VariableItem
            key={stableKey}
            stableKey={stableKey}
            variable={variable}
            expanded={expandedState[stableKey] ?? variable.type === 'date'}
            onExpandedChange={handleExpandedChange}
            onChange={(updated) => handleVariableChange(index, updated)}
          />
        );
      })}
    </Box>
  );
}

export default VariableEditor;
export { parseVariables, buildVariableString, DATE_FORMATS };
