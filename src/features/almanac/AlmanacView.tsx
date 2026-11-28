import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import type { DataManifest, Locale, SourcesSnapshot, ValidationSummary } from '../../types/data';
import { loadSourcesSnapshot, loadValidationSummary } from '../../services/dataService';
import { t } from '../../locales/translations';

interface AlmanacViewProps {
  manifest: DataManifest;
  locale: Locale;
}

export function AlmanacView({ manifest, locale }: AlmanacViewProps) {
  const [tab, setTab] = useState<'indicators' | 'sources' | 'validation' | 'observatory'>('indicators');
  const [sourcesSnap, setSourcesSnap] = useState<SourcesSnapshot | null>(null);
  const [valSnap, setValSnap] = useState<ValidationSummary | null>(null);

  useEffect(() => {
    loadSourcesSnapshot(manifest).then(setSourcesSnap).catch(() => {});
    loadValidationSummary(manifest).then(setValSnap).catch(() => {});
  }, [manifest]);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">{t(locale, 'almanacTitle')}</h1>
          <p className="page-subtitle">{manifest.disclaimer}</p>
        </div>
      </header>

      <div className="almanac-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'indicators'} className={`pill-btn ${tab === 'indicators' ? 'active' : ''}`} onClick={() => setTab('indicators')}>
          {locale === 'fr' ? 'Registre des indicateurs' : 'Indicator Registry'} ({manifest.indicators.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'sources'} className={`pill-btn ${tab === 'sources' ? 'active' : ''}`} onClick={() => setTab('sources')}>
          {locale === 'fr' ? 'Sources & Licences' : 'Sources & Licences'}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'validation'} className={`pill-btn ${tab === 'validation' ? 'active' : ''}`} onClick={() => setTab('validation')}>
          {locale === 'fr' ? 'Couverture & Validation' : 'Coverage & Validation'}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'observatory'} className={`pill-btn ${tab === 'observatory' ? 'active' : ''}`} onClick={() => setTab('observatory')}>
          {locale === 'fr' ? 'Observatoires nationaux' : 'National Observatory Toolkit'}
        </button>
      </div>

      {tab === 'indicators' && (
        <div className="almanac-list">
          {manifest.indicators.map((ind) => (
            <article key={ind.indicator_id} className="card-surface almanac-card">
              <div className="almanac-card-head">
                <h2>{ind.labels[locale]}</h2>
                <div className="almanac-badges">
                  {ind.sdg_code && <span className="sdg-pill">SDG {ind.sdg_code}</span>}
                  <span className="meta-pill">{ind.official_code}</span>
                  <span className="meta-pill">{ind.reference_period_type}</span>
                </div>
              </div>
              <p>{ind.full_definition[locale]}</p>
              <div className="almanac-kv-grid">
                <div>
                  <strong>{t(locale, 'unitLabel')}:</strong> {ind.unit_label[locale]}
                </div>
                <div>
                  <strong>{t(locale, 'universeLabel')}:</strong> {ind.population_universe[locale]}
                </div>
                <div>
                  <strong>{t(locale, 'sourceLabel')}:</strong> <code>{ind.source_id}</code>
                </div>
                <div>
                  <strong>{t(locale, 'methodLabel')}:</strong> <code>{ind.method_type}</code>
                </div>
              </div>
              <p className="callout-note" style={{ marginTop: 10 }}>
                <strong>{t(locale, 'caveatLabel')}:</strong> {ind.caveat[locale]}
              </p>
            </article>
          ))}
        </div>
      )}

      {tab === 'sources' && sourcesSnap && (
        <div className="almanac-list">
          {sourcesSnap.sources.map((src) => (
            <article key={src.source_id} className="card-surface almanac-card">
              <div className="almanac-card-head">
                <h2>{src.name}</h2>
                <span className="meta-pill">{src.validation_status}</span>
              </div>
              <p>
                <strong>{src.publisher}</strong> — {src.coverage}
              </p>
              <div className="almanac-kv-grid">
                <div>
                  <strong>Licence:</strong> {src.licence}
                </div>
                <div>
                  <strong>Redistribution:</strong> <code>{src.redistribution_class}</code>
                </div>
                <div>
                  <strong>Release:</strong> {src.release_identifier}
                </div>
                <div>
                  <strong>Retrieved:</strong> {src.retrieval_timestamp || 'N/A'}
                </div>
              </div>
              <p className="callout-note" style={{ marginTop: 8 }}>{src.restrictions}</p>
              <div className="ipc-links" style={{ marginTop: 10 }}>
                <a href={src.url} target="_blank" rel="noreferrer" className="btn-secondary">
                  Portal <ExternalLink size={13} />
                </a>
                <a href={src.methodology_url} target="_blank" rel="noreferrer" className="btn-secondary">
                  Methodology <ExternalLink size={13} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'validation' && valSnap && (
        <section className="card-surface">
          <div className="val-banner">
            <CheckCircle2 size={20} color="#15803d" />
            <div>
              <strong>
                Release {manifest.active_release}: {valSnap.overall_status} ({valSnap.gates_passed}/{valSnap.gates_total} statistical integrity gates passed)
              </strong>
              <div>
                {valSnap.total_canonical_rows.toLocaleString()} canonical observations validated at {valSnap.validated_at}
              </div>
            </div>
          </div>

          <div className="table-scroll" style={{ marginTop: 16 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Indicator</th>
                  <th>Source</th>
                  <th>Range</th>
                  <th>Observed</th>
                  <th>Censored</th>
                  <th>Missing/Suppr.</th>
                  <th>Countries (Ever)</th>
                  <th>Countries (Latest)</th>
                </tr>
              </thead>
              <tbody>
                {valSnap.coverage.map((c) => (
                  <tr key={c.indicator_id}>
                    <td><code>{c.indicator_id}</code></td>
                    <td><code>{c.source_id}</code></td>
                    <td className="tabular-nums">{c.period_min} → {c.period_max}</td>
                    <td className="tabular-nums">{c.observed_rows.toLocaleString()}</td>
                    <td className="tabular-nums">{c.censored_rows.toLocaleString()}</td>
                    <td className="tabular-nums">{c.missing_or_suppressed_rows.toLocaleString()}</td>
                    <td className="tabular-nums">{c.countries_ever_covered}</td>
                    <td className="tabular-nums">{c.countries_in_latest_period}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'observatory' && (
        <section className="card-surface almanac-card">
          <h2>
            {locale === 'fr'
              ? 'Architecture réutilisable pour les observatoires nationaux (INS & Ministères)'
              : 'Reusable Foundation for National Food Security & Nutrition Observatories'}
          </h2>
          <p>
            {locale === 'fr'
              ? 'Zero Hunger Explorer est conçu autour d’un contrat d’adaptateur national piloté par configuration (templates/country_observatory/) permettant aux Instituts Nationaux de Statistique (INS) et ministères d’importer leurs agrégats approuvés, leurs limites administratives GeoJSON, les indicateurs de précision d’enquête (SE, IC, CV, n non pondéré) et le statut de confidentialité avant publication statique locale.'
              : 'Zero Hunger Explorer is structured around a configuration-driven national adapter contract (templates/country_observatory/) enabling National Statistical Offices (NSOs) and ministries to ingest approved subnational aggregates, official GeoJSON boundaries, survey precision metadata (SE, CI, CV, unweighted n), and disclosure suppression controls prior to local static deployment.'}
          </p>
          <ul>
            <li>
              <strong>Template CSV & Validation CLI:</strong> <code>templates/country_observatory/</code> +{' '}
              <code>pipelines/country_observatory/validate_national.py</code>
            </li>
            <li>
              <strong>Synthetic Training Example:</strong> Clearly isolated from public real-data releases in{' '}
              <code>templates/country_observatory/synthetic_example/</code>
            </li>
            <li>
              <strong>Full Institutional Guides:</strong> See <code>docs/COUNTRY_ADAPTATION.md</code> and{' '}
              <code>docs/FAO_CONCEPT_NOTE.md</code>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
