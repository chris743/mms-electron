import React, { useState, useEffect, useRef } from 'react';
import {
  Autocomplete,
  TextField,
  Box,
  Typography,
  Chip,
  CircularProgress,
} from '@mui/material';
import { Inventory } from '@mui/icons-material';
import { useProducts } from '../hooks/useProducts';

function ProductSelector({ selectedProduct, onProductSelect, size = 'small' }) {
  const { searchProducts } = useProducts();
  const [inputValue, setInputValue] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    // Clear any pending debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (inputValue.length < 2) {
      setOptions([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    // Debounce search by 300ms
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await searchProducts(inputValue, 20);
        setOptions(results || []);
      } catch (error) {
        console.error('Search error:', error);
        setOptions([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [inputValue, searchProducts]);

  return (
    <Autocomplete
      size={size}
      value={selectedProduct}
      onChange={(event, newValue) => {
        onProductSelect(newValue);
      }}
      inputValue={inputValue}
      onInputChange={(event, newInputValue) => {
        setInputValue(newInputValue);
      }}
      options={options}
      getOptionLabel={(option) => option?.description || ''}
      isOptionEqualToValue={(option, value) => option?.id === value?.id}
      loading={loading}
      filterOptions={(x) => x} // Disable client-side filtering
      sx={{ minWidth: 300 }}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder="Search products..."
          InputProps={{
            ...params.InputProps,
            startAdornment: (
              <>
                <Inventory fontSize="small" sx={{ mr: 1, color: 'action.active' }} />
                {params.InputProps.startAdornment}
              </>
            ),
            endAdornment: (
              <>
                {loading ? <CircularProgress color="inherit" size={16} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
      renderOption={(props, option) => {
        const { key, ...otherProps } = props;
        return (
          <Box
            component="li"
            key={key}
            {...otherProps}
            sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start !important', py: 1 }}
          >
            <Typography variant="body2" fontWeight="medium">
              {option.description}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
              <Chip label={option.gtin} size="small" variant="outlined" />
              {option.company_name && (
                <Typography variant="caption" color="text.secondary">
                  {option.company_name}
                </Typography>
              )}
            </Box>
          </Box>
        );
      }}
      noOptionsText={inputValue.length < 2 ? "Type at least 2 characters..." : "No products found"}
    />
  );
}

export default ProductSelector;
