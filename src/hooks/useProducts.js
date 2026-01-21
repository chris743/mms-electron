import { useState, useCallback } from 'react';
import { getApiUrl } from '../config/api';

const API_URL = getApiUrl();

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    pages: 0,
  });

  // Fetch products with pagination and search
  const fetchProducts = useCallback(async (options = {}) => {
    const { page = 1, limit = 50, search = '' } = options;
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
      });

      const response = await fetch(`${API_URL}/api/products?${params}`);
      const data = await response.json();

      if (data.success) {
        setProducts(data.products);
        setPagination(data.pagination);
      } else {
        setError(data.error || 'Failed to fetch products');
      }
    } catch (err) {
      setError(err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Search products (for autocomplete)
  const searchProducts = useCallback(async (query, limit = 20) => {
    if (!query || query.length < 2) {
      return [];
    }

    try {
      const params = new URLSearchParams({
        q: query,
        limit: limit.toString(),
      });

      const response = await fetch(`${API_URL}/api/products/search?${params}`);
      const data = await response.json();

      if (data.success) {
        return data.products;
      }
      return [];
    } catch (err) {
      console.error('Search error:', err);
      return [];
    }
  }, []);

  // Get single product
  const getProduct = useCallback(async (id) => {
    try {
      const response = await fetch(`${API_URL}/api/products/${id}`);
      const data = await response.json();

      if (data.success) {
        return data.product;
      }
      throw new Error(data.error || 'Product not found');
    } catch (err) {
      throw err;
    }
  }, []);

  return {
    products,
    loading,
    error,
    pagination,
    fetchProducts,
    searchProducts,
    getProduct,
  };
}

export default useProducts;
