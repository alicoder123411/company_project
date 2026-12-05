import { useState, useMemo } from 'react';
import useAssets from '../hooks/useAssets.js';
import AssetTable from '../components/assets/AssetTable.jsx';
import AssetCard from '../components/assets/AssetCard.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

const Assets = () => {
  const { assets, loading, error, reload } = useAssets();
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('table');

  const filteredAssets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.ticker?.toLowerCase().includes(q) ||
        a.company_name?.toLowerCase().includes(q) ||
        a.exchange?.toLowerCase().includes(q)
    );
  }, [assets, searchTerm]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tracked Assets</h1>
          <p className="page-subtitle">
            HKEX equities monitored for social sentiment, news, and next-period price predictions
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('table')}
          >
            Table View
          </button>
          <button
            type="button"
            className={`btn ${viewMode === 'cards' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('cards')}
          >
            Card View
          </button>
        </div>
      </div>

      <ErrorMessage message={error} onRetry={() => reload()} />

      <div className="toolbar">
        <input
          type="text"
          className="input-control"
          placeholder="Search by ticker or company name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <Loader message="Loading tracked assets..." />
      ) : viewMode === 'table' ? (
        <div className="card">
          <AssetTable assets={filteredAssets} />
        </div>
      ) : (
        <div className="assets-grid">
          {filteredAssets.map((asset) => (
            <AssetCard key={asset.ticker} asset={asset} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Assets;
