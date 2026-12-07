import { AGENT_MODEL_ASSIGNMENTS, checkOllamaHealth } from './models.js';
import { CONFLICT_TAXONOMY } from './seedData.js';
import {
  buildConflictsGeoJson,
  getConflictDb,
  getCountryDossier,
  listReviewBoardCases,
  listTrackedCountries,
  queryConflictAreas,
} from './db.js';
import {
  buildFullPortableBundle,
  buildGroundClampedKml,
  buildPolygonEnrichedGeoJson,
  exportDailyConflictBatchToDisk,
} from './exporter.js';
import { runCountryDailyAgentPipeline } from './pipeline.js';

function isAuthorizedWriteRequest(req) {
  const adminKey = process.env.CONFLICT_ADMIN_API_KEY;
  if (adminKey) {
    const authHeader = String(req.headers?.authorization || '');
    const apiKeyHeader = String(req.headers?.['x-api-key'] || '');
    return authHeader === `Bearer ${adminKey}` || apiKeyHeader === adminKey;
  }
  // When no CONFLICT_ADMIN_API_KEY is configured, allow direct local loopback
  // requests while blocking remote tunnel/forwarded POST requests.
  const forwarded = req.headers?.['x-forwarded-for'];
  if (forwarded) return false;
  const remoteAddr = String(req.socket?.remoteAddress || '');
  return (
    remoteAddr === '127.0.0.1' ||
    remoteAddr === '::1' ||
    remoteAddr === '::ffff:127.0.0.1'
  );
}

const _agentRuntimeState = {
  scheduleIntervalHours: 24,
  nextScheduledRunAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
  lastRunAt: '2026-10-23T06:00:00Z',
  activeRun: null,
  recentRuns: [],
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload, null, 2));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export function conflictIntelligencePlugin() {
  // Ensure SQLite DB, baseline seed, and static daily batch files are initialized on server start
  getConflictDb();
  try {
    exportDailyConflictBatchToDisk();
  } catch {
    /* ignore initial export error */
  }

  // Background daily scheduler: checks every 30 minutes for any country whose
  // `update_date` is older than today (YYYY-MM-DD) and sequentially updates one
  // country at a time so local Ollama GPU inference never collides.
  let _schedulerTimer = null;
  function startDailyCountrySweepScheduler() {
    if (_schedulerTimer) return;
    _schedulerTimer = setInterval(async () => {
      if (_agentRuntimeState.activeRun) return;
      try {
        const today = new Date().toISOString().slice(0, 10);
        const countries = listTrackedCountries();
        const stale = countries
          .filter((c) => c.update_date < today)
          .sort((a, b) => a.update_date.localeCompare(b.update_date))[0];
        if (!stale) return;

        const runId = `auto-${stale.country_iso.toLowerCase()}-${Date.now().toString(36)}`;
        _agentRuntimeState.activeRun = {
          runId,
          countryIso: stale.country_iso,
          startedAt: new Date().toISOString(),
          stage: 'scheduled_daily_sweep',
          message: `Daily auto-update running for ${stale.country_name} (${stale.country_iso})...`,
        };
        const result = await runCountryDailyAgentPipeline({
          countryIso: stale.country_iso,
          countryName: stale.country_name,
          forceBoardReview: false,
          onProgress: (p) => {
            if (_agentRuntimeState.activeRun) {
              _agentRuntimeState.activeRun.stage = p.stage;
              _agentRuntimeState.activeRun.message = p.message;
              _agentRuntimeState.activeRun.model = p.model || null;
            }
          },
        });
        try {
          exportDailyConflictBatchToDisk();
        } catch {
          /* ignore batch export error */
        }
        const completedAt = new Date().toISOString();
        _agentRuntimeState.lastRunAt = completedAt;
        _agentRuntimeState.nextScheduledRunAt = new Date(
          Date.now() + 24 * 3600_000,
        ).toISOString();
        _agentRuntimeState.recentRuns.unshift({
          runId,
          countryIso: stale.country_iso,
          countryName: result.dossier?.country_name || stale.country_name,
          completedAt,
          areasCount: result.dossier?.conflict_areas?.length || 0,
          boardCasesCount: result.newReviewCases?.length || 0,
        });
        if (_agentRuntimeState.recentRuns.length > 20) {
          _agentRuntimeState.recentRuns.length = 20;
        }
      } catch {
        /* ignore transient scheduler error */
      } finally {
        _agentRuntimeState.activeRun = null;
      }
    }, 30 * 60_000);
    _schedulerTimer.unref?.();
  }
  startDailyCountrySweepScheduler();

  const install = (server) => {
    server.middlewares.use(async (req, res, next) => {
      const rawUrl = String(req.url || '');
      const parsed = new URL(rawUrl, 'http://localhost');
      const pathname = parsed.pathname.replace(/\/+$/, '') || '/';

      if (!pathname.startsWith('/api/conflicts')) {
        return next();
      }

      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers':
            'Content-Type, Authorization, X-API-Key',
        });
        res.end();
        return;
      }

      try {
        // 1. GET /api/conflicts/models
        if (pathname === '/api/conflicts/models' && req.method === 'GET') {
          const ollama = await checkOllamaHealth();
          sendJson(res, 200, {
            status: 'ok',
            ollama,
            assignments: AGENT_MODEL_ASSIGNMENTS,
          });
          return;
        }

        // 2. GET /api/conflicts/taxonomy
        if (pathname === '/api/conflicts/taxonomy' && req.method === 'GET') {
          sendJson(res, 200, {
            status: 'ok',
            taxonomy: CONFLICT_TAXONOMY,
          });
          return;
        }

        // 3. GET /api/conflicts/geojson (supports ?polygons=true for geodesic footprints)
        if (pathname === '/api/conflicts/geojson' && req.method === 'GET') {
          const usePolygons = parsed.searchParams.get('polygons') !== 'false';
          const geojson = usePolygons
            ? buildPolygonEnrichedGeoJson({
                countryIso: parsed.searchParams.get('country'),
                type: parsed.searchParams.get('type'),
                minScale: parsed.searchParams.get('minScale'),
                durationCategory: parsed.searchParams.get('duration'),
              })
            : buildConflictsGeoJson({
                countryIso: parsed.searchParams.get('country'),
                type: parsed.searchParams.get('type'),
                minScale: parsed.searchParams.get('minScale'),
                durationCategory: parsed.searchParams.get('duration'),
              });
          sendJson(res, 200, geojson);
          return;
        }

        // 3b. Daily Batch Feed Download & Export Endpoints
        if (
          pathname === '/api/conflicts/batch/bundle.json' &&
          req.method === 'GET'
        ) {
          sendJson(res, 200, buildFullPortableBundle());
          return;
        }
        if (
          pathname === '/api/conflicts/batch/conflicts.geojson' &&
          req.method === 'GET'
        ) {
          sendJson(res, 200, buildPolygonEnrichedGeoJson());
          return;
        }
        if (
          pathname === '/api/conflicts/batch/conflicts.kml' &&
          req.method === 'GET'
        ) {
          const kml = buildGroundClampedKml();
          res.writeHead(200, {
            'Content-Type':
              'application/vnd.google-earth.kml+xml; charset=utf-8',
            'Content-Disposition': 'attachment; filename="global-unrest.kml"',
            'Access-Control-Allow-Origin': '*',
          });
          res.end(kml);
          return;
        }
        if (
          pathname === '/api/conflicts/batch/export' &&
          req.method === 'POST'
        ) {
          if (!isAuthorizedWriteRequest(req)) {
            sendJson(res, 403, {
              error:
                'Unauthorized: Batch disk export requires localhost access or CONFLICT_ADMIN_API_KEY.',
            });
            return;
          }
          const exported = exportDailyConflictBatchToDisk();
          sendJson(res, 200, {
            status: 'ok',
            exported,
          });
          return;
        }

        // 4. GET /api/conflicts/countries
        if (pathname === '/api/conflicts/countries' && req.method === 'GET') {
          const countries = listTrackedCountries();
          sendJson(res, 200, {
            status: 'ok',
            count: countries.length,
            countries,
          });
          return;
        }

        // 5. GET /api/conflicts/countries/:iso
        const countryMatch =
          /^\/api\/conflicts\/countries\/([A-Za-z]{2,3})$/.exec(pathname);
        if (countryMatch && req.method === 'GET') {
          const iso = countryMatch[1].toUpperCase();
          const dossier = getCountryDossier(iso);
          if (!dossier) {
            sendJson(res, 404, {
              error: `No daily dossier found for country ISO "${iso}". Trigger a live agent scan via POST /api/conflicts/agents/run.`,
            });
            return;
          }
          sendJson(res, 200, {
            status: 'ok',
            dossier,
          });
          return;
        }

        // 6. GET /api/conflicts/board
        if (pathname === '/api/conflicts/board' && req.method === 'GET') {
          const cases = listReviewBoardCases({
            countryIso: parsed.searchParams.get('country'),
          });
          sendJson(res, 200, {
            status: 'ok',
            count: cases.length,
            cases,
          });
          return;
        }

        // 7. GET /api/conflicts/board/:caseId
        const boardMatch = /^\/api\/conflicts\/board\/([A-Za-z0-9_-]+)$/.exec(
          pathname,
        );
        if (boardMatch && req.method === 'GET') {
          const caseId = boardMatch[1];
          const found = listReviewBoardCases().find((c) => c.id === caseId);
          if (!found) {
            sendJson(res, 404, {
              error: `Review board case "${caseId}" not found`,
            });
            return;
          }
          sendJson(res, 200, { status: 'ok', review_case: found });
          return;
        }

        // 8. GET /api/conflicts/agents/status
        if (
          pathname === '/api/conflicts/agents/status' &&
          req.method === 'GET'
        ) {
          const ollama = await checkOllamaHealth();
          sendJson(res, 200, {
            status: 'ok',
            scheduler: _agentRuntimeState,
            ollama,
            assignments: AGENT_MODEL_ASSIGNMENTS,
          });
          return;
        }

        // 9. POST /api/conflicts/agents/run
        if (pathname === '/api/conflicts/agents/run' && req.method === 'POST') {
          if (!isAuthorizedWriteRequest(req)) {
            sendJson(res, 403, {
              error:
                'Unauthorized: Running local Ollama GPU agents requires localhost access or CONFLICT_ADMIN_API_KEY.',
            });
            return;
          }
          const body = await readJsonBody(req);
          const countryIso = String(body.countryIso || 'FRA')
            .trim()
            .toUpperCase();
          const countryName = body.countryName
            ? String(body.countryName).trim()
            : undefined;
          const forceBoardReview = body.forceBoardReview !== false;

          const runId = `run-${countryIso.toLowerCase()}-${Date.now().toString(36)}`;
          _agentRuntimeState.activeRun = {
            runId,
            countryIso,
            startedAt: new Date().toISOString(),
            stage: 'starting',
            message: `Initializing multi-agent pipeline for ${countryIso}...`,
          };

          try {
            const result = await runCountryDailyAgentPipeline({
              countryIso,
              countryName,
              forceBoardReview,
              onProgress: (p) => {
                if (_agentRuntimeState.activeRun) {
                  _agentRuntimeState.activeRun.stage = p.stage;
                  _agentRuntimeState.activeRun.message = p.message;
                  _agentRuntimeState.activeRun.model = p.model || null;
                }
              },
            });

            // Automatically refresh static daily batch files after each agent run
            try {
              exportDailyConflictBatchToDisk();
            } catch {
              /* ignore static export failure */
            }

            const completedAt = new Date().toISOString();
            _agentRuntimeState.lastRunAt = completedAt;
            _agentRuntimeState.recentRuns.unshift({
              runId,
              countryIso,
              countryName: result.dossier?.country_name || countryIso,
              completedAt,
              areasCount: result.dossier?.conflict_areas?.length || 0,
              boardCasesCount: result.newReviewCases?.length || 0,
            });
            if (_agentRuntimeState.recentRuns.length > 20) {
              _agentRuntimeState.recentRuns.length = 20;
            }
            _agentRuntimeState.activeRun = null;

            sendJson(res, 200, {
              status: 'ok',
              runId,
              dossier: result.dossier,
              new_review_cases: result.newReviewCases,
              conversation_log: result.conversationLog,
            });
          } catch (err) {
            _agentRuntimeState.activeRun = null;
            sendJson(res, 500, {
              error: err?.message || 'Agent pipeline execution failed',
            });
          }
          return;
        }

        // 10. GET /api/conflicts (Root query endpoint)
        if (pathname === '/api/conflicts' && req.method === 'GET') {
          if (parsed.searchParams.get('format') === 'geojson') {
            sendJson(
              res,
              200,
              buildConflictsGeoJson({
                countryIso: parsed.searchParams.get('country'),
                type: parsed.searchParams.get('type'),
                minScale: parsed.searchParams.get('minScale'),
                durationCategory: parsed.searchParams.get('duration'),
              }),
            );
            return;
          }

          const areas = queryConflictAreas({
            countryIso: parsed.searchParams.get('country'),
            type: parsed.searchParams.get('type'),
            minScale: parsed.searchParams.get('minScale'),
            durationCategory: parsed.searchParams.get('duration'),
            verificationStatus: parsed.searchParams.get('status'),
          });
          const countries = listTrackedCountries();
          const boardCases = listReviewBoardCases({
            countryIso: parsed.searchParams.get('country'),
          });

          sendJson(res, 200, {
            status: 'ok',
            layer_name: 'Global Unrest',
            generated_at: new Date().toISOString(),
            total_conflict_areas: areas.length,
            total_tracked_countries: countries.length,
            total_review_board_cases: boardCases.length,
            taxonomy: CONFLICT_TAXONOMY,
            countries,
            conflict_areas: areas,
            review_board_cases: boardCases,
          });
          return;
        }

        sendJson(res, 404, {
          error: `Unknown conflict API endpoint: ${pathname}`,
        });
      } catch (error) {
        sendJson(res, 500, {
          error: error?.message || 'Internal Conflict API error',
        });
      }
    });
  };

  return {
    name: 'conflict-intelligence-api',
    configureServer: install,
    configurePreviewServer: install,
  };
}
