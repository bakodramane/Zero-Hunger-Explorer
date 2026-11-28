import { ExternalLink, ShieldAlert } from 'lucide-react';
import type { DataManifest, Locale } from '../../types/data';
import { t } from '../../locales/translations';

interface AcuteIpcViewProps {
  manifest: DataManifest;
  locale: Locale;
}

const IPC_PHASES = [
  {
    phase: 1,
    color: '#cdf2ce',
    textColor: '#14202e',
    name: { en: 'Phase 1 — Minimal / None', fr: 'Phase 1 — Minimale / Aucune' },
    desc: {
      en: 'Households are able to meet essential food and non-food needs without engaging in atypical coping strategies.',
      fr: 'Les ménages couvrent leurs besoins alimentaires et non alimentaires essentiels sans stratégies d’adaptation atypiques.',
    },
  },
  {
    phase: 2,
    color: '#fae61e',
    textColor: '#14202e',
    name: { en: 'Phase 2 — Stressed', fr: 'Phase 2 — Sous pression' },
    desc: {
      en: 'Households have minimally adequate food consumption but are unable to afford some essential non-food expenditures.',
      fr: 'Consommation alimentaire tout juste adéquate mais incapacité à couvrir certaines dépenses non alimentaires essentielles.',
    },
  },
  {
    phase: 3,
    color: '#e67800',
    textColor: '#ffffff',
    name: { en: 'Phase 3 — Crisis', fr: 'Phase 3 — Crise' },
    desc: {
      en: 'Food consumption gaps reflected by high or above-usual acute malnutrition, or ability to meet minimum needs only by depleting livelihood assets.',
      fr: 'Déficits de consommation alimentaire ou couverture minimale uniquement au prix de l’épuisement des moyens d’existence.',
    },
  },
  {
    phase: 4,
    color: '#c80000',
    textColor: '#ffffff',
    name: { en: 'Phase 4 — Emergency', fr: 'Phase 4 — Urgence' },
    desc: {
      en: 'Large food consumption gaps resulting in very high acute malnutrition and excess mortality, or extreme loss of livelihood assets.',
      fr: 'Importants déficits alimentaires entraînant une malnutrition aiguë très élevée et une surmortalité.',
    },
  },
  {
    phase: 5,
    color: '#640000',
    textColor: '#ffffff',
    name: { en: 'Phase 5 — Catastrophe (Households) / Famine (Area)', fr: 'Phase 5 — Catastrophe (ménages) / Famine (zone)' },
    desc: {
      en: 'Extreme lack of food and basic needs where starvation, death, destitution and extremely critical acute malnutrition are evident. Area Famine requires formal multi-evidence IPC/FRC determination.',
      fr: 'Manque extrême de nourriture et de besoins essentiels. La classification Famine d’une zone exige une détermination officielle IPC/FRC.',
    },
  },
];

export function AcuteIpcView({ manifest, locale }: AcuteIpcViewProps) {
  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">{t(locale, 'acuteBannerTitle')}</h1>
          <p className="page-subtitle">
            {locale === 'fr'
              ? 'Domaine analytique distinct dédié aux crises alimentaires aiguës — jamais fusionné avec la faim chronique (PoU) ni la FIES.'
              : 'Dedicated analytical domain for acute food insecurity crises — never merged with chronic hunger (PoU) or FIES.'}
          </p>
        </div>
      </header>

      <section className="ipc-status-banner" role="status">
        <ShieldAlert size={22} />
        <div>
          <h2>{t(locale, 'acuteBannerStatus')}</h2>
          <p>{t(locale, 'acuteBannerBody')}</p>
          <div className="ipc-meta-line">
            <span>
              Pipeline probe status: <code>{manifest.ipc_status?.status || 'auth_required'}</code>
            </span>
          </div>
          <div className="ipc-links">
            <a href="https://www.ipcinfo.org/" target="_blank" rel="noreferrer" className="btn-primary">
              IPC Official Portal <ExternalLink size={14} />
            </a>
            <a href="https://www.ipcinfo.org/ipc-country-analysis/api" target="_blank" rel="noreferrer" className="btn-secondary">
              IPC API Documentation <ExternalLink size={14} />
            </a>
            <a href="https://www.ipcinfo.org/ipc-manual-interactive/" target="_blank" rel="noreferrer" className="btn-secondary">
              IPC Technical Manual v3.1 <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </section>

      <section className="card-surface" style={{ marginTop: 20 }}>
        <h2 className="section-heading">
          {locale === 'fr'
            ? 'Échelle officielle des phases IPC / Cadre Harmonisé (couleurs réservées)'
            : 'Official IPC / Cadre Harmonisé Acute Phase Scale (Reserved Colour Palette)'}
        </h2>
        <p className="callout-note">
          {locale === 'fr'
            ? 'La phase attribuée à une zone géographique ne signifie pas que toute sa population appartient à cette phase. Les projections sont des évaluations conditionnelles, non des résultats observés.'
            : 'An area’s phase classification does not mean every household in that area is in the same phase. Projections are conditional assessments, not observed outcomes.'}
        </p>

        <div className="ipc-phase-grid">
          {IPC_PHASES.map((ph) => (
            <div key={ph.phase} className="ipc-phase-card">
              <div className="ipc-phase-swatch" style={{ backgroundColor: ph.color, color: ph.textColor }}>
                IPC {ph.phase}
              </div>
              <div className="ipc-phase-content">
                <h3>{ph.name[locale]}</h3>
                <p>{ph.desc[locale]}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card-surface" style={{ marginTop: 20 }}>
        <h2 className="section-heading">
          {locale === 'fr' ? 'Activation avec un jeton IPC autorisé' : 'Enabling Live IPC Layers with an Authorised Token'}
        </h2>
        <p>
          {locale === 'fr'
            ? 'Les institutions autorisées disposant d’un jeton API IPC officiel peuvent définir la variable d’environnement IPC_API_TOKEN lors de la construction locale ou CI (npm run data:all). Aucun jeton n’est jamais intégré dans le bundle navigateur.'
            : 'Authorised organisations holding an official IPC API token can set the IPC_API_TOKEN environment variable during local or CI data builds (npm run data:all). Credentials are never bundled into browser assets.'}
        </p>
      </section>
    </div>
  );
}
