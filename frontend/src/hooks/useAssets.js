import { useState, useEffect, useCallback } from 'react';
import { getAssets } from '../services/assetApi.js';
import { extractApiError } from '../services/api.js';

export const useAssets = (initialParams = {}) => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [meta, setMeta] = useState(null);

  const loadAssets = useCallback(async (params = initialParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAssets(params);
      setAssets(response.data || []);
      setMeta(response.meta || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load assets'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssets(initialParams);
  }, [loadAssets]);

  return { assets, loading, error, meta, reload: loadAssets };
};

export default useAssets;
