import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Download } from 'lucide-react';
import type { DataManifest, Locale, StoryDataEntry } from '../../types/data';
import { loadStoriesData } from '../../services/dataService';
import { buildCsvDocument, formatNumber, triggerFileDownload } from '../../utils/formatters';
import { t } from '../../locales/translations';

interface StoriesViewProps {
  manifest: DataManifest;
  locale: Locale;
  onApplyMapStep: (indicatorId: string, period?: string, geoId?: string) => void;
}

export function StoriesView({ manifest, locale, onApplyMapStep }: StoriesViewProps) {
  const [storiesData, setStoriesData] = useState<StoryDataEntry[]>([]);
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);

  useEffect(() => {
    loadStoriesData(manifest).then(setStoriesData).catch(() => setStoriesData([]));
  }, [manifest]);

  const byId = Object.fromEntries(storiesData.map((s) => [s.story_id, s.verified_facts]));

  const f1 = (byId.geography_of_chronic_hunger || {}) as Record<string, { value?: number; period_id?: string; period?: string } | null>;
  const f2 = (byId.supply_vs_access || {}) as {
    common_period?: string;
    paradox_count?: number;
    total_matched_countries?: number;
    examples?: { geo_id: string; name_en: string; name_fr: string; des_pct: number; pou_pct: number; period: string }[];
  };
  const f3 = (byId.healthy_diet_affordability || {}) as Record<string, { value?: number; period_id?: string; period?: string } | null>;
  const f4 = (byId.child_malnutrition_double_burden || {}) as {
    world_stunting?: { value?: number; period_id?: string };
    world_overweight?: { value?: number; period_id?: string };
    double_burden_count?: number;
    total_matched_countries?: number;
    examples?: { geo_id: string; name_en: string; name_fr: string; stunting_pct: number; overweight_pct: number; period: string }[];
  };

  const stories = [
    {
      id: 'geography_of_chronic_hunger',
      title: {
        en: 'The Geography of Chronic Hunger & Food Insecurity',
        fr: 'La géographie de la faim chronique et de l’insécurité alimentaire',
      },
      question: {
        en: 'Where is habitual caloric inadequacy concentrated, and how does it differ from broader food access constraints?',
        fr: 'Où l’insuffisance calorique habituelle se concentre-t-elle, et comment diffère-t-elle des contraintes d’accès à l’alimentation ?',
      },
      caveat: {
        en: 'PoU (SDG 2.1.1) models habitual dietary energy inadequacy; FIES (SDG 2.1.2) captures self-reported constrained food access. They measure different dimensions and must never be summed.',
        fr: 'La PoU (ODD 2.1.1) modélise l’insuffisance énergétique habituelle ; la FIES (ODD 2.1.2) capte les difficultés d’accès déclarées. Elles ne doivent jamais être additionnées.',
      },
      steps: [
        {
          heading: { en: '1. Global baseline (PoU)', fr: '1. Référence mondiale (PoU)' },
          body: {
            en: `In ${f1.world_pou_pct?.period_id || '2023-2025'}, global Prevalence of Undernourishment stands at ${f1.world_pou_pct?.value != null ? formatNumber(f1.world_pou_pct.value, locale, 1) : '—'}% (${f1.world_pou_millions?.value != null ? formatNumber(f1.world_pou_millions.value, locale, 1) : '—'} million people, 3-year average).`,
            fr: `Sur la période ${f1.world_pou_pct?.period_id || '2023-2025'}, la prévalence mondiale de la sous-alimentation s’établit à ${f1.world_pou_pct?.value != null ? formatNumber(f1.world_pou_pct.value, locale, 1) : '—'} % (${f1.world_pou_millions?.value != null ? formatNumber(f1.world_pou_millions.value, locale, 1) : '—'} millions de personnes, moyenne triennale).`,
          },
          actionLabel: { en: 'View PoU on global map', fr: 'Voir la PoU sur la carte' },
          onAction: () => onApplyMapStep('pou_3yr_pct', f1.world_pou_pct?.period_id),
        },
        {
          heading: { en: '2. Sharp regional divergence', fr: '2. Fortes disparités régionales' },
          body: {
            en: `Sub-Saharan Africa records ${f1.ssa_pou?.value != null ? formatNumber(f1.ssa_pou.value, locale, 1) : '—'}% PoU compared with ${f1.southern_asia_pou?.value != null ? formatNumber(f1.southern_asia_pou.value, locale, 1) : '—'}% in Southern Asia and ${f1.lac_pou?.value != null ? formatNumber(f1.lac_pou.value, locale, 1) : '—'}% in Latin America & the Caribbean — yet population size means Asia still holds a large share of total affected people.`,
            fr: `L’Afrique subsaharienne affiche ${f1.ssa_pou?.value != null ? formatNumber(f1.ssa_pou.value, locale, 1) : '—'} % de PoU contre ${f1.southern_asia_pou?.value != null ? formatNumber(f1.southern_asia_pou.value, locale, 1) : '—'} % en Asie du Sud et ${f1.lac_pou?.value != null ? formatNumber(f1.lac_pou.value, locale, 1) : '—'} % en Amérique latine et Caraïbes.`,
          },
          actionLabel: { en: 'Explore Human Scale (people counts)', fr: 'Explorer l’échelle humaine (effectifs)' },
          onAction: () => onApplyMapStep('pou_3yr_millions', f1.world_pou_pct?.period_id),
        },
        {
          heading: { en: '3. Broader constrained access (FIES)', fr: '3. Accès alimentaire restreint (FIES)' },
          body: {
            en: `Globally, ${f1.world_fies_pct?.value != null ? formatNumber(f1.world_fies_pct.value, locale, 1) : '—'}% of people (${f1.world_fies_millions?.value != null ? formatNumber(f1.world_fies_millions.value, locale, 1) : '—'} million) experienced moderate or severe food insecurity in ${f1.world_fies_pct?.period_id || '2023-2025'} — capturing compromises in diet quality and meal skipping even before chronic caloric deficiency.`,
            fr: `À l’échelle mondiale, ${f1.world_fies_pct?.value != null ? formatNumber(f1.world_fies_pct.value, locale, 1) : '—'} % de la population (${f1.world_fies_millions?.value != null ? formatNumber(f1.world_fies_millions.value, locale, 1) : '—'} millions) a connu une insécurité alimentaire modérée ou grave en ${f1.world_fies_pct?.period_id || '2023-2025'}.`,
          },
          actionLabel: { en: 'Switch map to FIES (SDG 2.1.2)', fr: 'Afficher la FIES (ODD 2.1.2)' },
          onAction: () => onApplyMapStep('fies_mod_sev_3yr_pct', f1.world_fies_pct?.period_id),
        },
      ],
      evidenceRows: [
        ['World PoU (%)', f1.world_pou_pct?.period_id || '', f1.world_pou_pct?.value ?? '', 'FAOSTAT FS'],
        ['World Undernourished (M)', f1.world_pou_millions?.period_id || '', f1.world_pou_millions?.value ?? '', 'FAOSTAT FS'],
        ['Sub-Saharan Africa PoU (%)', f1.ssa_pou?.period || '', f1.ssa_pou?.value ?? '', 'FAOSTAT FS'],
        ['World FIES Mod/Sev (%)', f1.world_fies_pct?.period_id || '', f1.world_fies_pct?.value ?? '', 'FAOSTAT FS'],
      ],
    },
    {
      id: 'supply_vs_access',
      title: {
        en: 'Why Food Supply Alone Cannot Explain Hunger',
        fr: 'Pourquoi la disponibilité alimentaire ne suffit pas à expliquer la faim',
      },
      question: {
        en: 'Can a country have more than 100% average dietary energy supply adequacy and still record double-digit undernourishment?',
        fr: 'Un pays peut-il disposer de plus de 100 % d’adéquation énergétique moyenne tout en enregistrant une sous-alimentation à deux chiffres ?',
      },
      caveat: {
        en: 'Descriptive comparison only. Dietary Energy Supply (DES) adequacy reflects aggregate national apparent availability, not household distribution or individual intake.',
        fr: 'Comparaison descriptive uniquement. L’adéquation énergétique (DES) reflète une disponibilité nationale moyenne apparente, non la répartition entre ménages.',
      },
      steps: [
        {
          heading: { en: '1. Aggregate food availability', fr: '1. Disponibilité alimentaire agrégée' },
          body: {
            en: `Across ${f2.total_matched_countries ?? '—'} countries matched in ${f2.common_period || 'the latest period'}, ${f2.paradox_count ?? '—'} countries simultaneously report aggregate dietary energy supply ≥ 105% of Average Dietary Energy Requirements AND chronic undernourishment (PoU) ≥ 10%.`,
            fr: `Parmi ${f2.total_matched_countries ?? '—'} pays appariés sur ${f2.common_period || 'la dernière période'}, ${f2.paradox_count ?? '—'} pays combinent une disponibilité énergétique ≥ 105 % des besoins moyens ET une PoU ≥ 10 %.`,
          },
          actionLabel: { en: 'View Dietary Energy Adequacy map', fr: 'Voir la carte d’adéquation énergétique' },
          onAction: () => onApplyMapStep('des_adequacy_3yr_pct', f2.common_period),
        },
        ...(f2.examples || []).slice(0, 3).map((ex, i) => ({
          heading: {
            en: `${i + 2}. Example: ${ex.name_en} (${ex.period})`,
            fr: `${i + 2}. Exemple : ${ex.name_fr} (${ex.period})`,
          },
          body: {
            en: `${ex.name_en} reports ${formatNumber(ex.des_pct, locale, 0)}% average dietary energy supply adequacy alongside ${formatNumber(ex.pou_pct, locale, 1)}% chronic undernourishment — illustrating why unequal economic access and distribution matter alongside supply.`,
            fr: `${ex.name_fr} affiche ${formatNumber(ex.des_pct, locale, 0)} % d’adéquation énergétique moyenne pour ${formatNumber(ex.pou_pct, locale, 1)} % de sous-alimentation — illustrant le rôle clé de l’accès économique et de la répartition.`,
          },
          actionLabel: { en: `Inspect ${ex.name_en} profile`, fr: `Ouvrir le profil : ${ex.name_fr}` },
          onAction: () => onApplyMapStep('pou_3yr_pct', ex.period, ex.geo_id),
        })),
      ],
      evidenceRows: (f2.examples || []).map((ex) => [ex.name_en, ex.period, `DES ${ex.des_pct}% / PoU ${ex.pou_pct}%`, 'FAOSTAT FS']),
    },
    {
      id: 'healthy_diet_affordability',
      title: {
        en: 'The Cost and Affordability of Healthy Diets Across Regions',
        fr: 'Coût et accessibilité économique d’une alimentation saine par région',
      },
      question: {
        en: 'Why can billions of people struggle to afford a nutritious diet even when staple calories are available?',
        fr: 'Pourquoi des milliards de personnes peinent-elles à accéder économiquement à une alimentation saine même lorsque les calories de base existent ?',
      },
      caveat: {
        en: 'CoAHD compares a least-cost 6-food-group healthy diet (PPP Int$/person/day, release 7S2026) against income distributions. Unaffordability is distinct from PoU and actual dietary consumption.',
        fr: 'CoAHD compare le coût minimal d’un panier sain en 6 groupes ($ Int. PPA/pers./jour, édition 7S2026) aux distributions de revenus. Distinct de la PoU et de la consommation observée.',
      },
      steps: [
        {
          heading: { en: '1. Global healthy diet benchmark', fr: '1. Référence mondiale du panier sain' },
          body: {
            en: `In ${f3.world_cohd_ppp?.period_id || '2025'}, the global population-weighted average cost of a healthy diet reached $${f3.world_cohd_ppp?.value != null ? formatNumber(f3.world_cohd_ppp.value, locale, 2) : '—'} PPP/person/day, leaving ${f3.world_pua_pct?.value != null ? formatNumber(f3.world_pua_pct.value, locale, 1) : '—'}% of the world population (${f3.world_nua_millions?.value != null ? formatNumber(f3.world_nua_millions.value, locale, 1) : '—'} million people) unable to afford it.`,
            fr: `En ${f3.world_cohd_ppp?.period_id || '2025'}, le coût moyen pondéré d’une alimentation saine atteignait ${f3.world_cohd_ppp?.value != null ? formatNumber(f3.world_cohd_ppp.value, locale, 2) : '—'} $ PPA/pers./jour, rendant celle-ci inabordable pour ${f3.world_pua_pct?.value != null ? formatNumber(f3.world_pua_pct.value, locale, 1) : '—'} % de la population mondiale (${f3.world_nua_millions?.value != null ? formatNumber(f3.world_nua_millions.value, locale, 1) : '—'} millions).`,
          },
          actionLabel: { en: 'Map Healthy Diet Unaffordability', fr: 'Cartographier l’inaccessibilité économique' },
          onAction: () => onApplyMapStep('coahd_unaffordability_pct', f3.world_pua_pct?.period_id),
        },
        {
          heading: { en: '2. Income disparities drive affordability gaps', fr: '2. Les écarts de revenus dominent l’accessibilité' },
          body: {
            en: `Unaffordability reaches ${f3.africa_pua?.value != null ? formatNumber(f3.africa_pua.value, locale, 1) : '—'}% in Africa and ${f3.asia_pua?.value != null ? formatNumber(f3.asia_pua.value, locale, 1) : '—'}% in Asia, compared with ${f3.lac_pua?.value != null ? formatNumber(f3.lac_pua.value, locale, 1) : '—'}% in Latin America & the Caribbean and ${f3.europe_pua?.value != null ? formatNumber(f3.europe_pua.value, locale, 1) : '—'}% in Europe.`,
            fr: `L’inaccessibilité atteint ${f3.africa_pua?.value != null ? formatNumber(f3.africa_pua.value, locale, 1) : '—'} % en Afrique et ${f3.asia_pua?.value != null ? formatNumber(f3.asia_pua.value, locale, 1) : '—'} % en Asie, contre ${f3.lac_pua?.value != null ? formatNumber(f3.lac_pua.value, locale, 1) : '—'} % en Amérique latine et ${f3.europe_pua?.value != null ? formatNumber(f3.europe_pua.value, locale, 1) : '—'} % en Europe.`,
          },
          actionLabel: { en: 'Compare daily diet cost (PPP $)', fr: 'Comparer le coût quotidien ($ PPA)' },
          onAction: () => onApplyMapStep('coahd_cost_ppp', f3.world_cohd_ppp?.period_id),
        },
      ],
      evidenceRows: [
        ['World Cost of Healthy Diet (PPP $/day)', f3.world_cohd_ppp?.period_id || '', f3.world_cohd_ppp?.value ?? '', 'FAOSTAT CAHD'],
        ['World Unaffordability (%)', f3.world_pua_pct?.period_id || '', f3.world_pua_pct?.value ?? '', 'FAOSTAT CAHD'],
        ['World People Unable to Afford (M)', f3.world_nua_millions?.period_id || '', f3.world_nua_millions?.value ?? '', 'FAOSTAT CAHD'],
        ['Africa Unaffordability (%)', f3.africa_pua?.period || '', f3.africa_pua?.value ?? '', 'FAOSTAT CAHD'],
      ],
    },
    {
      id: 'child_malnutrition_double_burden',
      title: {
        en: 'Child Undernutrition & the Coexistence of Overweight',
        fr: 'Sous-nutrition infantile et coexistence du surpoids',
      },
      question: {
        en: 'How can child stunting and child overweight coexist within the same countries under 5 years of age?',
        fr: 'Comment le retard de croissance et le surpoids des enfants de moins de 5 ans peuvent-ils coexister dans les mêmes pays ?',
      },
      caveat: {
        en: 'Source: UNICEF/WHO/World Bank Joint Child Malnutrition Estimates (JME). Denominator is strictly children aged 0–59 months. Never sum stunting and overweight prevalences.',
        fr: 'Source : Estimations conjointes UNICEF/OMS/Banque mondiale (JME). Dénominateur : enfants de 0 à 59 mois uniquement. Ne jamais additionner retard de croissance et surpoids.',
      },
      steps: [
        {
          heading: { en: '1. Global under-5 burden (2024)', fr: '1. Fardeau mondial < 5 ans (2024)' },
          body: {
            en: `Globally in ${f4.world_stunting?.period_id || '2024'}, JME modelled estimates place child stunting at ${f4.world_stunting?.value != null ? formatNumber(f4.world_stunting.value, locale, 1) : '—'}% and child overweight at ${f4.world_overweight?.value != null ? formatNumber(f4.world_overweight.value, locale, 1) : '—'}% of children under 5.`,
            fr: `En ${f4.world_stunting?.period_id || '2024'}, les estimations modélisées JME situent le retard de croissance mondial à ${f4.world_stunting?.value != null ? formatNumber(f4.world_stunting.value, locale, 1) : '—'} % et le surpoids infantile à ${f4.world_overweight?.value != null ? formatNumber(f4.world_overweight.value, locale, 1) : '—'} % des enfants < 5 ans.`,
          },
          actionLabel: { en: 'View Child Stunting map (SDG 2.2.1)', fr: 'Voir le retard de croissance (ODD 2.2.1)' },
          onAction: () => onApplyMapStep('jme_stunting_u5_pct', '2024'),
        },
        {
          heading: { en: '2. Coexisting forms of malnutrition', fr: '2. Coexistence de formes de malnutrition' },
          body: {
            en: `Among ${f4.total_matched_countries ?? '—'} countries with 2024 modelled estimates for both indicators, ${f4.double_burden_count ?? '—'} countries simultaneously exceed 15% child stunting AND 7% child overweight.`,
            fr: `Sur ${f4.total_matched_countries ?? '—'} pays disposant d’estimations modélisées 2024 pour les deux indicateurs, ${f4.double_burden_count ?? '—'} pays dépassent simultanément 15 % de retard de croissance ET 7 % de surpoids.`,
          },
          actionLabel: { en: 'View Child Overweight map (SDG 2.2.2)', fr: 'Voir le surpoids infantile (ODD 2.2.2)' },
          onAction: () => onApplyMapStep('jme_overweight_u5_pct', '2024'),
        },
        ...(f4.examples || []).slice(0, 2).map((ex, i) => ({
          heading: { en: `${i + 3}. Country profile: ${ex.name_en}`, fr: `${i + 3}. Profil pays : ${ex.name_fr}` },
          body: {
            en: `${ex.name_en} (2024 JME): ${formatNumber(ex.stunting_pct, locale, 1)}% child stunting alongside ${formatNumber(ex.overweight_pct, locale, 1)}% child overweight.`,
            fr: `${ex.name_fr} (JME 2024) : ${formatNumber(ex.stunting_pct, locale, 1)} % de retard de croissance et ${formatNumber(ex.overweight_pct, locale, 1)} % de surpoids infantile.`,
          },
          actionLabel: { en: `Inspect ${ex.name_en}`, fr: `Inspecter ${ex.name_fr}` },
          onAction: () => onApplyMapStep('jme_stunting_u5_pct', '2024', ex.geo_id),
        })),
      ],
      evidenceRows: (f4.examples || []).map((ex) => [ex.name_en, ex.period, `Stunting ${ex.stunting_pct}% / Overweight ${ex.overweight_pct}%`, 'UNICEF/WHO/WB JME']),
    },
  ];

  const active = stories[activeStoryIdx] || stories[0];

  const handleExportEvidence = () => {
    const csv = buildCsvDocument(
      ['story_id', 'metric_or_country', 'period', 'value', 'source', 'release'],
      active.evidenceRows.map((r) => [active.id, ...r, manifest.active_release])
    );
    triggerFileDownload(csv, `zhe_story_${active.id}_${manifest.active_release}.csv`);
  };

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">{t(locale, 'storiesTitle')}</h1>
          <p className="page-subtitle">{t(locale, 'storiesSubtitle')}</p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleExportEvidence}>
          <Download size={15} /> {t(locale, 'exportCsv')}
        </button>
      </header>

      <div className="stories-layout">
        <nav className="story-tabs" aria-label="Story selection">
          {stories.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              className={`story-tab-btn ${idx === activeStoryIdx ? 'active' : ''}`}
              onClick={() => setActiveStoryIdx(idx)}
            >
              <BookOpen size={15} />
              <span>{st.title[locale]}</span>
            </button>
          ))}
        </nav>

        <article className="card-surface story-article">
          <div className="story-release-pill">
            {t(locale, 'releaseLabel')}: {manifest.active_release}
          </div>
          <h2 className="story-title">{active.title[locale]}</h2>
          <p className="story-question">{active.question[locale]}</p>
          <p className="callout-note">{active.caveat[locale]}</p>

          <div className="story-steps">
            {active.steps.map((step, i) => (
              <div key={i} className="story-step-card">
                <h3>{step.heading[locale]}</h3>
                <p>{step.body[locale]}</p>
                <button type="button" className="btn-primary" onClick={step.onAction}>
                  {step.actionLabel[locale]} <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
