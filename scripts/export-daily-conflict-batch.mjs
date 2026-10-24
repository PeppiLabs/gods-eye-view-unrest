#!/usr/bin/env node
/**
 * CLI script to export the Global Conflict & Turmoil SQLite database into a
 * portable daily static batch directory (`public/conflict-feed/`):
 *
 *   - public/conflict-feed/index.json
 *   - public/conflict-feed/latest/bundle.json
 *   - public/conflict-feed/latest/conflicts.geojson  (Polygon + Point Simplestyle GeoJSON)
 *   - public/conflict-feed/latest/conflicts.kml      (Ground-clamped KML for stock God's Eye / Google Earth)
 *   - public/conflict-feed/latest/countries/<ISO3>.json & <ISO3>.md (260 countries)
 *   - public/conflict-feed/archive/<YYYY-MM-DD>/*
 *
 * Usage:
 *   npm run conflicts:export
 *   node scripts/export-daily-conflict-batch.mjs
 */

import { exportDailyConflictBatchToDisk } from '../server/conflicts/exporter.js';

const result = exportDailyConflictBatchToDisk();

console.log('==============================================================');
console.log("📦 God's Eye — Daily Static Conflict Batch Exporter");
console.log('==============================================================');
console.log(`Batch Date:               ${result.batchDate}`);
console.log(`Output Directory:         ${result.outDir}`);
console.log(
  `Total Countries Exported: ${result.stats.total_countries} (${result.stats.active_hotspot_countries} active hotspot countries, ${result.stats.baseline_peaceful_countries} baseline countries)`,
);
console.log(`Total Conflict Zones:     ${result.stats.total_conflict_areas}`);
console.log(
  `3-Agent Board Cases:      ${result.stats.total_review_board_cases}`,
);
console.log('--------------------------------------------------------------');
console.log('Static Feed Files Ready for Sharing / Hosting:');
console.log(`  • Full Bundle JSON:     ${result.filesWritten.bundle}`);
console.log(`  • Polygon GeoJSON:      ${result.filesWritten.geojson}`);
console.log(`  • Ground-Clamped KML:   ${result.filesWritten.kml}`);
console.log(
  `  • Country Dossiers:     ${result.filesWritten.countriesCount} JSON + 1-Page Markdown files`,
);
console.log('==============================================================');
