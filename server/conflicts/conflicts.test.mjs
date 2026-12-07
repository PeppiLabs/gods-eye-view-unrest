import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildConflictsGeoJson,
  getCountryDossier,
  listReviewBoardCases,
  listTrackedCountries,
  queryConflictAreas,
} from './db.js';
import {
  buildFeedReadmeMarkdown,
  buildFullPortableBundle,
  buildGroundClampedKml,
  buildPolygonEnrichedGeoJson,
} from './exporter.js';
import { getWorldCountryDirectory } from './worldCoverage.js';

test('Global Unrest tracks all 260 Natural Earth countries and territories', () => {
  const dir = getWorldCountryDirectory();
  assert.ok(
    dir.size >= 260,
    `Expected at least 260 countries, got ${dir.size}`,
  );

  const countries = listTrackedCountries();
  assert.ok(
    countries.length >= 260,
    `Expected at least 260 tracked countries, got ${countries.length}`,
  );
  const uniqueIsos = new Set(countries.map((c) => c.country_iso.toUpperCase()));
  assert.equal(
    uniqueIsos.size,
    countries.length,
    `Expected one latest entry per country_iso, got ${countries.length} rows for ${uniqueIsos.size} unique countries`,
  );
  for (const iso of ['UKR', 'ISR', 'USA']) {
    const listed = countries.find((c) => c.country_iso === iso);
    const dossier = getCountryDossier(iso);
    assert.ok(
      listed && dossier,
      `Expected ${iso} in tracked countries and dossier`,
    );
    assert.equal(
      listed.update_date,
      dossier.update_date,
      `Expected listTrackedCountries() to return latest update_date for ${iso}`,
    );
  }
  const usa = countries.find((c) => c.country_iso === 'USA');
  assert.ok(usa, 'USA must be present in tracked countries');
  assert.ok(usa.active_conflict_count > 0, 'USA must have active unrest zones');
});

test('Global Unrest dossiers and review board cases omit model identifiers from overlay data', () => {
  const dossier = getCountryDossier('USA');
  assert.ok(dossier, 'Expected USA dossier');
  assert.equal(dossier.country_iso, 'USA');
  assert.ok(
    dossier.one_page_summary.includes('# Daily Conflict & Turmoil Dossier'),
  );
  assert.ok(Array.isArray(dossier.citations) && dossier.citations.length > 0);
  assert.equal('collector_model' in dossier, false);
  assert.equal('verifier_model' in dossier, false);

  for (const turn of dossier.agent_conversation) {
    assert.equal('model' in turn, false);
  }

  const boardCases = listReviewBoardCases();
  assert.ok(
    boardCases.length > 0,
    'Expected seeded 3-Agent Review Board cases',
  );
  for (const rc of boardCases) {
    assert.equal('collector_model' in rc, false);
    assert.equal('verifier_model' in rc, false);
    for (const seat of rc.board_deliberation) {
      assert.equal('model' in seat, false);
    }
  }
});

test('Global Unrest exporters produce valid bundle, polygon GeoJSON, and ground-clamped KML', () => {
  const areas = queryConflictAreas({ countryIso: 'USA' });
  assert.ok(areas.length >= 3);

  const pointGeo = buildConflictsGeoJson({ countryIso: 'USA' });
  assert.equal(pointGeo.type, 'FeatureCollection');
  assert.equal(pointGeo.metadata.layer_name, 'Global Unrest');
  assert.equal('models' in pointGeo.metadata, false);

  const polyGeo = buildPolygonEnrichedGeoJson({ countryIso: 'USA' });
  assert.equal(polyGeo.type, 'FeatureCollection');
  assert.equal(polyGeo.metadata.layer_name, 'Global Unrest');
  assert.equal(polyGeo.features.length, areas.length * 2);

  const kml = buildGroundClampedKml();
  assert.ok(kml.includes('<name>Global Unrest — Daily Batch'));
  assert.ok(kml.includes('<altitudeMode>clampToGround</altitudeMode>'));

  const bundle = buildFullPortableBundle();
  assert.equal(bundle.layer_name, 'Global Unrest');
  assert.equal('models' in bundle, false);
  assert.ok(bundle.stats.total_countries >= 260);

  const readme = buildFeedReadmeMarkdown(bundle);
  assert.ok(readme.includes('PeppiLabs/global-conflict-feed'));
  assert.ok(
    readme.includes(
      'https://peppilabs.github.io/global-conflict-feed/latest/bundle.json',
    ),
  );
});
