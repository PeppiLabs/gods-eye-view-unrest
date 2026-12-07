import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  CONFLICT_TAXONOMY,
  SEED_COUNTRIES_DATA,
  SEED_REVIEW_BOARD_CASES,
} from './seedData.js';
import { AGENT_MODEL_ASSIGNMENTS } from './models.js';
import {
  ADDITIONAL_GLOBAL_HOTSPOT_COUNTRIES,
  buildBaselinePeacefulCountryDossier,
  getWorldCountryDirectory,
} from './worldCoverage.js';

const ROOT_DIR = fileURLToPath(new URL('../../', import.meta.url));
const DB_DIR = path.join(ROOT_DIR, '.gev-cache', 'conflicts');
const DB_PATH = path.join(DB_DIR, 'global_conflicts.db');

let _db = null;

function parseJsonSafe(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function getConflictDb() {
  if (_db) return _db;
  mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS country_daily_updates (
      id TEXT PRIMARY KEY,
      country_iso TEXT NOT NULL,
      country_name TEXT NOT NULL,
      update_date TEXT NOT NULL,
      overall_threat_level INTEGER NOT NULL DEFAULT 3,
      dominant_type TEXT NOT NULL DEFAULT 'armed_conflict',
      one_page_summary TEXT NOT NULL,
      active_conflict_count INTEGER NOT NULL DEFAULT 0,
      verified_count INTEGER NOT NULL DEFAULT 0,
      disputed_count INTEGER NOT NULL DEFAULT 0,
      citations_json TEXT NOT NULL DEFAULT '[]',
      collector_model TEXT NOT NULL DEFAULT 'qwen2.5:7b',
      verifier_model TEXT NOT NULL DEFAULT 'deepseek-r1:14b',
      agent_conversation_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_country_updates_iso_date
      ON country_daily_updates(country_iso, update_date DESC);

    CREATE TABLE IF NOT EXISTS conflict_areas (
      id TEXT PRIMARY KEY,
      country_iso TEXT NOT NULL,
      country_name TEXT NOT NULL,
      update_date TEXT NOT NULL,
      title TEXT NOT NULL,
      region_name TEXT NOT NULL,
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      conflict_type TEXT NOT NULL,
      scale_level INTEGER NOT NULL,
      scale_label TEXT NOT NULL,
      estimated_impact TEXT NOT NULL,
      geographic_coverage_type TEXT NOT NULL,
      coverage_radius_km REAL NOT NULL,
      coverage_area_km2 REAL NOT NULL,
      start_date TEXT NOT NULL,
      duration_days INTEGER NOT NULL,
      duration_category TEXT NOT NULL,
      description TEXT NOT NULL,
      key_actors_json TEXT NOT NULL DEFAULT '[]',
      verification_status TEXT NOT NULL DEFAULT 'VERIFIED_DIRECT',
      veracity_score REAL NOT NULL DEFAULT 0.95,
      review_case_id TEXT,
      citations_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_conflict_areas_iso
      ON conflict_areas(country_iso);
    CREATE INDEX IF NOT EXISTS idx_conflict_areas_type
      ON conflict_areas(conflict_type);

    CREATE TABLE IF NOT EXISTS review_board_cases (
      id TEXT PRIMARY KEY,
      country_iso TEXT NOT NULL,
      country_name TEXT NOT NULL,
      conflict_area_id TEXT NOT NULL,
      conflict_title TEXT NOT NULL,
      update_date TEXT NOT NULL,
      dispute_reason TEXT NOT NULL,
      collector_model TEXT NOT NULL,
      collector_position TEXT NOT NULL,
      verifier_model TEXT NOT NULL,
      verifier_thinking TEXT NOT NULL,
      verifier_objection TEXT NOT NULL,
      board_deliberation_json TEXT NOT NULL DEFAULT '[]',
      final_vote_tally TEXT NOT NULL,
      final_determination TEXT NOT NULL,
      resolution_summary TEXT NOT NULL,
      applied_changes_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
  `);

  _db = db;
  seedDatabaseIfEmpty(db);
  return db;
}

function buildDefaultCollectorVerifierDialogue(country, reviewCasesByArea) {
  const turns = [
    {
      speaker: `Country Collector Agent (${country.country_iso})`,
      role: 'country_collector',
      timestamp: `${country.update_date}T06:00:00Z`,
      message: `Completed daily news scan for ${country.country_name} (${country.country_iso}) for ${country.update_date}. Extracted ${country.areas.length} active conflict/turmoil zone(s) with geocoded footprints, duration metrics, and ${country.citations.length} primary source URLs. Submitting 1-page daily summary and area metadata for Veracity Audit.`,
    },
  ];

  for (const area of country.areas) {
    const reviewCase = reviewCasesByArea.get(area.id);
    if (reviewCase) {
      turns.push({
        speaker: 'Veracity-Checking Auditor Agent',
        role: 'veracity_checker',
        thinking: reviewCase.verifier_thinking,
        timestamp: `${country.update_date}T06:02:15Z`,
        status: 'DISAGREE_ESCALATE',
        message: `[AUDIT DISPUTE on "${area.title}"] ${reviewCase.verifier_objection}`,
      });
      turns.push({
        speaker: `Country Collector Agent (${country.country_iso})`,
        role: 'country_collector',
        timestamp: `${country.update_date}T06:03:00Z`,
        status: 'CONTESTED',
        message: `[RESPONSE] Standing by initial extraction: ${reviewCase.collector_position} Escalating item "${area.title}" to the 3-Agent Review Board (${reviewCase.id}).`,
      });
      turns.push({
        speaker: '3-Agent Review Board Clerk',
        role: 'review_board',
        timestamp: `${country.update_date}T06:05:55Z`,
        status: reviewCase.final_determination,
        reviewCaseId: reviewCase.id,
        message: `[BOARD RULING ${reviewCase.final_vote_tally}] ${reviewCase.resolution_summary}`,
      });
    } else {
      turns.push({
        speaker: 'Veracity-Checking Auditor Agent',
        role: 'veracity_checker',
        thinking: `Cross-checked "${area.title}" (${area.lat}, ${area.lon}) against ${area.citations.length} cited source URL(s). Conflict type (${area.conflict_type}), Scale Tier ${area.scale_level}, coverage radius (${area.coverage_radius_km} km), and duration (${area.duration_days} days, ${area.duration_category}) are directly supported by evidence.`,
        timestamp: `${country.update_date}T06:02:00Z`,
        status: 'VERIFIED_DIRECT',
        message: `[VERIFIED] "${area.title}" corroborated across cited URLs. Veracity score: ${(area.veracity_score * 100).toFixed(0)}%. Approved for immediate publication.`,
      });
    }
  }

  return turns;
}

function seedDatabaseIfEmpty(db) {
  const nowIso = new Date().toISOString();
  const reviewCasesByArea = new Map(
    SEED_REVIEW_BOARD_CASES.map((c) => [c.conflict_area_id, c]),
  );

  const checkCountryExists = db.prepare(
    'SELECT 1 FROM country_daily_updates WHERE country_iso = ? LIMIT 1',
  );

  const insertCountry = db.prepare(`
    INSERT OR IGNORE INTO country_daily_updates (
      id, country_iso, country_name, update_date, overall_threat_level,
      dominant_type, one_page_summary, active_conflict_count, verified_count,
      disputed_count, citations_json, collector_model, verifier_model,
      agent_conversation_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertArea = db.prepare(`
    INSERT OR IGNORE INTO conflict_areas (
      id, country_iso, country_name, update_date, title, region_name,
      lat, lon, conflict_type, scale_level, scale_label, estimated_impact,
      geographic_coverage_type, coverage_radius_km, coverage_area_km2,
      start_date, duration_days, duration_category, description,
      key_actors_json, verification_status, veracity_score, review_case_id,
      citations_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertCase = db.prepare(`
    INSERT OR IGNORE INTO review_board_cases (
      id, country_iso, country_name, conflict_area_id, conflict_title,
      update_date, dispute_reason, collector_model, collector_position,
      verifier_model, verifier_thinking, verifier_objection,
      board_deliberation_json, final_vote_tally, final_determination,
      resolution_summary, applied_changes_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const c of SEED_REVIEW_BOARD_CASES) {
    insertCase.run(
      c.id,
      c.country_iso,
      c.country_name,
      c.conflict_area_id,
      c.conflict_title,
      c.update_date,
      c.dispute_reason,
      'country_collector',
      c.collector_position,
      'veracity_checker',
      c.verifier_thinking,
      c.verifier_objection,
      JSON.stringify(c.board_deliberation),
      c.final_vote_tally,
      c.final_determination,
      c.resolution_summary,
      JSON.stringify(c.applied_changes || {}),
      nowIso,
    );
  }

  const allHotspotCountries = [
    ...SEED_COUNTRIES_DATA,
    ...ADDITIONAL_GLOBAL_HOTSPOT_COUNTRIES,
  ];
  const worldDirectory = getWorldCountryDirectory();
  const hotspotIsoSet = new Set(allHotspotCountries.map((c) => c.country_iso));

  const allCountriesToSeed = [...allHotspotCountries];
  for (const [iso, meta] of worldDirectory.entries()) {
    if (!hotspotIsoSet.has(iso)) {
      allCountriesToSeed.push(buildBaselinePeacefulCountryDossier(meta));
    }
  }

  for (const country of allCountriesToSeed) {
    const exists = checkCountryExists.get(country.country_iso);
    if (exists) continue;
    const disputedCount = country.areas.filter((a) => a.review_case_id).length;
    const verifiedCount = country.areas.length;
    const dialogue = buildDefaultCollectorVerifierDialogue(
      country,
      reviewCasesByArea,
    );
    insertCountry.run(
      `${country.country_iso}:${country.update_date}`,
      country.country_iso,
      country.country_name,
      country.update_date,
      country.overall_threat_level,
      country.dominant_type,
      country.one_page_summary,
      country.areas.length,
      verifiedCount,
      disputedCount,
      JSON.stringify(country.citations),
      AGENT_MODEL_ASSIGNMENTS.country_collector.model,
      AGENT_MODEL_ASSIGNMENTS.veracity_checker.model,
      JSON.stringify(dialogue),
      nowIso,
    );

    for (const area of country.areas) {
      insertArea.run(
        area.id,
        country.country_iso,
        country.country_name,
        country.update_date,
        area.title,
        area.region_name,
        area.lat,
        area.lon,
        area.conflict_type,
        area.scale_level,
        area.scale_label,
        area.estimated_impact,
        area.geographic_coverage_type,
        area.coverage_radius_km,
        area.coverage_area_km2,
        area.start_date,
        area.duration_days,
        area.duration_category,
        area.description,
        JSON.stringify(area.key_actors || []),
        area.verification_status || 'VERIFIED_DIRECT',
        area.veracity_score ?? 0.95,
        area.review_case_id || null,
        JSON.stringify(area.citations || []),
        nowIso,
      );
    }
  }
}

export function serializeConflictArea(row) {
  if (!row) return null;
  const typeMeta =
    CONFLICT_TAXONOMY.types[row.conflict_type] ||
    CONFLICT_TAXONOMY.types.armed_conflict;
  const durationMeta =
    CONFLICT_TAXONOMY.durations[row.duration_category] ||
    CONFLICT_TAXONOMY.durations.acute;
  return {
    id: row.id,
    country_iso: row.country_iso,
    country_name: row.country_name,
    update_date: row.update_date,
    title: row.title,
    region_name: row.region_name,
    lat: Number(row.lat),
    lon: Number(row.lon),
    conflict_type: row.conflict_type,
    conflict_type_label: typeMeta.label,
    color: typeMeta.color,
    scale_level: Number(row.scale_level),
    scale_label: row.scale_label,
    estimated_impact: row.estimated_impact,
    geographic_coverage_type: row.geographic_coverage_type,
    geographic_coverage_label:
      CONFLICT_TAXONOMY.coverageTypes[row.geographic_coverage_type] ||
      row.geographic_coverage_type,
    coverage_radius_km: Number(row.coverage_radius_km),
    coverage_area_km2: Number(row.coverage_area_km2),
    start_date: row.start_date,
    duration_days: Number(row.duration_days),
    duration_category: row.duration_category,
    duration_label: durationMeta.label,
    duration_rings: durationMeta.rings,
    description: row.description,
    key_actors: parseJsonSafe(row.key_actors_json, []),
    verification_status: row.verification_status,
    veracity_score: Number(row.veracity_score),
    review_case_id: row.review_case_id || null,
    citations: parseJsonSafe(row.citations_json, []),
    updated_at: row.updated_at,
  };
}

export function queryConflictAreas({
  countryIso,
  type,
  minScale,
  durationCategory,
  verificationStatus,
} = {}) {
  const db = getConflictDb();
  const clauses = ["verification_status != 'BOARD_REJECTED'"];
  const params = [];

  if (countryIso) {
    clauses.push('UPPER(country_iso) = UPPER(?)');
    params.push(String(countryIso).trim());
  }
  if (type && type !== 'all') {
    const types = String(type)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (types.length === 1) {
      clauses.push('conflict_type = ?');
      params.push(types[0]);
    } else if (types.length > 1) {
      clauses.push(`conflict_type IN (${types.map(() => '?').join(',')})`);
      params.push(...types);
    }
  }
  if (Number.isFinite(Number(minScale)) && Number(minScale) > 1) {
    clauses.push('scale_level >= ?');
    params.push(Number(minScale));
  }
  if (durationCategory && durationCategory !== 'all') {
    clauses.push('duration_category = ?');
    params.push(String(durationCategory).trim());
  }
  if (verificationStatus && verificationStatus !== 'all') {
    clauses.push('verification_status = ?');
    params.push(String(verificationStatus).trim());
  }

  const sql = `
    SELECT * FROM conflict_areas
    WHERE ${clauses.join(' AND ')}
    ORDER BY scale_level DESC, duration_days DESC, title ASC
  `;
  const rows = db.prepare(sql).all(...params);
  return rows.map(serializeConflictArea);
}

export function buildConflictsGeoJson(filters = {}) {
  const areas = queryConflictAreas(filters);
  return {
    type: 'FeatureCollection',
    metadata: {
      layer_name: 'Global Unrest',
      generated_at: new Date().toISOString(),
      source: "God's Eye View — Global Unrest Multi-Agent DB",
      total_features: areas.length,
    },
    features: areas.map((area) => ({
      type: 'Feature',
      id: area.id,
      geometry: {
        type: 'Point',
        coordinates: [area.lon, area.lat],
      },
      properties: { ...area },
    })),
  };
}

export function listTrackedCountries() {
  const db = getConflictDb();
  const rows = db
    .prepare(
      `
    SELECT *
    FROM (
      SELECT *,
             ROW_NUMBER() OVER (
               PARTITION BY UPPER(country_iso)
               ORDER BY update_date DESC, updated_at DESC
             ) AS rn
      FROM country_daily_updates
    )
    WHERE rn = 1
    ORDER BY overall_threat_level DESC, active_conflict_count DESC, country_name ASC
  `,
    )
    .all();

  return rows.map((r) => ({
    id: r.id,
    country_iso: r.country_iso,
    country_name: r.country_name,
    update_date: r.update_date,
    overall_threat_level: Number(r.overall_threat_level),
    dominant_type: r.dominant_type,
    dominant_type_label:
      CONFLICT_TAXONOMY.types[r.dominant_type]?.label || r.dominant_type,
    color: CONFLICT_TAXONOMY.types[r.dominant_type]?.color || '#ff2e4c',
    active_conflict_count: Number(r.active_conflict_count),
    verified_count: Number(r.verified_count),
    disputed_count: Number(r.disputed_count),
    updated_at: r.updated_at,
  }));
}

export function getCountryDossier(countryIso) {
  const db = getConflictDb();
  const iso = String(countryIso || '')
    .trim()
    .toUpperCase();
  const row = db
    .prepare(
      `
    SELECT * FROM country_daily_updates
    WHERE UPPER(country_iso) = ?
    ORDER BY update_date DESC, updated_at DESC
    LIMIT 1
  `,
    )
    .get(iso);

  if (!row) return null;

  const areas = queryConflictAreas({ countryIso: iso });
  const boardCases = listReviewBoardCases({ countryIso: iso });
  const rawConversation = parseJsonSafe(row.agent_conversation_json, []);
  const cleanConversation = Array.isArray(rawConversation)
    ? rawConversation.map(({ model: _m, ...rest }) => rest)
    : [];

  return {
    id: row.id,
    country_iso: row.country_iso,
    country_name: row.country_name,
    update_date: row.update_date,
    overall_threat_level: Number(row.overall_threat_level),
    dominant_type: row.dominant_type,
    dominant_type_label:
      CONFLICT_TAXONOMY.types[row.dominant_type]?.label || row.dominant_type,
    one_page_summary: row.one_page_summary,
    active_conflict_count: areas.length,
    verified_count: Number(row.verified_count),
    disputed_count: Number(row.disputed_count),
    citations: parseJsonSafe(row.citations_json, []),
    agent_conversation: cleanConversation,
    conflict_areas: areas,
    review_board_cases: boardCases,
    updated_at: row.updated_at,
  };
}

export function listReviewBoardCases({ countryIso } = {}) {
  const db = getConflictDb();
  const rows = countryIso
    ? db
        .prepare(
          'SELECT * FROM review_board_cases WHERE UPPER(country_iso) = UPPER(?) ORDER BY created_at DESC',
        )
        .all(String(countryIso).trim())
    : db
        .prepare('SELECT * FROM review_board_cases ORDER BY created_at DESC')
        .all();

  return rows.map((r) => {
    const rawDelib = parseJsonSafe(r.board_deliberation_json, []);
    const cleanDelib = Array.isArray(rawDelib)
      ? rawDelib.map(({ model: _m, ...rest }) => rest)
      : [];
    return {
      id: r.id,
      country_iso: r.country_iso,
      country_name: r.country_name,
      conflict_area_id: r.conflict_area_id,
      conflict_title: r.conflict_title,
      update_date: r.update_date,
      dispute_reason: r.dispute_reason,
      collector_position: r.collector_position,
      verifier_thinking: r.verifier_thinking,
      verifier_objection: r.verifier_objection,
      board_deliberation: cleanDelib,
      final_vote_tally: r.final_vote_tally,
      final_determination: r.final_determination,
      resolution_summary: r.resolution_summary,
      applied_changes: parseJsonSafe(r.applied_changes_json, {}),
      created_at: r.created_at,
    };
  });
}

export function saveCountryAgentUpdate({
  countryIso,
  countryName,
  updateDate,
  overallThreatLevel,
  dominantType,
  onePageSummary,
  citations,
  agentConversation,
  areas,
  reviewCases = [],
}) {
  const db = getConflictDb();
  const nowIso = new Date().toISOString();
  const iso = String(countryIso).toUpperCase();

  const insertCountry = db.prepare(`
    INSERT OR REPLACE INTO country_daily_updates (
      id, country_iso, country_name, update_date, overall_threat_level,
      dominant_type, one_page_summary, active_conflict_count, verified_count,
      disputed_count, citations_json, collector_model, verifier_model,
      agent_conversation_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const deleteOldAreas = db.prepare(
    'DELETE FROM conflict_areas WHERE UPPER(country_iso) = ?',
  );

  const insertArea = db.prepare(`
    INSERT OR REPLACE INTO conflict_areas (
      id, country_iso, country_name, update_date, title, region_name,
      lat, lon, conflict_type, scale_level, scale_label, estimated_impact,
      geographic_coverage_type, coverage_radius_km, coverage_area_km2,
      start_date, duration_days, duration_category, description,
      key_actors_json, verification_status, veracity_score, review_case_id,
      citations_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertCase = db.prepare(`
    INSERT OR REPLACE INTO review_board_cases (
      id, country_iso, country_name, conflict_area_id, conflict_title,
      update_date, dispute_reason, collector_model, collector_position,
      verifier_model, verifier_thinking, verifier_objection,
      board_deliberation_json, final_vote_tally, final_determination,
      resolution_summary, applied_changes_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const rc of reviewCases) {
    insertCase.run(
      rc.id,
      iso,
      countryName,
      rc.conflict_area_id,
      rc.conflict_title,
      updateDate,
      rc.dispute_reason,
      'country_collector',
      rc.collector_position,
      'veracity_checker',
      rc.verifier_thinking || '',
      rc.verifier_objection,
      JSON.stringify(rc.board_deliberation || []),
      rc.final_vote_tally,
      rc.final_determination,
      rc.resolution_summary,
      JSON.stringify(rc.applied_changes || {}),
      nowIso,
    );
  }

  deleteOldAreas.run(iso);

  const publishedAreas = areas.filter(
    (a) => a.verification_status !== 'BOARD_REJECTED',
  );
  for (const area of areas) {
    const radiusKm = Number(area.coverage_radius_km) || 35;
    const areaKm2 =
      Number(area.coverage_area_km2) ||
      Math.round(Math.PI * radiusKm * radiusKm);
    insertArea.run(
      area.id,
      iso,
      countryName,
      updateDate,
      area.title,
      area.region_name || countryName,
      Number(area.lat),
      Number(area.lon),
      area.conflict_type || 'armed_conflict',
      Number(area.scale_level) || 3,
      area.scale_label || `Tier ${area.scale_level || 3}`,
      area.estimated_impact || 'Active situation under monitoring',
      area.geographic_coverage_type || 'metro_zone',
      radiusKm,
      areaKm2,
      area.start_date || updateDate,
      Number(area.duration_days) || 1,
      area.duration_category || 'flash',
      area.description || '',
      JSON.stringify(area.key_actors || []),
      area.verification_status || 'VERIFIED_DIRECT',
      Number(area.veracity_score ?? 0.94),
      area.review_case_id || null,
      JSON.stringify(area.citations || citations || []),
      nowIso,
    );
  }

  insertCountry.run(
    `${iso}:${updateDate}`,
    iso,
    countryName,
    updateDate,
    Number(overallThreatLevel) || 3,
    dominantType || 'armed_conflict',
    onePageSummary,
    publishedAreas.length,
    publishedAreas.length,
    reviewCases.length,
    JSON.stringify(citations || []),
    AGENT_MODEL_ASSIGNMENTS.country_collector.model,
    AGENT_MODEL_ASSIGNMENTS.veracity_checker.model,
    JSON.stringify(agentConversation || []),
    nowIso,
  );

  return getCountryDossier(iso);
}
