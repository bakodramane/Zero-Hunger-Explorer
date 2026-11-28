#!/usr/bin/env node
/**
 * Build public/maps/world-110m.geojson and config/countries/iso_m49_reference.json
 * from Natural Earth (world-atlas@2) and i18n-iso-countries (EN & FR).
 * Public Domain Natural Earth geometry; non-official boundaries disclaimer applies.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as topojson from 'topojson-client';

const require = createRequire(import.meta.url);
const countries = require('i18n-iso-countries');
const enLocale = require('i18n-iso-countries/langs/en.json');
const frLocale = require('i18n-iso-countries/langs/fr.json');
countries.registerLocale(enLocale);
countries.registerLocale(frLocale);

const worldTopo = require('world-atlas/countries-110m.json');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const GEO_OUT = path.join(ROOT, 'public', 'maps', 'world-110m.geojson');
const REF_OUT = path.join(ROOT, 'config', 'countries', 'iso_m49_reference.json');

function ringArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

function ringCentroid(ring) {
  let x = 0;
  let y = 0;
  const n = Math.max(1, ring.length - 1);
  for (let i = 0; i < n; i++) {
    x += ring[i][0];
    y += ring[i][1];
  }
  return [Number((x / n).toFixed(3)), Number((y / n).toFixed(3))];
}

function featureCentroid(geometry) {
  if (!geometry) return [0, 0];
  if (geometry.type === 'Polygon') {
    return ringCentroid(geometry.coordinates[0]);
  }
  if (geometry.type === 'MultiPolygon') {
    let bestRing = geometry.coordinates[0][0];
    let bestArea = -1;
    for (const poly of geometry.coordinates) {
      const a = ringArea(poly[0]);
      if (a > bestArea) {
        bestArea = a;
        bestRing = poly[0];
      }
    }
    return ringCentroid(bestRing);
  }
  return [0, 0];
}

// Build complete M49 <-> ISO3 <-> EN/FR reference table
const alpha3ToAlpha2 = countries.getAlpha3Codes(); // { alpha3: alpha2 }
const m49Records = {};

for (const [alpha3, alpha2] of Object.entries(alpha3ToAlpha2)) {
  const num = countries.alpha2ToNumeric(alpha2);
  if (!num) continue;
  const m49 = String(num).padStart(3, '0');
  m49Records[m49] = {
    m49,
    iso3: alpha3,
    iso2: alpha2,
    name_en: countries.getName(alpha2, 'en') || alpha3,
    name_fr: countries.getName(alpha2, 'fr') || countries.getName(alpha2, 'en') || alpha3,
  };
}

// Ensure Taiwan (158), Palestine (275), Kosovo/territories or special FAO/UN M49 entries exist
if (!m49Records['158']) {
  m49Records['158'] = { m49: '158', iso3: 'TWN', iso2: 'TW', name_en: 'China, Taiwan Province of', name_fr: 'Chine, Province de Taïwan' };
}
if (!m49Records['275']) {
  m49Records['275'] = { m49: '275', iso3: 'PSE', iso2: 'PS', name_en: 'Palestine', name_fr: 'Palestine' };
}
if (!m49Records['732']) {
  m49Records['732'] = { m49: '732', iso3: 'ESH', iso2: 'EH', name_en: 'Western Sahara', name_fr: 'Sahara occidental' };
}

function unwrapRing(ring) {
  // Keep antimeridian-crossing rings (e.g. Fiji, Chukotka) coherent on one side of ±180°
  // so MapLibre never draws a horizontal streak across the globe.
  if (!ring.length) return ring;
  let crosses = false;
  for (let i = 1; i < ring.length; i++) {
    if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) {
      crosses = true;
      break;
    }
  }
  if (!crosses) return ring;
  return ring.map(([lon, lat]) => [lon < 0 ? lon + 360 : lon, lat]);
}

function fixAntimeridian(geometry) {
  if (!geometry) return geometry;
  if (geometry.type === 'Polygon') {
    return { type: 'Polygon', coordinates: geometry.coordinates.map(unwrapRing) };
  }
  if (geometry.type === 'MultiPolygon') {
    return {
      type: 'MultiPolygon',
      coordinates: geometry.coordinates.map((poly) => poly.map(unwrapRing)),
    };
  }
  return geometry;
}

// Convert TopoJSON to GeoJSON, excluding Antarctica (010) from analytical view
const fc = topojson.feature(worldTopo, worldTopo.objects.countries);
const features = [];
const geometryM49Set = new Set();

for (const feat of fc.features) {
  const rawId = feat.id != null ? String(feat.id).padStart(3, '0') : null;
  if (!rawId || rawId === '010') continue; // Exclude Antarctica from analytical choropleth

  const ref = m49Records[rawId];
  const cleanGeometry = fixAntimeridian(feat.geometry);
  const centroid = featureCentroid(cleanGeometry);
  geometryM49Set.add(rawId);

  features.push({
    type: 'Feature',
    id: Number(rawId),
    properties: {
      m49: rawId,
      iso3: ref ? ref.iso3 : null,
      name_en: ref ? ref.name_en : (feat.properties?.name || rawId),
      name_fr: ref ? ref.name_fr : (feat.properties?.name || rawId),
      centroid_lon: centroid[0],
      centroid_lat: centroid[1],
    },
    geometry: cleanGeometry,
  });

  if (ref) {
    ref.centroid = centroid;
    ref.has_geometry = true;
  }
}

for (const rec of Object.values(m49Records)) {
  if (!rec.has_geometry) {
    rec.has_geometry = false;
    rec.centroid = null;
  }
}

fs.mkdirSync(path.dirname(GEO_OUT), { recursive: true });
fs.mkdirSync(path.dirname(REF_OUT), { recursive: true });

fs.writeFileSync(GEO_OUT, JSON.stringify({ type: 'FeatureCollection', features }));
fs.writeFileSync(
  REF_OUT,
  JSON.stringify(
    {
      schema_version: '1.0.0',
      source: 'world-atlas@2.0.2 (Natural Earth 110m) + i18n-iso-countries',
      disclaimer:
        'Boundaries are sourced from Natural Earth (public domain) for visualisation only and do not imply official endorsement or acceptance by the United Nations or FAO.',
      polygon_count: features.length,
      countries: m49Records,
    },
    null,
    2
  )
);

console.log(`Built ${GEO_OUT} (${features.length} polygons) and ${REF_OUT} (${Object.keys(m49Records).length} ISO/M49 entries).`);
