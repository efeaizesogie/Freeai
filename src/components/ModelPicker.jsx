import { useMemo } from 'react';
import { PROVIDERS, inferProvider, providerLabel } from '../lib/providers.js';

export default function ModelPicker({
  models,
  value,
  onChange,
  loading,
  error,
  disabledReason,
}) {
  // Group models by inferred provider so the dropdown stays scannable when there are 60+.
  const grouped = useMemo(() => {
    const buckets = new Map();
    for (const m of models) {
      const p = inferProvider(m.id);
      if (!buckets.has(p)) buckets.set(p, []);
      buckets.get(p).push(m);
    }
    // Sort providers in catalog order, with "unknown" last.
    const order = [...PROVIDERS.map((p) => p.id), 'unknown'];
    return order
      .map((id) => ({ id, label: providerLabel(id), models: buckets.get(id) || [] }))
      .filter((g) => g.models.length > 0);
  }, [models]);

  return (
    <div className="model-picker">
      <label className="model-label" htmlFor="model-select">
        Model
      </label>
      <div className="model-control">
        <select
          id="model-select"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={!!disabledReason || loading || models.length === 0}
        >
          {models.length === 0 && (
            <option value="">{loading ? 'Loading models…' : 'No models available'}</option>
          )}
          {grouped.map((g) => (
            <optgroup key={g.id} label={g.label}>
              {g.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <span className="model-count" aria-live="polite">
          {loading ? '…' : `${models.length} free model${models.length === 1 ? '' : 's'}`}
        </span>
      </div>
      {disabledReason && <div className="model-hint">{disabledReason}</div>}
      {error && !disabledReason && <div className="model-hint error-text">{error}</div>}
    </div>
  );
}
