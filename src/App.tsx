import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  FlaskConical,
  GitCompare,
  Globe2,
  Info,
  Layers,
  Menu,
  Search,
  Share2,
  SlidersHorizontal,
  Table2,
  Target,
  Wifi,
  X,
} from 'lucide-react';
import type {
  ActiveView,
  DataManifest,
  GeographyEntry,
  HeadlinesPayload,
  IndicatorDataset,
  Locale,
  MapMode,
} from './types/data';
import {
  loadGeographies,
  loadHeadlines,
  loadIndicatorDataset,
  loadManifest,
  loadWorldGeoJson,
} from './services/dataService';
import { formatNumber, getGeoName } from './utils/formatters';
import { t } from './locales/translations';
import { AtlasMap } from './maps/AtlasMap';
import { LegendCard } from './components/LegendCard';
import { TimeMachineBar } from './components/TimeMachineBar';
import { AccessibleTableView } from './components/AccessibleTableView';
import { CountryProfileDrawer } from './features/profile/CountryProfileDrawer';
import { CompareExplorer } from './features/compare/CompareExplorer';
import { SdgTrackerView } from './features/sdg/SdgTrackerView';
import { StoriesView } from './features/stories/StoriesView';
import { ScenarioLabView } from './features/scenario/ScenarioLabView';
import { AcuteIpcView } from './features/acute/AcuteIpcView';
import { AlmanacView } from './features/almanac/AlmanacView';

const DEFAULT_COMPARE_IDS = ['854', '800', '076', '356']; // Burkina Faso, Uganda, Brazil, India

function readInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const lang: Locale = params.get('lang') === 'fr' ? 'fr' : 'en';
  const validViews: ActiveView[] = ['atlas', 'compare', 'sdg2', 'stories', 'scenario', 'acute_ipc', 'almanac'];
  const rawView = params.get('view') as ActiveView | null;
  const view: ActiveView = rawView && validViews.includes(rawView) ? rawView : 'atlas';
  const validModes: MapMode[] = ['analytical', 'human_scale', 'compare', 'table'];
  const rawMode = params.get('mode') as MapMode | null;
  const mode: MapMode = rawMode && validModes.includes(rawMode) ? rawMode : 'analytical';
  const ind = params.get('ind') || 'pou_3yr_pct';
  const period = params.get('period') || '';
  const geo = params.get('geo') || null;
  const compareRaw = params.get('compare');
  const compareIds = compareRaw
    ? compareRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => /^\d{3}$/.test(s))
        .slice(0, 5)
    : DEFAULT_COMPARE_IDS;
  const lowBandwidth = params.get('lite') === '1';

  return { lang, view, mode, ind, period, geo, compareIds: compareIds.length >= 2 ? compareIds : DEFAULT_COMPARE_IDS, lowBandwidth };
}

export function App() {
  const init = useMemo(() => readInitialUrlState(), []);

  const [locale, setLocale] = useState<Locale>(init.lang);
  const [activeView, setActiveView] = useState<ActiveView>(init.view);
  const [mapMode, setMapMode] = useState<MapMode>(init.mode);
  const [lowBandwidth, setLowBandwidth] = useState<boolean>(init.lowBandwidth);
  const [activeIndicatorId, setActiveIndicatorId] = useState<string>(init.ind);
  const [activePeriod, setActivePeriod] = useState<string>(init.period);
  const [useLatestMixed, setUseLatestMixed] = useState<boolean>(false);
  const [selectedGeoId, setSelectedGeoId] = useState<string | null>(init.geo);
  const [compareIds, setCompareIds] = useState<string[]>(init.compareIds);
  const [activeBinFilter, setActiveBinFilter] = useState<number | 'censored' | 'nodata' | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > 900 : true
  );
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  const [manifest, setManifest] = useState<DataManifest | null>(null);
  const [geographies, setGeographies] = useState<Record<string, GeographyEntry>>({});
  const [headlines, setHeadlines] = useState<HeadlinesPayload | null>(null);
  const [worldGeoJson, setWorldGeoJson] = useState<GeoJSON.FeatureCollection | null>(null);
  const [indicatorDs, setIndicatorDs] = useState<IndicatorDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [obsoleteNotice, setObsoleteNotice] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Boot core manifest, geographies, headlines, and world map polygons
  const boot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const mf = await loadManifest();
      const [geos, hd, world] = await Promise.all([
        loadGeographies(mf),
        loadHeadlines(mf),
        loadWorldGeoJson(mf),
      ]);
      setManifest(mf);
      setGeographies(geos);
      setHeadlines(hd);
      setWorldGeoJson(world);

      // Validate requested indicator ID from URL
      if (!mf.indicator_assets[activeIndicatorId]) {
        setObsoleteNotice(`Indicator "${activeIndicatorId}" is unavailable; loaded PoU (SDG 2.1.1).`);
        setActiveIndicatorId('pou_3yr_pct');
      }
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown loading error');
      setLoading(false);
    }
  }, [activeIndicatorId]);

  useEffect(() => {
    boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load active indicator dataset lazily
  useEffect(() => {
    if (!manifest) return;
    let cancelled = false;
    setIsPlaying(false);
    setActiveBinFilter(null);

    const indCfg = manifest.indicators.find((i) => i.indicator_id === activeIndicatorId);
    const isSparse = indCfg?.reference_period_type === 'survey_year';
    setUseLatestMixed(Boolean(isSparse));

    loadIndicatorDataset(manifest, activeIndicatorId)
      .then((ds) => {
        if (cancelled) return;
        setIndicatorDs(ds);
        setActivePeriod((prev) => (prev && ds.periods.includes(prev) ? prev : ds.default_period));
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed loading indicator');
      });

    return () => {
      cancelled = true;
    };
  }, [manifest, activeIndicatorId]);

  // Sync URL query parameters cleanly (deep links, never secrets)
  useEffect(() => {
    if (!manifest) return;
    const params = new URLSearchParams();
    params.set('lang', locale);
    params.set('view', activeView);
    if (activeView === 'atlas') {
      params.set('ind', activeIndicatorId);
      if (activePeriod) params.set('period', activePeriod);
      if (mapMode !== 'analytical') params.set('mode', mapMode);
    }
    if (selectedGeoId) params.set('geo', selectedGeoId);
    if (activeView === 'compare') params.set('compare', compareIds.join(','));
    if (lowBandwidth) params.set('lite', '1');
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [manifest, locale, activeView, activeIndicatorId, activePeriod, mapMode, selectedGeoId, compareIds, lowBandwidth]);

  // Global `/` shortcut focuses search box (inspired by usaciv)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activeIndicator = useMemo(
    () => manifest?.indicators.find((i) => i.indicator_id === activeIndicatorId) || manifest?.indicators[0] || null,
    [manifest, activeIndicatorId]
  );

  const currentObservations = useMemo(() => {
    if (!indicatorDs) return {};
    if (useLatestMixed) return indicatorDs.latest_by_country;
    return indicatorDs.by_period[activePeriod] || indicatorDs.by_period[indicatorDs.default_period] || {};
  }, [indicatorDs, activePeriod, useLatestMixed]);

  const baselinePeriod = indicatorDs?.periods[0] || '';
  const baselineObservations = useMemo(() => {
    if (!indicatorDs || !baselinePeriod) return {};
    return indicatorDs.by_period[baselinePeriod] || {};
  }, [indicatorDs, baselinePeriod]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return Object.values(geographies)
      .filter((g) => g.geo_level === 'country')
      .filter(
        (g) =>
          g.name_en.toLowerCase().includes(q) ||
          g.name_fr.toLowerCase().includes(q) ||
          (g.iso3 || '').toLowerCase().includes(q) ||
          g.m49.includes(q)
      )
      .slice(0, 8);
  }, [geographies, searchQuery]);

  const handleSwitchMapMode = (nextMode: MapMode) => {
    if (nextMode === 'human_scale' && activeIndicator?.paired_count_indicator_id && manifest?.indicator_assets[activeIndicator.paired_count_indicator_id]) {
      setActiveIndicatorId(activeIndicator.paired_count_indicator_id);
    } else if (nextMode === 'analytical' && activeIndicator?.unit_id.startsWith('millions')) {
      // Switch back to paired prevalence if user leaves human scale
      const parent = manifest?.indicators.find((i) => i.paired_count_indicator_id === activeIndicator.indicator_id);
      if (parent) setActiveIndicatorId(parent.indicator_id);
    }
    setMapMode(nextMode);
  };

  const handleToggleCompare = (m49: string) => {
    setCompareIds((prev) => {
      if (prev.includes(m49)) return prev.length > 2 ? prev.filter((x) => x !== m49) : prev;
      return prev.length >= 5 ? [...prev.slice(1), m49] : [...prev, m49];
    });
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedShare(true);
    window.setTimeout(() => setCopiedShare(false), 2200);
  };

  const guidedQuestions = useMemo(
    () => [
      {
        label: {
          en: 'Where is chronic hunger most prevalent?',
          fr: 'Où la faim chronique est-elle la plus élevée ?',
        },
        action: () => {
          setActiveView('atlas');
          setMapMode('analytical');
          setActiveIndicatorId('pou_3yr_pct');
        },
      },
      {
        label: {
          en: 'How does food insecurity (FIES) differ from PoU?',
          fr: 'Comment la FIES diffère-t-elle de la PoU ?',
        },
        action: () => {
          setActiveView('atlas');
          setMapMode('analytical');
          setActiveIndicatorId('fies_mod_sev_3yr_pct');
        },
      },
      {
        label: {
          en: 'Can households afford a healthy diet?',
          fr: 'Les ménages peuvent-ils s’offrir une alimentation saine ?',
        },
        action: () => {
          setActiveView('atlas');
          setMapMode('analytical');
          setActiveIndicatorId('coahd_unaffordability_pct');
        },
      },
      {
        label: {
          en: 'How has child stunting under 5 evolved?',
          fr: 'Comment le retard de croissance (< 5 ans) a-t-il évolué ?',
        },
        action: () => {
          setActiveView('atlas');
          setMapMode('analytical');
          setActiveIndicatorId('jme_stunting_u5_pct');
        },
      },
      {
        label: {
          en: 'Where are official acute crises (IPC/CH) assessed?',
          fr: 'Où les crises aiguës officielles (IPC/CH) sont-elles évaluées ?',
        },
        action: () => setActiveView('acute_ipc'),
      },
    ],
    []
  );

  if (loading && !manifest) {
    return (
      <div className="boot-screen" role="status">
        <Globe2 size={32} className="spin-subtle" />
        <p>{t(locale, 'loadingData')}</p>
      </div>
    );
  }

  if (error || !manifest) {
    return (
      <div className="boot-screen error-screen" role="alert">
        <AlertTriangle size={32} />
        <h1>{t(locale, 'errorLoadTitle')}</h1>
        <p>{error}</p>
        <button type="button" className="btn-primary" onClick={boot}>
          {t(locale, 'retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Top Navigation Banner */}
      <header className="topbar no-print">
        <div className="topbar-brand">
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation"
            onClick={() => setMobileNavOpen((o) => !o)}
          >
            <Menu size={18} />
          </button>
          <button
            type="button"
            className="brand-link"
            onClick={() => setActiveView('atlas')}
          >
            <Globe2 size={22} color="#c9a45c" />
            <div>
              <span className="brand-title">{t(locale, 'appTitle')}</span>
              <span className="brand-badge">{t(locale, 'independentBadge')}</span>
            </div>
          </button>
        </div>

        <nav className={`topbar-nav ${mobileNavOpen ? 'open' : ''}`} aria-label="Main views">
          {[
            { id: 'atlas' as ActiveView, icon: Compass, label: t(locale, 'navAtlas') },
            { id: 'compare' as ActiveView, icon: GitCompare, label: t(locale, 'navCompare') },
            { id: 'sdg2' as ActiveView, icon: Target, label: t(locale, 'navSdg2') },
            { id: 'stories' as ActiveView, icon: BookOpen, label: t(locale, 'navStories') },
            { id: 'scenario' as ActiveView, icon: FlaskConical, label: t(locale, 'navScenario') },
            { id: 'acute_ipc' as ActiveView, icon: AlertTriangle, label: t(locale, 'navAcute') },
            { id: 'almanac' as ActiveView, icon: Info, label: t(locale, 'navAlmanac') },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${activeView === item.id ? 'active' : ''}`}
                aria-current={activeView === item.id ? 'page' : undefined}
                onClick={() => {
                  setActiveView(item.id);
                  setMobileNavOpen(false);
                }}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="topbar-tools">
          {/* Country Search Combobox */}
          <div className="search-wrap">
            <Search size={14} className="search-icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              className="search-input"
              placeholder={t(locale, 'searchPlaceholder')}
              aria-label={t(locale, 'searchPlaceholder')}
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
            />
            {searchOpen && searchMatches.length > 0 && (
              <ul className="search-dropdown" role="listbox" aria-label="Search results">
                {searchMatches.map((g) => (
                  <li key={g.m49}>
                    <button
                      type="button"
                      className="search-result-btn"
                      onClick={() => {
                        setSelectedGeoId(g.m49);
                        setActiveView('atlas');
                        setSearchQuery('');
                        setSearchOpen(false);
                      }}
                    >
                      <span>{getGeoName(g, locale)}</span>
                      <span className="mono-muted">{g.iso3 || g.m49}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            className={`tool-btn ${lowBandwidth ? 'active' : ''}`}
            title={t(locale, 'lowBandwidthHint')}
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            <Wifi size={14} />
            <span className="tool-label">{t(locale, 'lowBandwidth')}</span>
          </button>

          <button
            type="button"
            className="tool-btn"
            aria-label="Switch language EN/FR"
            onClick={() => setLocale((l) => (l === 'en' ? 'fr' : 'en'))}
          >
            <strong>{locale.toUpperCase()}</strong>
          </button>

          <button type="button" className="tool-btn" onClick={handleShare}>
            <Share2 size={14} />
            <span className="tool-label">{copiedShare ? t(locale, 'copiedLink') : t(locale, 'shareLink')}</span>
          </button>
        </div>
      </header>

      {obsoleteNotice && (
        <div className="notice-strip" role="status">
          <span>{obsoleteNotice}</span>
          <button type="button" className="icon-btn" onClick={() => setObsoleteNotice(null)} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <main id="main-workspace" className="main-workspace">
        {activeView === 'atlas' && activeIndicator && (
          <div className="atlas-layout">
            {/* Global Vital Signs Strip (4 independent metrics, separate periods, never summed!) */}
            {headlines && (
              <section className="vitals-strip no-print" aria-label="Global headline metrics (independent periods)">
                {[
                  {
                    id: 'pou_3yr_pct',
                    title: locale === 'fr' ? 'Faim chronique (PoU)' : 'Chronic Hunger (PoU)',
                    val: headlines.pou_pct ? `${formatNumber(headlines.pou_pct.value, locale, 1)}%` : '—',
                    sub: headlines.pou_millions ? `${formatNumber(headlines.pou_millions.value, locale, 1)}M` : '',
                    period: headlines.pou_pct?.period_id || '',
                    accent: '#b45309',
                  },
                  {
                    id: 'fies_mod_sev_3yr_pct',
                    title: locale === 'fr' ? 'Insécurité alim. (FIES)' : 'Food Insecurity (FIES)',
                    val: headlines.fies_mod_sev_pct ? `${formatNumber(headlines.fies_mod_sev_pct.value, locale, 1)}%` : '—',
                    sub: headlines.fies_mod_sev_millions
                      ? `${formatNumber(headlines.fies_mod_sev_millions.value, locale, 0)}M`
                      : '',
                    period: headlines.fies_mod_sev_pct?.period_id || '',
                    accent: '#0f766e',
                  },
                  {
                    id: 'coahd_unaffordability_pct',
                    title: locale === 'fr' ? 'Alim. saine inabordable' : 'Healthy Diet Unaffordable',
                    val: headlines.coahd_pua_pct ? `${formatNumber(headlines.coahd_pua_pct.value, locale, 1)}%` : '—',
                    sub: headlines.coahd_nua_millions
                      ? `${formatNumber(headlines.coahd_nua_millions.value, locale, 0)}M`
                      : '',
                    period: headlines.coahd_pua_pct?.period_id || '',
                    accent: '#1d4ed8',
                  },
                  {
                    id: 'jme_stunting_u5_pct',
                    title: locale === 'fr' ? 'Retard croissance (<5 ans)' : 'Child Stunting (<5y)',
                    val: headlines.jme_stunting_pct ? `${formatNumber(headlines.jme_stunting_pct.value, locale, 1)}%` : '—',
                    sub: headlines.jme_stunting_millions
                      ? `${formatNumber(headlines.jme_stunting_millions.value, locale, 1)}M`
                      : '',
                    period: headlines.jme_stunting_pct?.period_id || '',
                    accent: '#6d28d9',
                  },
                ].map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className={`vital-pill ${activeIndicatorId === card.id ? 'active' : ''}`}
                    style={{ '--pill-accent': card.accent } as React.CSSProperties}
                    onClick={() => {
                      setActiveIndicatorId(card.id);
                      if (mapMode === 'human_scale') setMapMode('analytical');
                    }}
                  >
                    <span className="vital-label">{card.title}</span>
                    <div className="vital-values tabular-nums">
                      <strong>{card.val}</strong>
                      {card.sub && <span className="vital-sub">{card.sub}</span>}
                    </div>
                    <span className="vital-period">
                      {t(locale, 'worldBenchmark')} · {card.period}
                    </span>
                  </button>
                ))}
              </section>
            )}

            <div className="atlas-stage">
              {/* Collapsible Left Thematic Panel */}
              <aside className={`left-drawer no-print ${leftPanelOpen ? 'open' : 'collapsed'}`} aria-label={t(locale, 'themesHeading')}>
                <button
                  type="button"
                  className="drawer-toggle-tab"
                  aria-label={leftPanelOpen ? 'Collapse theme panel' : 'Expand theme panel'}
                  onClick={() => setLeftPanelOpen((o) => !o)}
                >
                  <SlidersHorizontal size={15} />
                </button>

                {leftPanelOpen && (
                  <div className="left-drawer-scroll">
                    <div className="drawer-block">
                      <h2 className="drawer-heading">
                        <Layers size={14} /> {t(locale, 'themesHeading')}
                      </h2>

                      <div className="mode-switcher" role="group" aria-label="Map visual mode">
                        <button
                          type="button"
                          className={`mode-btn ${mapMode === 'analytical' ? 'active' : ''}`}
                          onClick={() => handleSwitchMapMode('analytical')}
                        >
                          {t(locale, 'modeAnalytical')}
                        </button>
                        <button
                          type="button"
                          className={`mode-btn ${mapMode === 'human_scale' ? 'active' : ''}`}
                          onClick={() => handleSwitchMapMode('human_scale')}
                        >
                          {t(locale, 'modeHumanScale')}
                        </button>
                        <button
                          type="button"
                          className={`mode-btn ${mapMode === 'compare' ? 'active' : ''}`}
                          onClick={() => handleSwitchMapMode('compare')}
                        >
                          {t(locale, 'modeCompare')}
                        </button>
                        <button
                          type="button"
                          className={`mode-btn ${mapMode === 'table' ? 'active' : ''}`}
                          onClick={() => handleSwitchMapMode('table')}
                        >
                          <Table2 size={13} /> {t(locale, 'modeTable')}
                        </button>
                      </div>

                      {manifest.themes.map((theme) => {
                        const themeIndicators = manifest.indicators.filter((i) => i.theme_id === theme.theme_id);
                        return (
                          <div key={theme.theme_id} className="theme-group">
                            <div className="theme-group-title" style={{ borderLeftColor: theme.accent_color }}>
                              <span>{theme.labels[locale]}</span>
                              {theme.status === 'auth_required' && (
                                <span className="auth-tag">Auth</span>
                              )}
                            </div>

                            {theme.status === 'auth_required' ? (
                              <button
                                type="button"
                                className="indicator-item-btn auth-btn"
                                onClick={() => setActiveView('acute_ipc')}
                              >
                                {locale === 'fr' ? 'Ouvrir l’observatoire IPC/CH →' : 'Open IPC/CH Observatory →'}
                              </button>
                            ) : (
                              <div className="indicator-list">
                                {themeIndicators.map((ind) => (
                                  <button
                                    key={ind.indicator_id}
                                    type="button"
                                    className={`indicator-item-btn ${activeIndicatorId === ind.indicator_id ? 'active' : ''}`}
                                    onClick={() => setActiveIndicatorId(ind.indicator_id)}
                                  >
                                    <span>{ind.short_label[locale]}</span>
                                    {ind.sdg_code && <span className="mini-sdg">{ind.sdg_code}</span>}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Active Indicator Metadata Card */}
                    <div className="drawer-block meta-card">
                      <h3 className="meta-card-title">{activeIndicator.labels[locale]}</h3>
                      <p className="meta-card-def">{activeIndicator.short_definition[locale]}</p>
                      <dl className="meta-dl">
                        <div>
                          <dt>{t(locale, 'unitLabel')}</dt>
                          <dd>{activeIndicator.unit_label[locale]}</dd>
                        </div>
                        <div>
                          <dt>{t(locale, 'universeLabel')}</dt>
                          <dd>{activeIndicator.population_universe[locale]}</dd>
                        </div>
                        <div>
                          <dt>{t(locale, 'coverageLabel')}</dt>
                          <dd>
                            {indicatorDs?.country_count_default ?? '—'} ({locale === 'fr' ? 'période active' : 'default period'}) /{' '}
                            {indicatorDs?.country_count_ever ?? '—'} ({locale === 'fr' ? 'historique' : 'ever'})
                          </dd>
                        </div>
                        <div>
                          <dt>{t(locale, 'sourceLabel')}</dt>
                          <dd>
                            <code>{activeIndicator.source_id}</code> ({indicatorDs?.release_id || manifest.active_release})
                          </dd>
                        </div>
                      </dl>
                      <p className="meta-caveat">{activeIndicator.caveat[locale]}</p>
                    </div>

                    {/* Guided Entry Questions */}
                    <div className="drawer-block">
                      <h2 className="drawer-heading">{t(locale, 'guidedQuestionsHeading')}</h2>
                      <div className="guided-q-list">
                        {guidedQuestions.map((q, idx) => (
                          <button key={idx} type="button" className="guided-q-btn" onClick={q.action}>
                            {q.label[locale]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </aside>

              {/* Map / Split Compare / Accessible Table Canvas */}
              <div className="atlas-canvas-area">
                {mapMode === 'table' ? (
                  <AccessibleTableView
                    geographies={geographies}
                    indicator={activeIndicator}
                    observations={currentObservations}
                    periodLabel={useLatestMixed ? t(locale, 'latestAvailable') : activePeriod}
                    releaseId={indicatorDs?.release_id || manifest.active_release}
                    locale={locale}
                    selectedGeoId={selectedGeoId}
                    onSelectGeo={(m49) => setSelectedGeoId(m49)}
                  />
                ) : mapMode === 'compare' && indicatorDs ? (
                  <div className="split-map-grid">
                    <AtlasMap
                      worldGeoJson={worldGeoJson}
                      geographies={geographies}
                      indicator={activeIndicator}
                      observations={baselineObservations}
                      periodLabel={baselinePeriod}
                      locale={locale}
                      mapMode="analytical"
                      lowBandwidth={lowBandwidth}
                      selectedGeoId={selectedGeoId}
                      activeBinFilter={activeBinFilter}
                      onSelectGeo={(m49) => setSelectedGeoId(m49)}
                      compact
                      paneLabel={`${locale === 'fr' ? 'Référence' : 'Baseline'}: ${baselinePeriod}`}
                    />
                    <AtlasMap
                      worldGeoJson={worldGeoJson}
                      geographies={geographies}
                      indicator={activeIndicator}
                      observations={currentObservations}
                      periodLabel={activePeriod}
                      locale={locale}
                      mapMode="analytical"
                      lowBandwidth={lowBandwidth}
                      selectedGeoId={selectedGeoId}
                      activeBinFilter={activeBinFilter}
                      onSelectGeo={(m49) => setSelectedGeoId(m49)}
                      compact
                      paneLabel={`${locale === 'fr' ? 'Sélection' : 'Selected'}: ${activePeriod}`}
                    />
                  </div>
                ) : (
                  <AtlasMap
                    worldGeoJson={worldGeoJson}
                    geographies={geographies}
                    indicator={activeIndicator}
                    observations={currentObservations}
                    periodLabel={useLatestMixed ? t(locale, 'latestAvailable') : activePeriod}
                    locale={locale}
                    mapMode={mapMode}
                    lowBandwidth={lowBandwidth}
                    selectedGeoId={selectedGeoId}
                    activeBinFilter={activeBinFilter}
                    onSelectGeo={(m49) => setSelectedGeoId(m49)}
                  />
                )}

                {mapMode !== 'table' && (
                  <LegendCard
                    indicator={activeIndicator}
                    observations={currentObservations}
                    periodLabel={useLatestMixed ? t(locale, 'latestAvailable') : activePeriod}
                    locale={locale}
                    mapMode={mapMode}
                    activeBinFilter={activeBinFilter}
                    onToggleBin={setActiveBinFilter}
                  />
                )}

                {indicatorDs && mapMode !== 'table' && (
                  <TimeMachineBar
                    indicator={activeIndicator}
                    periods={indicatorDs.periods}
                    activePeriod={activePeriod}
                    useLatestMixed={useLatestMixed}
                    isPlaying={isPlaying}
                    locale={locale}
                    onChangePeriod={(p) => setActivePeriod(p)}
                    onToggleLatestMixed={setUseLatestMixed}
                    onTogglePlay={() => setIsPlaying((p) => !p)}
                  />
                )}

                <footer className="atlas-footer no-print">
                  <span>{t(locale, 'boundariesDisclaimer')}</span>
                  <span>
                    Release <strong>{manifest.active_release}</strong> · {activeIndicator.source_id}
                  </span>
                </footer>
              </div>

              {/* Right Contextual Country Statistical Profile */}
              {selectedGeoId && geographies[selectedGeoId] && (
                <CountryProfileDrawer
                  manifest={manifest}
                  geographies={geographies}
                  geoId={selectedGeoId}
                  locale={locale}
                  compareIds={compareIds}
                  onToggleCompare={handleToggleCompare}
                  onClose={() => setSelectedGeoId(null)}
                  onSelectIndicator={(id) => {
                    setActiveIndicatorId(id);
                    if (mapMode === 'human_scale' && !id.includes('millions')) setMapMode('analytical');
                  }}
                />
              )}
            </div>
          </div>
        )}

        {activeView === 'compare' && (
          <CompareExplorer
            manifest={manifest}
            geographies={geographies}
            compareIds={compareIds}
            locale={locale}
            onUpdateCompareIds={setCompareIds}
          />
        )}

        {activeView === 'sdg2' && (
          <SdgTrackerView
            manifest={manifest}
            geographies={geographies}
            locale={locale}
            onOpenAtlasIndicator={(id) => {
              setActiveIndicatorId(id);
              setActiveView('atlas');
              setMapMode('analytical');
            }}
          />
        )}

        {activeView === 'stories' && (
          <StoriesView
            manifest={manifest}
            locale={locale}
            onApplyMapStep={(indicatorId, period, geoId) => {
              setActiveIndicatorId(indicatorId);
              if (period) setActivePeriod(period);
              if (geoId) setSelectedGeoId(geoId);
              setMapMode(indicatorId.includes('millions') ? 'human_scale' : 'analytical');
              setActiveView('atlas');
            }}
          />
        )}

        {activeView === 'scenario' && <ScenarioLabView locale={locale} />}

        {activeView === 'acute_ipc' && <AcuteIpcView manifest={manifest} locale={locale} />}

        {activeView === 'almanac' && <AlmanacView manifest={manifest} locale={locale} />}
      </main>
    </div>
  );
}
export default App;
