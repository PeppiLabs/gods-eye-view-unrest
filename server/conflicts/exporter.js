import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFLICT_TAXONOMY } from './seedData.js';
import {
  getConflictDb,
  getCountryDossier,
  listReviewBoardCases,
  listTrackedCountries,
  queryConflictAreas,
} from './db.js';

const ROOT_DIR = fileURLToPath(new URL('../../', import.meta.url));
export const PUBLIC_FEED_DIR = path.join(ROOT_DIR, 'public', 'conflict-feed');
export const PEPPI_FEED_REPO_URL =
  'https://github.com/PeppiLabs/global-conflict-feed';
export const PEPPI_GITHUB_PAGES_BASE_URL =
  'https://peppilabs.github.io/global-conflict-feed';
export const PEPPI_RAW_BASE_URL =
  'https://raw.githubusercontent.com/PeppiLabs/global-conflict-feed/main';

const TYPE_HEX_COLORS = Object.freeze({
  armed_conflict: '#ff2442',
  protest: '#ff9f1c',
  insurgency: '#d946ef',
  political_crisis: '#00e5ff',
  border_tension: '#ffe600',
});

/**
 * Convert #rrggbb hex + alpha (0..1) into KML aabbggrr hex format.
 */
function hexToKmlColor(hex, alpha = 0.5) {
  const clean = String(hex || '#ff2442').replace('#', '');
  const r = clean.slice(0, 2) || 'ff';
  const g = clean.slice(2, 4) || '24';
  const b = clean.slice(4, 6) || '42';
  const aByte = Math.max(0, Math.min(255, Math.round(alpha * 255)))
    .toString(16)
    .padStart(2, '0');
  return `${aByte}${b}${g}${r}`.toLowerCase();
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Compute geodesic ring coordinates [[lon, lat], ...] around (lonDeg, latDeg)
 * with radiusKm on the WGS84 sphere. Closed ring (first === last) for GeoJSON/KML.
 */
export function computeGeodesicPolygonRing(
  lonDeg,
  latDeg,
  radiusKm,
  segments = 40,
) {
  const earthRadiusKm = 6371.0;
  const lat1 = (latDeg * Math.PI) / 180;
  const lon1 = (lonDeg * Math.PI) / 180;
  const angularDist = Math.max(1, radiusKm) / earthRadiusKm;
  const sinLat1 = Math.sin(lat1);
  const cosLat1 = Math.cos(lat1);
  const sinDist = Math.sin(angularDist);
  const cosDist = Math.cos(angularDist);

  const ring = [];
  for (let i = 0; i <= segments; i++) {
    const bearing = (i / segments) * Math.PI * 2;
    const sinLat2 = sinLat1 * cosDist + cosLat1 * sinDist * Math.cos(bearing);
    const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)));
    const y = Math.sin(bearing) * sinDist * cosLat1;
    const x = cosDist - sinLat1 * Math.sin(lat2);
    const lon2 = lon1 + Math.atan2(y, x);
    ring.push([
      Number(((lon2 * 180) / Math.PI).toFixed(4)),
      Number(((lat2 * 180) / Math.PI).toFixed(4)),
    ]);
  }
  if (ring.length > 0) {
    ring[ring.length - 1] = [...ring[0]];
  }
  return ring;
}

/**
 * Build the complete, self-contained daily bundle JSON containing:
 * - All 260 countries (including 1-page summaries, citations & agent conversations for active countries)
 * - All active geocoded conflict & turmoil areas
 * - All 3-Agent Review Board cases & transcripts
 * - Taxonomy & model assignments
 *
 * Any God's Eye View frontend can point at this single file to get the full
 * experience with zero local database or Ollama setup.
 */
export function buildFullPortableBundle() {
  getConflictDb();
  const countries = listTrackedCountries();
  const conflictAreas = queryConflictAreas();
  const reviewBoardCases = listReviewBoardCases();
  const today = new Date().toISOString().slice(0, 10);

  // Embed full dossiers (1-page summary + agent conversation log) for all active
  // hotspot countries and compact dossiers for baseline countries so a static
  // frontend needs only a single HTTP fetch.
  const dossiersByIso = {};
  for (const c of countries) {
    const full = getCountryDossier(c.country_iso);
    if (!full) continue;
    if (c.active_conflict_count > 0) {
      dossiersByIso[c.country_iso] = full;
    } else {
      dossiersByIso[c.country_iso] = {
        id: full.id,
        country_iso: full.country_iso,
        country_name: full.country_name,
        update_date: full.update_date,
        overall_threat_level: full.overall_threat_level,
        dominant_type: full.dominant_type,
        dominant_type_label: full.dominant_type_label,
        one_page_summary: full.one_page_summary,
        active_conflict_count: 0,
        verified_count: 0,
        disputed_count: 0,
        citations: full.citations,
        agent_conversation: full.agent_conversation,
        conflict_areas: [],
      };
    }
  }

  return {
    schema_version: '1.0.0',
    layer_name: 'Global Unrest',
    generated_at: new Date().toISOString(),
    batch_date: today,
    generator: "God's Eye View — Global Unrest Multi-Agent Pipeline",
    stats: {
      total_countries: countries.length,
      active_hotspot_countries: countries.filter(
        (c) => c.active_conflict_count > 0,
      ).length,
      baseline_peaceful_countries: countries.filter(
        (c) => c.active_conflict_count === 0,
      ).length,
      total_conflict_areas: conflictAreas.length,
      total_review_board_cases: reviewBoardCases.length,
    },
    taxonomy: CONFLICT_TAXONOMY,
    countries,
    conflict_areas: conflictAreas,
    review_board_cases: reviewBoardCases,
    dossiers_by_iso: dossiersByIso,
  };
}

/**
 * Build a Polygon + Point GeoJSON FeatureCollection with Simplestyle-spec properties
 * (`fill`, `fill-opacity`, `stroke`, `stroke-width`, `marker-color`, `name`) so
 * any stock God's Eye View user can drag-and-drop `conflicts.geojson` into the
 * native Geodata Import panel and immediately see ground-clamped footprints and pins.
 */
export function buildPolygonEnrichedGeoJson({
  countryIso,
  type,
  minScale,
  durationCategory,
} = {}) {
  getConflictDb();
  const areas = queryConflictAreas({
    countryIso,
    type,
    minScale,
    durationCategory,
  });

  const features = [];
  for (const area of areas) {
    const color = TYPE_HEX_COLORS[area.conflict_type] || '#ff2442';
    const outerRing = computeGeodesicPolygonRing(
      area.lon,
      area.lat,
      area.coverage_radius_km,
      44,
    );

    // 1. Geodesic Footprint Polygon Feature (draped on the globe in stock God's Eye View)
    features.push({
      type: 'Feature',
      id: `${area.id}-footprint`,
      geometry: {
        type: 'Polygon',
        coordinates: [outerRing],
      },
      properties: {
        name: `${area.title} [S${area.scale_level} · ${area.coverage_radius_km}km]`,
        id: area.id,
        feature_role: 'footprint_polygon',
        country_iso: area.country_iso,
        country_name: area.country_name,
        region_name: area.region_name,
        conflict_type: area.conflict_type,
        conflict_type_label: area.conflict_type_label,
        scale_level: area.scale_level,
        scale_label: area.scale_label,
        estimated_impact: area.estimated_impact,
        coverage_radius_km: area.coverage_radius_km,
        duration_days: area.duration_days,
        duration_category: area.duration_category,
        verification_status: area.verification_status,
        veracity_score: area.veracity_score,
        stroke: color,
        'stroke-width': 2.2,
        'stroke-opacity': 0.88,
        fill: color,
        'fill-opacity': 0.28 + area.scale_level * 0.04,
      },
    });

    // 2. Epicenter Point Feature (for pin & label in stock God's Eye View / GIS tools)
    features.push({
      type: 'Feature',
      id: `${area.id}-epicenter`,
      geometry: {
        type: 'Point',
        coordinates: [area.lon, area.lat],
      },
      properties: {
        name: `${area.title} (${area.country_iso} · S${area.scale_level})`,
        id: area.id,
        feature_role: 'epicenter_point',
        country_iso: area.country_iso,
        country_name: area.country_name,
        region_name: area.region_name,
        conflict_type: area.conflict_type,
        conflict_type_label: area.conflict_type_label,
        scale_level: area.scale_level,
        scale_label: area.scale_label,
        estimated_impact: area.estimated_impact,
        geographic_coverage_type: area.geographic_coverage_type,
        coverage_radius_km: area.coverage_radius_km,
        coverage_area_km2: area.coverage_area_km2,
        start_date: area.start_date,
        duration_days: area.duration_days,
        duration_category: area.duration_category,
        description: area.description,
        key_actors: area.key_actors,
        verification_status: area.verification_status,
        veracity_score: area.veracity_score,
        review_case_id: area.review_case_id,
        citations: area.citations,
        'marker-color': color,
        'marker-size': area.scale_level >= 4 ? 'large' : 'medium',
      },
    });
  }

  return {
    type: 'FeatureCollection',
    metadata: {
      layer_name: 'Global Unrest',
      generated_at: new Date().toISOString(),
      source: "God's Eye View — Global Unrest Multi-Agent Feed",
      total_conflict_areas: areas.length,
      total_features: features.length,
      taxonomy: CONFLICT_TAXONOMY,
    },
    features,
  };
}

/**
 * Build a KML 2.2 document with ground-clamped (<altitudeMode>clampToGround</altitudeMode>,
 * <tessellate>1</tessellate>) thermal footprint polygons, inner core polygons, and
 * epicenter placemarks. Compatible with stock God's Eye View drag-and-drop and Google Earth.
 */
export function buildGroundClampedKml() {
  getConflictDb();
  const areas = queryConflictAreas();
  const today = new Date().toISOString().slice(0, 10);

  const stylesXml = Object.entries(TYPE_HEX_COLORS)
    .map(([typeKey, hex]) => {
      const outerFill = hexToKmlColor(hex, 0.34);
      const innerFill = hexToKmlColor(hex, 0.62);
      const lineCol = hexToKmlColor(hex, 0.92);
      return `
    <Style id="style-${typeKey}-outer">
      <LineStyle><color>${lineCol}</color><width>2.2</width></LineStyle>
      <PolyStyle><color>${outerFill}</color><fill>1</fill><outline>1</outline></PolyStyle>
    </Style>
    <Style id="style-${typeKey}-core">
      <LineStyle><color>${lineCol}</color><width>1.5</width></LineStyle>
      <PolyStyle><color>${innerFill}</color><fill>1</fill><outline>1</outline></PolyStyle>
    </Style>`;
    })
    .join('\n');

  const placemarksXml = areas
    .map((area) => {
      const typeKey = TYPE_HEX_COLORS[area.conflict_type]
        ? area.conflict_type
        : 'armed_conflict';
      const outerRing = computeGeodesicPolygonRing(
        area.lon,
        area.lat,
        area.coverage_radius_km,
        40,
      );
      const coreRing = computeGeodesicPolygonRing(
        area.lon,
        area.lat,
        Math.max(4, area.coverage_radius_km * 0.38),
        32,
      );

      const outerCoords = outerRing
        .map(([lon, lat]) => `${lon},${lat},0`)
        .join(' ');
      const coreCoords = coreRing
        .map(([lon, lat]) => `${lon},${lat},0`)
        .join(' ');

      const labelTitle = escapeXml(
        `${area.title} [${area.country_iso} · S${area.scale_level} · ${area.coverage_radius_km}km]`,
      );

      return `
    <Placemark>
      <name>${labelTitle}</name>
      <styleUrl>#style-${typeKey}-outer</styleUrl>
      <MultiGeometry>
        <Point>
          <altitudeMode>clampToGround</altitudeMode>
          <coordinates>${area.lon},${area.lat},0</coordinates>
        </Point>
        <Polygon>
          <tessellate>1</tessellate>
          <altitudeMode>clampToGround</altitudeMode>
          <outerBoundaryIs>
            <LinearRing>
              <tessellate>1</tessellate>
              <coordinates>${outerCoords}</coordinates>
            </LinearRing>
          </outerBoundaryIs>
        </Polygon>
      </MultiGeometry>
    </Placemark>
    <Placemark>
      <name>${escapeXml(`${area.title} (Core)`)}</name>
      <styleUrl>#style-${typeKey}-core</styleUrl>
      <Polygon>
        <tessellate>1</tessellate>
        <altitudeMode>clampToGround</altitudeMode>
        <outerBoundaryIs>
          <LinearRing>
            <tessellate>1</tessellate>
            <coordinates>${coreCoords}</coordinates>
          </LinearRing>
        </outerBoundaryIs>
      </Polygon>
    </Placemark>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Global Unrest — Daily Batch (${today})</name>
    ${stylesXml}
    ${placemarksXml}
  </Document>
</kml>`;
}

/**
 * Build the repository README.md for https://github.com/PeppiLabs/global-conflict-feed
 * so the daily feed repository is self-documenting on GitHub and GitHub Pages.
 */
export function buildFeedReadmeMarkdown(bundle) {
  const batchDate = bundle.batch_date || new Date().toISOString().slice(0, 10);
  const stats = bundle.stats || {};
  const activeCountries = (bundle.countries || [])
    .filter((c) => Number(c.active_conflict_count) > 0)
    .sort(
      (a, b) =>
        b.overall_threat_level - a.overall_threat_level ||
        b.active_conflict_count - a.active_conflict_count,
    );

  const hotspotRows = activeCountries
    .map(
      (c) =>
        `| **${c.country_name}** (\`${c.country_iso}\`) | Tier ${c.overall_threat_level} | ${c.dominant_type_label || c.dominant_type} | ${c.active_conflict_count} | ${c.verified_count} / ${c.disputed_count} | [JSON](latest/countries/${c.country_iso}.json) · [1-Page Brief](latest/countries/${c.country_iso}.md) |`,
    )
    .join('\n');

  return `# Global Unrest — Daily Verified OSINT Feed

Maintained by **Peppi Labs** ([\`PeppiLabs/global-conflict-feed\`](${PEPPI_FEED_REPO_URL})) for the **Global Unrest** 3D globe layer in [God's Eye View](https://github.com/bilawalsidhu/gods-eye-view).

This repository contains the daily verified snapshot of global armed conflicts, civil unrest, insurgencies, political crises, and border/maritime standoffs across all **${stats.total_countries || 260} countries and territories**, audited by a multi-agent verification pipeline and a **3-Agent Review Board**.

---

## Latest Daily Batch Snapshot

- **Batch Date**: \`${batchDate}\`
- **Generated At**: \`${bundle.generated_at}\`
- **Total Countries & Territories Monitored**: **${stats.total_countries || 260}**
- **Countries with Active Unrest / Conflict**: **${stats.active_hotspot_countries || activeCountries.length}**
- **Baseline Peaceful / Stable Countries**: **${stats.baseline_peaceful_countries || 0}**
- **Active Geocoded Conflict & Unrest Zones**: **${stats.total_conflict_areas || 0}**
- **3-Agent Review Board Rulings**: **${stats.total_review_board_cases || 0}**

---

## Live Feed Endpoints (GitHub Pages)

Every copy of **God's Eye View** with the Global Unrest layer automatically pulls the latest daily batch from these static endpoints:

| Feed Artifact | GitHub Pages URL | Description |
| :--- | :--- | :--- |
| **Full Portable Bundle (\`bundle.json\`)** | \`${PEPPI_GITHUB_PAGES_BASE_URL}/latest/bundle.json\` | Complete 260-country dataset, geocoded conflict zones, 1-page briefs, citations, and 3-Agent Review Board transcripts |
| **Simplestyle GeoJSON (\`conflicts.geojson\`)** | \`${PEPPI_GITHUB_PAGES_BASE_URL}/latest/conflicts.geojson\` | Geodesic footprint polygons + epicenter pins for GIS tools (QGIS, ArcGIS, Mapbox) and drag-and-drop import |
| **Ground-Clamped KML (\`conflicts.kml\`)** | \`${PEPPI_GITHUB_PAGES_BASE_URL}/latest/conflicts.kml\` | KML 2.2 surface-clamped thermal polygons for Google Earth and stock God's Eye View |
| **Feed Manifest (\`index.json\`)** | \`${PEPPI_GITHUB_PAGES_BASE_URL}/index.json\` | Batch metadata, timestamps, counts, and endpoint index |
| **Per-Country JSON Dossier** | \`${PEPPI_GITHUB_PAGES_BASE_URL}/latest/countries/{ISO3}.json\` | Country-level JSON dossier (e.g., \`USA.json\`, \`UKR.json\`, \`SDN.json\`) |
| **Per-Country 1-Page Brief** | \`${PEPPI_GITHUB_PAGES_BASE_URL}/latest/countries/{ISO3}.md\` | 1-page Markdown country summary with citations and URLs |

---

## Multi-Agent Verification & 3-Agent Review Board Architecture

Each daily batch is produced by a three-tier verification workflow:

1. **Country Collector Agent (1 per country across 260 countries/territories)**: Sweeps daily open-source reporting to compile a 1-page national unrest summary and extract geocoded conflict/unrest zones with structured metadata (type, scale tier 1–5, geographic coverage radius in km, duration category, and primary source citations with URLs).
2. **Veracity-Checking Auditor Agent**: Cross-examines every extracted claim against linked citations to verify geographic coordinates, actor attribution, casualty/crowd scale, and temporal currency.
3. **3-Agent Review Board (OSINT Evidence Specialist, Geopolitical Context Analyst, Senior Adjudication Chair)**: Whenever the Collector Agent and Veracity Auditor disagree on an item's classification, scale, or evidentiary threshold, the case is escalated to the 3-Agent Review Board for a formal deliberation and binding majority vote (\`2-1\` or \`3-0\`). Full agent-to-agent conversations and vote transcripts are preserved in \`latest/bundle.json\`.

---

## Active Country Dossiers (${batchDate})

| Country | Threat Level | Dominant Unrest Type | Active Zones | Verified / Board-Reviewed | Dossier Files |
| :--- | :--- | :--- | :---: | :---: | :--- |
${hotspotRows}

*(All remaining ${stats.baseline_peaceful_countries || 0} monitored countries and territories have baseline dossiers available under [\`latest/countries/\`](latest/countries/).)*

---

## Publishing Daily Updates (Maintainers)

From the main God's Eye View workspace:

\`\`\`bash
# 1. Run the daily multi-agent pipeline and export static batch files to public/conflict-feed/
npm run conflicts:export:run -- --all

# 2.Or export the current local database snapshot directly
npm run conflicts:export
\`\`\`

## License & Attribution

Published by **Peppi Labs** (\`info@peppi.ai\`). Intended for open-source situational awareness and research visualization.
`;
}

/**
 * Write the complete daily static batch feed to `public/conflict-feed/` so it can be:
 * 1. Served directly by Vite / any static web server at `/conflict-feed/latest/*`
 * 2. Committed and pushed to GitHub Pages, S3, or Cloudflare R2 for zero-setup users
 */
export function exportDailyConflictBatchToDisk(outDir = PUBLIC_FEED_DIR) {
  const bundle = buildFullPortableBundle();
  const geojson = buildPolygonEnrichedGeoJson();
  const kml = buildGroundClampedKml();
  const readmeMd = buildFeedReadmeMarkdown(bundle);
  const batchDate = bundle.batch_date;

  const latestDir = path.join(outDir, 'latest');
  const countriesDir = path.join(latestDir, 'countries');
  const archiveDir = path.join(outDir, 'archive', batchDate);

  mkdirSync(countriesDir, { recursive: true });
  mkdirSync(archiveDir, { recursive: true });

  const bundleJsonStr = JSON.stringify(bundle, null, 2);
  const geojsonStr = JSON.stringify(geojson, null, 2);

  // 1. Write latest/ snapshot files
  writeFileSync(path.join(latestDir, 'bundle.json'), bundleJsonStr, 'utf8');
  writeFileSync(path.join(latestDir, 'conflicts.geojson'), geojsonStr, 'utf8');
  writeFileSync(path.join(latestDir, 'conflicts.kml'), kml, 'utf8');

  // 2. Write per-country JSON & 1-page Markdown dossiers
  for (const [iso, dossier] of Object.entries(bundle.dossiers_by_iso)) {
    writeFileSync(
      path.join(countriesDir, `${iso}.json`),
      JSON.stringify(dossier, null, 2),
      'utf8',
    );
    writeFileSync(
      path.join(countriesDir, `${iso}.md`),
      dossier.one_page_summary || '',
      'utf8',
    );
  }

  // 3. Write dated archive snapshot
  writeFileSync(path.join(archiveDir, 'bundle.json'), bundleJsonStr, 'utf8');
  writeFileSync(path.join(archiveDir, 'conflicts.geojson'), geojsonStr, 'utf8');
  writeFileSync(path.join(archiveDir, 'conflicts.kml'), kml, 'utf8');

  // 4. Write repository README.md and .nojekyll for GitHub Pages hosting
  writeFileSync(path.join(outDir, 'README.md'), readmeMd, 'utf8');
  writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');

  // 5. Write manifest index
  const manifest = {
    schema_version: '1.0.0',
    repository: PEPPI_FEED_REPO_URL,
    updated_at: bundle.generated_at,
    batch_date: batchDate,
    stats: bundle.stats,
    endpoints: {
      bundle_json: '/conflict-feed/latest/bundle.json',
      conflicts_geojson: '/conflict-feed/latest/conflicts.geojson',
      conflicts_kml: '/conflict-feed/latest/conflicts.kml',
      country_json_template: '/conflict-feed/latest/countries/{ISO3}.json',
      country_markdown_template: '/conflict-feed/latest/countries/{ISO3}.md',
      dated_archive_bundle: `/conflict-feed/archive/${batchDate}/bundle.json`,
    },
    remote_endpoints: {
      github_pages_bundle_json: `${PEPPI_GITHUB_PAGES_BASE_URL}/latest/bundle.json`,
      github_pages_geojson: `${PEPPI_GITHUB_PAGES_BASE_URL}/latest/conflicts.geojson`,
      github_pages_kml: `${PEPPI_GITHUB_PAGES_BASE_URL}/latest/conflicts.kml`,
      github_pages_manifest: `${PEPPI_GITHUB_PAGES_BASE_URL}/index.json`,
      github_raw_bundle_json: `${PEPPI_RAW_BASE_URL}/latest/bundle.json`,
    },
  };
  writeFileSync(
    path.join(outDir, 'index.json'),
    JSON.stringify(manifest, null, 2),
    'utf8',
  );

  return {
    outDir,
    batchDate,
    stats: bundle.stats,
    filesWritten: {
      readme: path.join(outDir, 'README.md'),
      bundle: path.join(latestDir, 'bundle.json'),
      geojson: path.join(latestDir, 'conflicts.geojson'),
      kml: path.join(latestDir, 'conflicts.kml'),
      countriesCount: Object.keys(bundle.dossiers_by_iso).length,
    },
    manifest,
  };
}
