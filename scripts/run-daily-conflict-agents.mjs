#!/usr/bin/env node
/**
 * Daily Multi-Agent Conflict & Turmoil Update Runner CLI.
 *
 * Usage:
 *   node scripts/run-daily-conflict-agents.mjs [ISO3] [--no-force-board]
 * Example:
 *   node scripts/run-daily-conflict-agents.mjs FRA
 */

import { runCountryDailyAgentPipeline } from '../server/conflicts/pipeline.js';
import { listTrackedCountries } from '../server/conflicts/db.js';
import {
  AGENT_MODEL_ASSIGNMENTS,
  checkOllamaHealth,
} from '../server/conflicts/models.js';

const args = process.argv.slice(2);
const targetIso = args.find((a) => !a.startsWith('--'));
const forceBoardReview = !args.includes('--no-force-board');

async function main() {
  console.log('==============================================================');
  console.log("🌐 God's Eye — Global Conflict & Turmoil Multi-Agent Pipeline");
  console.log('==============================================================');
  const ollama = await checkOllamaHealth();
  console.log(
    `Ollama Status: ${ollama.online ? 'ONLINE' : 'OFFLINE'} (${ollama.baseUrl})`,
  );
  console.log('Model Assignments:');
  for (const m of Object.values(AGENT_MODEL_ASSIGNMENTS)) {
    console.log(`  • ${m.roleName}: ${m.model} (${m.parameterSize})`);
  }
  console.log('--------------------------------------------------------------');

  const today = new Date().toISOString().slice(0, 10);
  const tracked = listTrackedCountries();
  const staleSorted = tracked
    .filter((c) => c.update_date < today)
    .sort((a, b) => a.update_date.localeCompare(b.update_date));
  const countriesToRun = targetIso
    ? [{ country_iso: targetIso.toUpperCase() }]
    : (staleSorted.length > 0 ? staleSorted : tracked).slice(0, 3);

  for (const c of countriesToRun) {
    console.log(`\n▶ Starting Daily Agent Pipeline for ${c.country_iso}...`);
    const result = await runCountryDailyAgentPipeline({
      countryIso: c.country_iso,
      countryName: c.country_name,
      forceBoardReview,
      onProgress: (p) => {
        console.log(
          `  [${p.stage.toUpperCase()}] ${p.model ? `(${p.model}) ` : ''}${p.message}`,
        );
      },
    });
    console.log(
      `✓ Updated ${result.dossier.country_name} (${result.dossier.country_iso}): ${result.dossier.conflict_areas.length} verified conflict area(s), ${result.newReviewCases.length} new 3-Agent Review Board ruling(s).`,
    );
  }
}

main().catch((err) => {
  console.error('Fatal error in daily conflict agent runner:', err);
  process.exitCode = 1;
});
