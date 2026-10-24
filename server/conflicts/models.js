/**
 * Local LLM Model Registry & Ollama Client for the Global Conflict & Turmoil System.
 *
 * Explains what local model is used for each agent role and the architectural reasoning.
 */

const OLLAMA_BASE_URL = process.env.OLLAMA_HOST || 'http://localhost:11434';

export const AGENT_MODEL_ASSIGNMENTS = Object.freeze({
  triage: {
    roleId: 'triage',
    roleName: 'News Feed Triage & Deduplication Agent',
    model: 'qwen2.5:1.5b',
    parameterSize: '1.5B (Q4_K_M · ~1.0 GB)',
    capabilities: ['completion', 'tools'],
    reasoning:
      'Ultra-low latency 1.5B model used to rapidly filter, deduplicate, and score incoming daily RSS and GDELT headlines across 190+ countries before invoking heavier extraction models. Keeps memory footprint minimal during high-volume feed scanning.',
  },
  country_collector: {
    roleId: 'country_collector',
    roleName: 'Country Conflict Collector Agent (1 per Country)',
    model: 'qwen2.5:7b',
    parameterSize: '7.6B (Q4_K_M · ~4.7 GB)',
    capabilities: ['completion', 'tools', 'json_schema'],
    reasoning:
      'Strong multilingual comprehension, 32K context window, and reliable structured JSON generation. Ideal for scanning a country’s daily news articles, geocoding specific conflict/protest areas, classifying type/scale/coverage/duration, preserving source citation URLs, and drafting the daily 1-page country executive summary at high throughput.',
  },
  veracity_checker: {
    roleId: 'veracity_checker',
    roleName: 'Veracity-Checking Auditor Agent',
    model: 'deepseek-r1:14b',
    parameterSize: '14.8B (Q4_K_M · ~9.0 GB)',
    capabilities: ['thinking', 'completion', 'tools'],
    reasoning:
      'Dedicated 14.8B chain-of-thought reasoning model (produces explicit <think> verification traces). Pairing a larger 14B reasoning model to audit the 7B Country Collector prevents self-confirmation bias. It cross-examines every claimed conflict area against raw article snippets and URLs to detect hallucinated events, exaggerated scale ratings, or misclassified geographic coverage.',
  },
  review_board_seat_1: {
    roleId: 'review_board_seat_1',
    roleName: 'Review Board Seat 1 — Source & Citation Auditor',
    model: 'llama3.1:8b',
    parameterSize: '8.0B (Q4_K_M · ~4.9 GB)',
    capabilities: ['completion', 'tools'],
    reasoning:
      'Uses Meta’s Llama 3.1 architecture—an entirely separate model family and pretraining lineage from Qwen and DeepSeek—to guarantee genuine cross-architecture independence on the 3-Agent Review Board. Focuses strictly on journalistic corroboration, source diversity, and URL citation validity.',
  },
  review_board_seat_2: {
    roleId: 'review_board_seat_2',
    roleName: 'Review Board Seat 2 — Geospatial, Scale & Taxonomy Specialist',
    model: 'qwen2.5-coder:14b',
    parameterSize: '14.8B (Q4_K_M · ~9.0 GB)',
    capabilities: ['completion', 'tools', 'insert'],
    reasoning:
      'High-precision 14.8B model trained on strict formal rules and quantitative schemas. Evaluates disputed conflict taxonomy (e.g., protest vs. insurgency vs. armed conflict), verifies quantitative scale thresholds (Tier 1–5), and audits geographic coverage radius (km) and duration metrics.',
  },
  review_board_seat_3: {
    roleId: 'review_board_seat_3',
    roleName: 'Review Board Seat 3 — Chief Adjudicator & Board Chair',
    model: 'deepseek-r1:14b',
    parameterSize: '14.8B (Q4_K_M · ~9.0 GB)',
    capabilities: ['thinking', 'completion', 'tools'],
    reasoning:
      'Serves as the presiding chair of the 3-Agent Review Board. Uses explicit multi-step chain-of-thought reasoning to weigh the Country Collector’s filing, the Veracity Checker’s objection, and the independent briefs from Seats 1 and 2 to cast the final vote and synthesize the binding determination (APPROVE, MODIFY, or REJECT).',
  },
});

/**
 * Extract `<think>...</think>` reasoning blocks emitted by DeepSeek-R1
 * and return both the thinking trace and the clean final content.
 */
export function splitThinkingAndContent(rawText = '') {
  const text = String(rawText || '');
  const thinkMatch = /<think>([\s\S]*?)<\/think>/i.exec(text);
  const thinking = thinkMatch ? thinkMatch[1].trim() : '';
  const content = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  return { thinking, content };
}

/**
 * Parse a JSON object or array from an LLM response that may contain
 * markdown code fences or `<think>` blocks.
 */
export function extractJsonFromLlm(rawText = '') {
  const { content } = splitThinkingAndContent(rawText);
  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(content);
  const candidate = fenceMatch ? fenceMatch[1].trim() : content;
  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
      } catch {
        /* fall through */
      }
    }
    return null;
  }
}

/**
 * Check local Ollama daemon availability and installed models.
 */
export async function checkOllamaHealth() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { online: false, baseUrl: OLLAMA_BASE_URL, installedModels: [] };
    }
    const data = await res.json();
    const installedModels = (data.models || []).map((m) => ({
      name: m.name,
      sizeGb: m.size ? +(m.size / 1e9).toFixed(2) : null,
      parameterSize: m.details?.parameter_size || null,
      quantization: m.details?.quantization_level || null,
      family: m.details?.family || null,
      capabilities: m.capabilities || [],
    }));
    return {
      online: true,
      baseUrl: OLLAMA_BASE_URL,
      installedModels,
    };
  } catch (err) {
    return {
      online: false,
      baseUrl: OLLAMA_BASE_URL,
      installedModels: [],
      error: err?.message || 'Ollama unreachable',
    };
  }
}

/**
 * Invoke a local Ollama model with chat messages.
 */
export async function callOllamaChat({
  model,
  messages,
  format = undefined,
  temperature = 0.2,
  timeoutMs = 45000,
}) {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const body = {
      model,
      messages,
      stream: false,
      options: {
        temperature,
        num_predict: 1400,
      },
    };
    if (format === 'json') {
      body.format = 'json';
    }
    const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Ollama HTTP ${res.status}`);
    }
    const payload = await res.json();
    const rawContent = payload?.message?.content || '';
    const { thinking, content } = splitThinkingAndContent(rawContent);
    return {
      ok: true,
      model,
      rawContent,
      thinking: thinking || payload?.message?.thinking || '',
      content,
      durationMs: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      ok: false,
      model,
      rawContent: '',
      thinking: '',
      content: '',
      error: error?.message || 'Ollama call failed',
      durationMs: Date.now() - startedAt,
    };
  } finally {
    clearTimeout(timer);
  }
}
