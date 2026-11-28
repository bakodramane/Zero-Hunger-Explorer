import type {
  DataManifest,
  FiesDisaggEntry,
  FoodCpiPoint,
  GeographyEntry,
  HeadlinesPayload,
  IndicatorDataset,
  SourcesSnapshot,
  StoryDataEntry,
  ValidationSummary,
} from '../types/data';

const cache = new Map<string, Promise<unknown>>();

function assetUrl(relPath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanRel = relPath.replace(/^\/+/, '');
  return `${normalizedBase}${cleanRel}`;
}

async function fetchJson<T>(relPath: string): Promise<T> {
  const url = assetUrl(relPath);
  const existing = cache.get(url);
  if (existing) return existing as Promise<T>;

  const p = fetch(url).then(async (resp) => {
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} while loading ${relPath}`);
    }
    return (await resp.json()) as T;
  });

  cache.set(url, p);
  p.catch(() => cache.delete(url));
  return p;
}

export function loadManifest(): Promise<DataManifest> {
  return fetchJson<DataManifest>('data/manifest.json');
}

export function loadGeographies(manifest: DataManifest): Promise<Record<string, GeographyEntry>> {
  return fetchJson<Record<string, GeographyEntry>>(`data/${manifest.assets.geographies}`);
}

export function loadHeadlines(manifest: DataManifest): Promise<HeadlinesPayload> {
  return fetchJson<HeadlinesPayload>(`data/${manifest.assets.headlines}`);
}

export function loadIndicatorDataset(manifest: DataManifest, indicatorId: string): Promise<IndicatorDataset> {
  const meta = manifest.indicator_assets[indicatorId];
  if (!meta) {
    return Promise.reject(new Error(`Unknown indicator ID: ${indicatorId}`));
  }
  return fetchJson<IndicatorDataset>(`data/${meta.path}`);
}

export function loadWorldGeoJson(manifest: DataManifest): Promise<GeoJSON.FeatureCollection> {
  return fetchJson<GeoJSON.FeatureCollection>(manifest.assets.world_map);
}

export function loadSourcesSnapshot(manifest: DataManifest): Promise<SourcesSnapshot> {
  return fetchJson<SourcesSnapshot>(`data/${manifest.assets.sources}`);
}

export function loadValidationSummary(manifest: DataManifest): Promise<ValidationSummary> {
  return fetchJson<ValidationSummary>(`data/${manifest.assets.validation}`);
}

export function loadStoriesData(manifest: DataManifest): Promise<StoryDataEntry[]> {
  return fetchJson<StoryDataEntry[]>(`data/${manifest.assets.stories_data}`);
}

export function loadCoahdFoodGroups(
  manifest: DataManifest
): Promise<Record<string, Record<string, Record<string, number>>>> {
  return fetchJson(`data/${manifest.assets.coahd_food_groups}`);
}

export function loadFiesDisagg(manifest: DataManifest): Promise<Record<string, FiesDisaggEntry[]>> {
  return fetchJson(`data/${manifest.assets.fies_disagg}`);
}

export function loadFoodCpi(manifest: DataManifest): Promise<Record<string, FoodCpiPoint[]>> {
  return fetchJson(`data/${manifest.assets.food_cpi}`);
}

export function loadContextExtra(
  manifest: DataManifest
): Promise<{ cereal_import_dep: Record<string, Record<string, number>>; des_kcal: Record<string, Record<string, number>> }> {
  return fetchJson(`data/${manifest.assets.context_extra}`);
}
