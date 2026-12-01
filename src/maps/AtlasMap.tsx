import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// MapLibre v6 resolves its Web Worker relative to its own module URL
// (`./maplibre-gl-worker.mjs`). Vite's dep optimizer (dev) and Rollup chunking
// (build) both relocate the main bundle without the worker, so GeoJSON sources
// never load and the map stays blank. Import the worker as an emitted asset URL
// and register it explicitly so it resolves in both dev and production.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import type {
  CompactObs,
  GeographyEntry,
  IndicatorConfig,
  Locale,
  MapMode,
} from '../types/data';
import {
  formatFlag,
  formatObservationValue,
  getBinIndex,
  getChoroplethColor,
  getGeoName,
} from '../utils/formatters';
import { t } from '../locales/translations';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

interface AtlasMapProps {
  worldGeoJson: GeoJSON.FeatureCollection | null;
  geographies: Record<string, GeographyEntry>;
  indicator: IndicatorConfig;
  observations: Record<string, CompactObs>;
  periodLabel: string;
  locale: Locale;
  mapMode: MapMode;
  lowBandwidth: boolean;
  selectedGeoId: string | null;
  activeBinFilter: number | 'censored' | 'nodata' | null;
  onSelectGeo: (m49: string) => void;
  compact?: boolean;
  paneLabel?: string;
}

interface HoverState {
  m49: string;
  x: number;
  y: number;
}

let webglAvailableCache: boolean | null = null;

/**
 * Probe WebGL support once per page and release the probe context immediately.
 * Browsers cap live WebGL contexts (~16 in Chromium) and drop the OLDEST one when
 * the cap is exceeded — which is the map's own context. Probing on every render
 * (e.g. on every hover mousemove) therefore made the map vanish intermittently.
 */
function isWebGLAvailable(): boolean {
  if (webglAvailableCache !== null) return webglAvailableCache;
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    webglAvailableCache = Boolean(window.WebGLRenderingContext && gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webglAvailableCache = false;
  }
  return webglAvailableCache;
}

/** If a lost WebGL context is not restored within this window, rebuild the map. */
const CONTEXT_RESTORE_GRACE_MS = 1500;

/** Equirectangular lightweight projection for Low-Bandwidth / No-WebGL SVG Atlas */
function projectLonLat(lon: number, lat: number, width: number, height: number): [number, number] {
  const x = ((lon + 180) / 360) * width;
  const clampedLat = Math.max(-62, Math.min(84, lat));
  const y = ((84 - clampedLat) / 146) * height;
  return [x, y];
}

function geometryToSvgPath(geometry: GeoJSON.Geometry, width: number, height: number): string {
  const ringsToPath = (rings: number[][][]): string =>
    rings
      .map((ring) => {
        if (!ring.length) return '';
        const parts: string[] = [];
        for (let i = 0; i < ring.length; i++) {
          const [lon, lat] = ring[i];
          const [x, y] = projectLonLat(lon, lat, width, height);
          // Prevent antimeridian horizontal streaks
          if (i > 0 && Math.abs(lon - ring[i - 1][0]) > 180) {
            parts.push(`M${x.toFixed(1)},${y.toFixed(1)}`);
          } else {
            parts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
          }
        }
        return parts.join('') + 'Z';
      })
      .join(' ');

  if (geometry.type === 'Polygon') {
    return ringsToPath(geometry.coordinates);
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.map((poly) => ringsToPath(poly)).join(' ');
  }
  return '';
}

export function AtlasMap({
  worldGeoJson,
  geographies,
  indicator,
  observations,
  periodLabel,
  locale,
  mapMode,
  lowBandwidth,
  selectedGeoId,
  activeBinFilter,
  onSelectGeo,
  compact = false,
  paneLabel,
}: AtlasMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [svgZoom, setSvgZoom] = useState(1);
  // Incremented to rebuild the map after an unrecovered WebGL context loss.
  const [mapEpoch, setMapEpoch] = useState(0);
  const lastViewRef = useRef<{ center: maplibregl.LngLatLike; zoom: number } | null>(null);

  const useSvg = lowBandwidth || webglFailed || !isWebGLAvailable();

  const maxObservedValue = useMemo(() => {
    let m = 0;
    for (const obs of Object.values(observations)) {
      if (obs.v !== null && obs.v > m) m = obs.v;
    }
    return m || 1;
  }, [observations]);

  const enrichedGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!worldGeoJson) return { type: 'FeatureCollection', features: [] };
    return {
      type: 'FeatureCollection',
      features: worldGeoJson.features.map((f) => {
        const m49 = String(f.properties?.m49 || '');
        const obs = observations[m49];
        const bin = getBinIndex(obs, indicator);
        const dimmed = activeBinFilter !== null && bin !== activeBinFilter;
        const fillColor =
          mapMode === 'human_scale'
            ? '#ebe6dc'
            : dimmed
              ? '#e9e5dc'
              : getChoroplethColor(obs, indicator);

        return {
          ...f,
          properties: {
            ...f.properties,
            fillColor,
            fillOpacity: dimmed ? 0.32 : 0.94,
            isSelected: m49 === selectedGeoId ? 1 : 0,
          },
        };
      }),
    };
  }, [worldGeoJson, observations, indicator, activeBinFilter, mapMode, selectedGeoId]);

  const symbolPointsGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    if (mapMode !== 'human_scale') return { type: 'FeatureCollection', features: [] };
    const features: GeoJSON.Feature[] = [];
    for (const [m49, obs] of Object.entries(observations)) {
      if (obs.v === null || obs.v <= 0) continue;
      const geo = geographies[m49];
      if (!geo || !geo.centroid || geo.geo_level !== 'country') continue;
      // Area proportional to value => radius proportional to sqrt(value)
      const radiusPx = Math.max(3.5, Math.min(34, Math.sqrt(obs.v / maxObservedValue) * 34));
      features.push({
        type: 'Feature',
        properties: {
          m49,
          value: obs.v,
          radius: radiusPx,
          color: indicator.map_style.colors[indicator.map_style.colors.length - 2] || '#b45309',
          isSelected: m49 === selectedGeoId ? 1 : 0,
        },
        geometry: {
          type: 'Point',
          coordinates: geo.centroid,
        },
      });
    }
    return { type: 'FeatureCollection', features };
  }, [mapMode, observations, geographies, maxObservedValue, indicator, selectedGeoId]);

  // Initialise MapLibre GL JS when WebGL + normal bandwidth mode are active
  useEffect(() => {
    if (useSvg || !mapContainerRef.current) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: {
          version: 8,
          sources: {},
          layers: [
            {
              id: 'ocean-bg',
              type: 'background',
              paint: { 'background-color': '#d8e5ee' },
            },
          ],
        },
        center: lastViewRef.current?.center ?? [12, 16],
        zoom: lastViewRef.current?.zoom ?? (compact ? 0.9 : 1.45),
        minZoom: 0.7,
        maxZoom: 7,
        renderWorldCopies: false,
        attributionControl: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    mapRef.current = map;
    lastViewRef.current = null; // the saved view applies to one rebuild only

    map.on('error', (e) => {
      // Surface MapLibre errors (worker, source, style) instead of failing silently.
      console.error('[AtlasMap] MapLibre error:', e.error ?? e);
    });

    // MapLibre redraws by itself when a lost context is restored. If the browser
    // discarded the context for good (e.g. GPU reset, too many contexts), rebuild.
    let restoreTimer: ReturnType<typeof setTimeout> | undefined;
    map.on('webglcontextlost', () => {
      console.warn('[AtlasMap] WebGL context lost; waiting for restore.');
      clearTimeout(restoreTimer);
      restoreTimer = setTimeout(() => {
        console.warn('[AtlasMap] WebGL context not restored; rebuilding map.');
        lastViewRef.current = { center: map.getCenter(), zoom: map.getZoom() };
        setMapEpoch((n) => n + 1);
      }, CONTEXT_RESTORE_GRACE_MS);
    });
    map.on('webglcontextrestored', () => clearTimeout(restoreTimer));

    map.on('load', () => {
      map.addSource('countries', {
        type: 'geojson',
        data: enrichedGeoJson,
      });
      map.addLayer({
        id: 'countries-fill',
        type: 'fill',
        source: 'countries',
        paint: {
          'fill-color': ['get', 'fillColor'],
          'fill-opacity': ['get', 'fillOpacity'],
        },
      });
      map.addLayer({
        id: 'countries-outline',
        type: 'line',
        source: 'countries',
        paint: {
          'line-color': ['case', ['==', ['get', 'isSelected'], 1], '#14202e', '#8c9aa8'],
          'line-width': ['case', ['==', ['get', 'isSelected'], 1], 2.2, 0.65],
        },
      });

      map.addSource('human-symbols', {
        type: 'geojson',
        data: symbolPointsGeoJson,
      });
      map.addLayer({
        id: 'human-symbols-circle',
        type: 'circle',
        source: 'human-symbols',
        paint: {
          'circle-radius': ['get', 'radius'],
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.72,
          'circle-stroke-color': ['case', ['==', ['get', 'isSelected'], 1], '#14202e', '#ffffff'],
          'circle-stroke-width': ['case', ['==', ['get', 'isSelected'], 1], 2.5, 1.1],
        },
      });

      map.on('mousemove', 'countries-fill', (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        map.getCanvas().style.cursor = 'pointer';
        setHover({
          m49: String(feat.properties?.m49 || ''),
          x: e.point.x,
          y: e.point.y,
        });
      });

      map.on('mouseleave', 'countries-fill', () => {
        map.getCanvas().style.cursor = '';
        setHover(null);
      });

      map.on('click', 'countries-fill', (e) => {
        const feat = e.features?.[0];
        if (feat?.properties?.m49) {
          onSelectGeo(String(feat.properties.m49));
        }
      });

      map.on('click', 'human-symbols-circle', (e) => {
        const feat = e.features?.[0];
        if (feat?.properties?.m49) {
          onSelectGeo(String(feat.properties.m49));
        }
      });

      setMapReady(true);
    });

    return () => {
      clearTimeout(restoreTimer);
      setMapReady(false);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useSvg, compact, mapEpoch]);

  // Update GeoJSON sources smoothly whenever indicator/period/selection changes or map finishes loading
  useEffect(() => {
    const map = mapRef.current;
    if (!map || useSvg || !mapReady) return;
    const src = map.getSource('countries') as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(enrichedGeoJson);
    const sym = map.getSource('human-symbols') as maplibregl.GeoJSONSource | undefined;
    if (sym) sym.setData(symbolPointsGeoJson);
  }, [enrichedGeoJson, symbolPointsGeoJson, useSvg, mapReady]);

  // Fly to selected country when user clicks search or story step
  useEffect(() => {
    const map = mapRef.current;
    if (!map || useSvg || !selectedGeoId || compact) return;
    const geo = geographies[selectedGeoId];
    if (geo?.centroid) {
      const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      map.flyTo({
        center: geo.centroid,
        zoom: Math.max(map.getZoom(), 3.2),
        duration: prefersReduced ? 0 : 750,
      });
    }
  }, [selectedGeoId, geographies, useSvg, compact]);

  const hoverGeo = hover ? geographies[hover.m49] : undefined;
  const hoverObs = hover ? observations[hover.m49] : undefined;

  const svgWidth = 960;
  const svgHeight = 480;

  return (
    <div className="atlas-map-wrapper" data-testid={paneLabel ? `map-pane-${paneLabel}` : 'atlas-map'}>
      {paneLabel && <div className="map-pane-badge">{paneLabel}</div>}

      {useSvg ? (
        <div className="svg-map-scroll">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="svg-world-map"
            role="img"
            aria-label={`${indicator.labels[locale]} (${periodLabel})`}
            style={{ transform: `scale(${svgZoom})`, transformOrigin: 'center center' }}
          >
            <rect width={svgWidth} height={svgHeight} fill="#d8e5ee" />
            {enrichedGeoJson.features.map((feat) => {
              const m49 = String(feat.properties?.m49 || '');
              const pathD = geometryToSvgPath(feat.geometry, svgWidth, svgHeight);
              const isSelected = m49 === selectedGeoId;
              return (
                <path
                  key={m49}
                  d={pathD}
                  fill={String(feat.properties?.fillColor || '#e5e2da')}
                  fillOpacity={Number(feat.properties?.fillOpacity ?? 0.94)}
                  stroke={isSelected ? '#14202e' : '#8c9aa8'}
                  strokeWidth={isSelected ? 1.8 : 0.5}
                  className="svg-country-path"
                  tabIndex={0}
                  role="button"
                  aria-label={`${getGeoName(geographies[m49], locale)}: ${formatObservationValue(observations[m49], indicator, locale)}`}
                  onClick={() => onSelectGeo(m49)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectGeo(m49);
                    }
                  }}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                    if (rect) {
                      setHover({ m49, x: e.clientX - rect.left, y: e.clientY - rect.top });
                    }
                  }}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
            {mapMode === 'human_scale' &&
              symbolPointsGeoJson.features.map((pt) => {
                const coords = (pt.geometry as GeoJSON.Point).coordinates;
                const [cx, cy] = projectLonLat(coords[0], coords[1], svgWidth, svgHeight);
                const m49 = String(pt.properties?.m49 || '');
                const r = Number(pt.properties?.radius || 4);
                return (
                  <circle
                    key={`sym-${m49}`}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={String(pt.properties?.color || '#b45309')}
                    fillOpacity={0.72}
                    stroke={m49 === selectedGeoId ? '#14202e' : '#ffffff'}
                    strokeWidth={m49 === selectedGeoId ? 2 : 0.9}
                    style={{ cursor: 'pointer' }}
                    onClick={() => onSelectGeo(m49)}
                  />
                );
              })}
          </svg>
        </div>
      ) : (
        <div ref={mapContainerRef} className="maplibre-container" />
      )}

      {/* Map zoom & reset controls */}
      <div className="map-controls no-print" role="group" aria-label="Map navigation controls">
        <button
          type="button"
          className="map-ctrl-btn"
          title="Zoom in"
          aria-label="Zoom in"
          onClick={() => {
            if (useSvg) setSvgZoom((z) => Math.min(3, Number((z + 0.35).toFixed(2))));
            else mapRef.current?.zoomIn();
          }}
        >
          <Plus size={16} />
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          title="Zoom out"
          aria-label="Zoom out"
          onClick={() => {
            if (useSvg) setSvgZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))));
            else mapRef.current?.zoomOut();
          }}
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          title="Reset view"
          aria-label="Reset map view"
          onClick={() => {
            if (useSvg) setSvgZoom(1);
            else mapRef.current?.flyTo({ center: [12, 16], zoom: compact ? 0.9 : 1.45, duration: 400 });
          }}
        >
          <RotateCcw size={15} />
        </button>
        {!compact && (
          <button
            type="button"
            className="map-ctrl-btn"
            title="Toggle fullscreen"
            aria-label="Toggle fullscreen"
            onClick={() => {
              const el = mapContainerRef.current?.parentElement;
              if (!el) return;
              if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
              else el.requestFullscreen?.().catch(() => {});
            }}
          >
            <Maximize2 size={15} />
          </button>
        )}
      </div>

      {/* Hover Tooltip */}
      {hover && hoverGeo && (
        <div
          className="map-tooltip"
          style={{
            left: Math.min(hover.x + 14, (mapContainerRef.current?.clientWidth || 720) - 240),
            top: Math.max(12, hover.y - 12),
          }}
          role="status"
          aria-live="polite"
        >
          <div className="tooltip-country">
            {getGeoName(hoverGeo, locale)} {hoverGeo.iso3 ? <span className="tooltip-iso">{hoverGeo.iso3}</span> : null}
          </div>
          <div className="tooltip-value tabular-nums">
            {formatObservationValue(hoverObs, indicator, locale)}
          </div>
          {hoverObs?.lo !== undefined && hoverObs?.hi !== undefined && (
            <div className="tooltip-meta tabular-nums">
              95% CI: {hoverObs.lo}–{hoverObs.hi}
            </div>
          )}
          <div className="tooltip-meta">
            {t(locale, 'periodLabel')}: <strong>{hoverObs?.p || periodLabel}</strong>
          </div>
          <div className="tooltip-meta">
            {indicator.unit_label[locale]} · {formatFlag(hoverObs?.f, locale)}
          </div>
        </div>
      )}
    </div>
  );
}
