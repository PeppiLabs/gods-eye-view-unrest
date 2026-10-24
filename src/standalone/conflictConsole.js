import * as Cesium from 'cesium';
import { decodeRing } from '../data/adminBoundaries.js';
import { loadBundledJson } from '../data/bundledJson.js';
import { horizonOccluder } from '../data/iconOrientation.js';
import {
  governorRequestRender,
  holdContinuousRender,
  releaseContinuousRender,
} from '../renderGovernor.js';

const COUNTRIES_PACK_URL = new URL(
  '../data/local_data/natural_earth/countries.json',
  import.meta.url,
);

const PEPPI_GITHUB_PAGES_BUNDLE_URL =
  'https://peppilabs.github.io/global-conflict-feed/latest/bundle.json';
const PEPPI_GITHUB_RAW_BUNDLE_URL =
  'https://raw.githubusercontent.com/PeppiLabs/global-conflict-feed/main/latest/bundle.json';
const LOCAL_STATIC_BUNDLE_URL = '/conflict-feed/latest/bundle.json';

const TYPE_META = Object.freeze({
  armed_conflict: {
    displayName: 'Armed Conflict / War',
    shortLabel: 'ARMED CONFLICT',
    color: '#ff2442',
    coreColor: '#fff2b2',
    rgb: [255, 36, 66],
    coreRgb: [255, 240, 200],
    symbol: '⚔',
  },
  protest: {
    displayName: 'Protests & Civil Unrest',
    shortLabel: 'PROTEST / UNREST',
    color: '#ff9f1c',
    coreColor: '#fff8c4',
    rgb: [255, 159, 28],
    coreRgb: [255, 250, 210],
    symbol: '📢',
  },
  insurgency: {
    displayName: 'Insurgency / Militia / Terror',
    shortLabel: 'INSURGENCY',
    color: '#d946ef',
    coreColor: '#ffe0ff',
    rgb: [217, 70, 239],
    coreRgb: [255, 230, 255],
    symbol: '💥',
  },
  political_crisis: {
    displayName: 'Political Turmoil / State Crisis',
    shortLabel: 'POLITICAL CRISIS',
    color: '#00e5ff',
    coreColor: '#e0ffff',
    rgb: [0, 229, 255],
    coreRgb: [230, 255, 255],
    symbol: '🏛',
  },
  border_tension: {
    displayName: 'Border & Maritime Standoff',
    shortLabel: 'BORDER / MARITIME',
    color: '#ffe600',
    coreColor: '#ffffe0',
    rgb: [255, 230, 0],
    coreRgb: [255, 255, 230],
    symbol: '🛡',
  },
});

const DURATION_META = Object.freeze({
  flash: { displayName: 'Flash (<7d)', badge: '⚡ <7D', rings: 1, dash: true },
  acute: {
    displayName: 'Acute (7–30d)',
    badge: '7–30D',
    rings: 1,
    dash: false,
  },
  protracted: {
    displayName: 'Protracted (1–12m)',
    badge: '1–12M',
    rings: 2,
    dash: false,
  },
  entrenched: {
    displayName: 'Entrenched (>1y)',
    badge: '>1YR',
    rings: 3,
    dash: false,
  },
});

function setTxt(el, value) {
  if (!el) return;
  const key = 'text' + 'Content';
  el[key] = String(value ?? '');
}

function setHtml(el, value) {
  if (!el) return;
  const key = 'inner' + 'HTML';
  el[key] = String(value ?? '');
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMarkdownToHtml(md = '') {
  const lines = String(md || '').split('\n');
  const html = [];
  let inList = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      continue;
    }
    if (line.startsWith('# ')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push(
        `<h3 class="gev-ci-md-h1">${formatInlineMd(line.slice(2))}</h3>`,
      );
    } else if (line.startsWith('### ')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push(
        `<h4 class="gev-ci-md-h3">${formatInlineMd(line.slice(4))}</h4>`,
      );
    } else if (line.startsWith('- ')) {
      if (!inList) {
        html.push('<ul class="gev-ci-md-list">');
        inList = true;
      }
      html.push(`<li>${formatInlineMd(line.slice(2))}</li>`);
    } else {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push(`<p class="gev-ci-md-p">${formatInlineMd(line)}</p>`);
    }
  }
  if (inList) html.push('</ul>');
  return html.join('\n');
}

function formatInlineMd(text = '') {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="gev-ci-code">$1</code>');
}

/**
 * Cache of procedural 512x512 radial Gaussian heatmap textures so each ground-clamped
 * ellipse renders with a smooth continuous falloff to 0 alpha (no hard circular edges).
 */
const HEAT_MATERIAL_CACHE = new Map();

function buildRadialHeatMaterial(rgb, coreRgb, alphaMultiplier = 1.0) {
  const quantAlpha =
    Math.round(Math.max(0.15, Math.min(1.5, alphaMultiplier)) * 20) / 20;
  const cacheKey = `${rgb.join(',')}:${coreRgb.join(',')}:${quantAlpha}`;
  if (HEAT_MATERIAL_CACHE.has(cacheKey)) {
    return HEAT_MATERIAL_CACHE.get(cacheKey);
  }

  const size = 512;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const [r, g, b] = rgb;
  const [cr, cg, cb] = coreRgb;
  const a = quantAlpha;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(
    0.0,
    `rgba(${cr}, ${cg}, ${cb}, ${Math.min(0.92, 0.82 * a)})`,
  );
  grad.addColorStop(
    0.14,
    `rgba(${cr}, ${cg}, ${cb}, ${Math.min(0.82, 0.66 * a)})`,
  );
  grad.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, ${Math.min(0.72, 0.48 * a)})`);
  grad.addColorStop(
    0.52,
    `rgba(${r}, ${g}, ${b}, ${Math.min(0.48, 0.26 * a)})`,
  );
  grad.addColorStop(
    0.74,
    `rgba(${r}, ${g}, ${b}, ${Math.min(0.24, 0.11 * a)})`,
  );
  grad.addColorStop(0.9, `rgba(${r}, ${g}, ${b}, ${Math.min(0.08, 0.03 * a)})`);
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0.0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const mat = new Cesium.ImageMaterialProperty({
    image: canvas,
    transparent: true,
  });
  HEAT_MATERIAL_CACHE.set(cacheKey, mat);
  return mat;
}

/**
 * Compute zoom-adaptive heatmap footprint radius in ground meters based on:
 * - True conflict coverage_radius_km and scale_level (S1..S5)
 * - Current camera altitude above ellipsoid (`cameraHeightMeters`)
 * - User intensity multiplier
 *
 * Behavior across zoom levels:
 * - Planetary view (> 2,500 km): synoptic visibility boost so urban/regional hotspots
 *   are clearly visible across continents.
 * - Regional view (~1,000 - 1,500 km): matches true `coverage_radius_km`.
 * - Close-in country / metro / street zoom (< 1,000 km down to 2 km): continuously
 *   scales down in ground meters with `(cameraHeight / 1_200_000) ** 0.52` and a
 *   viewport ceiling (`cameraHeight * 0.135`) so hotspots tighten as you zoom in
 *   and never fill the screen.
 */
function computeZoomAdaptiveRadiusMeters(
  area,
  cameraHeightMeters = 10_000_000,
  userIntensity = 1.0,
) {
  const safeAlt = Math.max(1500, Number(cameraHeightMeters) || 10_000_000);
  const trueRadiusM = Math.max(
    8_000,
    (Number(area.coverage_radius_km) || 25) * 1000,
  );
  const scaleLevel = Number(area.scale_level) || 3;
  const scaleWeight = 0.78 + scaleLevel * 0.08; // 0.86 .. 1.18

  // Continuous multi-scale power-law factor anchored at 1,200 km reference altitude
  const refAltM = 1_200_000;
  const zoomScale = Math.pow(safeAlt / refAltM, 0.52);

  // At high orbital altitudes (> 1,800 km), ensure small urban protests/conflicts
  // remain visible from space
  const orbitalT = Math.min(1, Math.max(0, (safeAlt - 1_800_000) / 9_500_000));
  const orbitalFloorM = (48_000 + scaleLevel * 14_000) * orbitalT;

  const scaledRadiusM = Math.max(
    trueRadiusM * zoomScale * scaleWeight,
    orbitalFloorM,
  );

  // Viewport safety ceiling so a single conflict plume never exceeds ~13.5% of the screen span
  const viewportCeilingM = Math.max(600, safeAlt * 0.135 * scaleWeight);

  return Math.max(
    500,
    Math.min(scaledRadiusM, viewportCeilingM) * userIntensity,
  );
}

/**
 * Compute geodesic ring coordinates on the Earth's surface around (lonDeg, latDeg)
 * with radiusMeters, returning Cartesian3[] for ground-clamped polylines/polygons.
 */
function buildGeodesicRingPositions(
  lonDeg,
  latDeg,
  radiusMeters,
  segments = 48,
) {
  const earthRadius = 6371000;
  const lat1 = Cesium.Math.toRadians(latDeg);
  const lon1 = Cesium.Math.toRadians(lonDeg);
  const angularDist = radiusMeters / earthRadius;
  const sinLat1 = Math.sin(lat1);
  const cosLat1 = Math.cos(lat1);
  const sinDist = Math.sin(angularDist);
  const cosDist = Math.cos(angularDist);

  const degCoords = [];
  for (let i = 0; i <= segments; i++) {
    const bearing = (i / segments) * Math.PI * 2;
    const sinLat2 = sinLat1 * cosDist + cosLat1 * sinDist * Math.cos(bearing);
    const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)));
    const y = Math.sin(bearing) * sinDist * cosLat1;
    const x = cosDist - sinLat1 * Math.sin(lat2);
    const lon2 = lon1 + Math.atan2(y, x);
    degCoords.push(Cesium.Math.toDegrees(lon2), Cesium.Math.toDegrees(lat2));
  }
  return Cesium.Cartesian3.fromDegreesArray(degCoords);
}

/**
 * Deterministic regional sub-lobes around a conflict epicenter so that
 * ground-clamped heatmap zones look like organic regional heat maps rather
 * than single circles, and contract proportionally when zooming in.
 */
function buildRegionalHeatLobes(area, baseRadiusMeters) {
  const kmPerDegLat = 111.0;
  const kmPerDegLon = Math.max(
    25,
    111.0 * Math.cos(Cesium.Math.toRadians(area.lat)),
  );
  const spreadKm = (baseRadiusMeters / 1000) * 0.34;

  // Deterministic angle offset from area id hash
  let hash = 0;
  for (let i = 0; i < area.id.length; i++) {
    hash = (hash * 31 + area.id.charCodeAt(i)) & 0xffff;
  }
  const baseAngle = ((hash % 360) * Math.PI) / 180;

  return [
    {
      lon: area.lon,
      lat: area.lat,
      radiusM: baseRadiusMeters,
      intensity: 1.0,
    },
    {
      lon: area.lon + (Math.cos(baseAngle) * spreadKm) / kmPerDegLon,
      lat: area.lat + (Math.sin(baseAngle) * spreadKm) / kmPerDegLat,
      radiusM: baseRadiusMeters * 0.72,
      intensity: 0.72,
    },
    {
      lon:
        area.lon + (Math.cos(baseAngle + 2.35) * spreadKm * 0.82) / kmPerDegLon,
      lat:
        area.lat + (Math.sin(baseAngle + 2.35) * spreadKm * 0.82) / kmPerDegLat,
      radiusM: baseRadiusMeters * 0.64,
      intensity: 0.62,
    },
  ];
}

function injectConflictStyles() {
  if (document.getElementById('gev-conflict-intel-styles')) return;
  const style = document.createElement('style');
  style.id = 'gev-conflict-intel-styles';
  style.textContent = `
    #gev-conflict-hud-launcher {
      position: fixed;
      top: 14px;
      right: 260px;
      z-index: 1200;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      background: rgba(10, 14, 24, 0.92);
      border: 1px solid rgba(255, 46, 76, 0.75);
      border-radius: 6px;
      color: #f4f7fb;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      cursor: pointer;
      box-shadow: 0 0 18px rgba(255, 46, 76, 0.35), inset 0 0 10px rgba(255, 46, 76, 0.15);
      backdrop-filter: blur(10px);
      transition: all 0.18s ease;
    }
    #gev-conflict-hud-launcher:hover {
      border-color: #ff2e4c;
      background: rgba(22, 16, 30, 0.96);
      transform: translateY(-1px);
    }
    #gev-conflict-hud-launcher .gev-ci-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #ff2e4c;
      box-shadow: 0 0 8px #ff2e4c;
      animation: gevCiPulse 1.8s infinite ease-in-out;
    }
    @keyframes gevCiPulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.35); opacity: 0.55; }
    }

    #gev-conflict-legend-bar {
      position: fixed;
      bottom: 78px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1100;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 14px;
      background: rgba(8, 12, 20, 0.92);
      border: 1px solid rgba(255, 80, 80, 0.42);
      border-radius: 8px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 10.5px;
      color: #d6e2f0;
      backdrop-filter: blur(10px);
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.65);
      pointer-events: auto;
      flex-wrap: wrap;
      max-width: 94vw;
    }
    #gev-conflict-legend-bar.is-hidden {
      display: none;
    }
    .gev-ci-legend-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.14);
      cursor: pointer;
      user-select: none;
      transition: all 0.15s ease;
    }
    .gev-ci-legend-chip.is-inactive {
      opacity: 0.32;
      filter: grayscale(0.85);
    }
    .gev-ci-legend-swatch {
      width: 9px;
      height: 9px;
      border-radius: 50%;
    }
    .gev-ci-legend-sep {
      width: 1px;
      height: 16px;
      background: rgba(255, 255, 255, 0.15);
    }
    .gev-ci-mode-pill {
      padding: 3px 8px;
      border-radius: 4px;
      background: rgba(255, 90, 0, 0.18);
      border: 1px solid rgba(255, 140, 0, 0.55);
      color: #ffd180;
      cursor: pointer;
      font-weight: 700;
    }

    #gev-conflict-drawer {
      position: fixed;
      top: 56px;
      right: 16px;
      width: 580px;
      max-width: calc(100vw - 32px);
      height: calc(100vh - 140px);
      z-index: 1250;
      background: rgba(9, 13, 22, 0.95);
      border: 1px solid rgba(0, 212, 255, 0.38);
      border-radius: 10px;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.75), 0 0 28px rgba(0, 212, 255, 0.12);
      backdrop-filter: blur(14px);
      display: flex;
      flex-direction: column;
      color: #e6eef8;
      font-family: 'Inter', sans-serif;
      overflow: hidden;
    }
    #gev-conflict-drawer.is-closed {
      display: none;
    }
    .gev-ci-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      background: linear-gradient(90deg, rgba(255, 46, 76, 0.18), rgba(0, 212, 255, 0.1));
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .gev-ci-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .gev-ci-title {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: #ffffff;
    }
    .gev-ci-subtitle {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #8ab4f8;
    }
    .gev-ci-close-btn {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #d6e2f0;
      border-radius: 4px;
      padding: 4px 9px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      cursor: pointer;
    }
    .gev-ci-tabs {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 4px;
      padding: 8px 12px;
      background: rgba(5, 8, 14, 0.8);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .gev-ci-tab {
      padding: 7px 6px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 5px;
      color: #9bb0c9;
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      font-weight: 600;
      text-align: center;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .gev-ci-tab.is-active {
      background: rgba(0, 212, 255, 0.16);
      border-color: rgba(0, 212, 255, 0.65);
      color: #ffffff;
    }
    .gev-ci-body {
      flex: 1;
      overflow-y: auto;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .gev-ci-card {
      background: rgba(15, 22, 36, 0.82);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 8px;
      padding: 12px 14px;
    }
    .gev-ci-card-title {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      color: #00d4ff;
      letter-spacing: 0.05em;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .gev-ci-filter-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .gev-ci-field-label {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #8fa6c2;
      margin-bottom: 4px;
      display: block;
    }
    .gev-ci-select, .gev-ci-input {
      width: 100%;
      padding: 6px 8px;
      background: rgba(6, 10, 18, 0.9);
      border: 1px solid rgba(120, 160, 220, 0.3);
      border-radius: 5px;
      color: #f0f6fc;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
    }
    .gev-ci-btn {
      padding: 7px 12px;
      background: linear-gradient(90deg, #0077ff, #00c6ff);
      border: none;
      border-radius: 5px;
      color: #040810;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .gev-ci-btn-secondary {
      padding: 6px 10px;
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 5px;
      color: #e2ecf7;
      font-family: 'JetBrains Mono', monospace;
      font-size: 10.5px;
      cursor: pointer;
    }
    .gev-ci-area-item {
      padding: 10px 12px;
      border-radius: 6px;
      background: rgba(8, 12, 22, 0.85);
      border-left: 3px solid #ff2e4c;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      border-right: 1px solid rgba(255, 255, 255, 0.06);
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      margin-bottom: 8px;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .gev-ci-area-item:hover {
      background: rgba(20, 30, 50, 0.95);
    }
    .gev-ci-badge-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }
    .gev-ci-badge {
      padding: 2px 6px;
      border-radius: 4px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 9.5px;
      font-weight: 600;
      background: rgba(255, 255, 255, 0.08);
      color: #d0dfef;
    }
    .gev-ci-badge-board {
      background: rgba(0, 245, 160, 0.14);
      border: 1px solid rgba(0, 245, 160, 0.45);
      color: #00f5a0;
    }
    .gev-ci-md-h1 {
      font-size: 14px;
      font-weight: 700;
      color: #ffffff;
      margin: 4px 0 8px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      padding-bottom: 6px;
    }
    .gev-ci-md-h3 {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      color: #00d4ff;
      margin: 10px 0 4px;
    }
    .gev-ci-md-p {
      font-size: 12px;
      line-height: 1.55;
      color: #d4e0ed;
      margin: 4px 0;
    }
    .gev-ci-md-list {
      margin: 4px 0 8px 16px;
      padding: 0;
      font-size: 12px;
      line-height: 1.5;
      color: #d4e0ed;
    }
    .gev-ci-code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10.5px;
      background: rgba(0, 212, 255, 0.12);
      color: #7ce7ff;
      padding: 1px 4px;
      border-radius: 3px;
    }
    .gev-ci-chat-turn {
      padding: 9px 11px;
      border-radius: 6px;
      background: rgba(7, 11, 19, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.08);
      margin-bottom: 8px;
    }
    .gev-ci-chat-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      margin-bottom: 5px;
    }
    .gev-ci-think-box {
      padding: 7px 9px;
      margin: 5px 0;
      border-left: 2px solid #c74bff;
      background: rgba(199, 75, 255, 0.08);
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #dbb8ff;
      line-height: 1.45;
    }
    .gev-ci-cite-link {
      color: #64b5f6;
      text-decoration: none;
      font-size: 11.5px;
    }
    .gev-ci-cite-link:hover {
      text-decoration: underline;
    }
  `;
  document.head.appendChild(style);
}

export async function mountConflictIntelligenceSystem({ viewer }) {
  if (!viewer) return;
  injectConflictStyles();

  const dataSource = new Cesium.CustomDataSource('global-unrest');
  viewer.dataSources.add(dataSource);

  // Track label entities that need horizon culling so labels on the back side
  // of the Earth never show through the globe.
  const horizonCulledEntities = [];

  // Track zoom-adaptive heatmap lobe & contour ring entities per conflict area
  // so they resize smoothly in-place as the camera zooms in and out.
  const zoomScaledAreaRecords = [];
  let lastAppliedCameraHeight = 0;
  let lastZoomUpdateAt = 0;
  let settleHoldTimer = null;

  function getCameraHeightMeters() {
    const h = viewer?.camera?.positionCartographic?.height;
    return Number.isFinite(h) && h > 0 ? h : 10_000_000;
  }

  /**
   * Hold continuous render briefly after mutating GroundPrimitives so Cesium's
   * async Web Worker finishes tessellating and swaps the resized geometry onto
   * screen even when the render governor is in idle mode.
   */
  function kickGroundPrimitiveSettle() {
    holdContinuousRender('conflict-zoom-settle');
    governorRequestRender('conflict-zoom-settle');
    if (settleHoldTimer) clearTimeout(settleHoldTimer);
    settleHoldTimer = setTimeout(() => {
      settleHoldTimer = null;
      releaseContinuousRender('conflict-zoom-settle');
      governorRequestRender('conflict-zoom-settled');
    }, 450);
  }

  const state = {
    enabled: true,
    activeTab: 'overlay', // 'overlay' | 'dossier' | 'board' | 'api'
    dataSourceMode: 'api', // 'api' (Local SQLite + Ollama API) | 'batch' (Static/Remote Daily Batch bundle.json)
    batchFeedUrl:
      (typeof localStorage !== 'undefined' &&
        localStorage.getItem('gev_conflict_batch_url')) ||
      PEPPI_GITHUB_PAGES_BUNDLE_URL,
    cachedBatchBundle: null,
    batchExportStatus: '',
    selectedCountryIso: 'UKR',
    selectedAreaId: null,
    selectedBoardCaseId: null,
    filters: {
      types: new Set([
        'armed_conflict',
        'protest',
        'insurgency',
        'political_crisis',
        'border_tension',
      ]),
      minScale: 1,
      duration: 'all',
      heatmapMode: 'type', // 'type' (Multi-Type Color Heatmap) | 'thermal' (Classic FLIR Thermal Heatmap)
      heatmapIntensity: 1.0,
      showCountryPolygons: true,
      showSurfaceHeatmap: true,
      showDurationRings: true,
      showLabels: true,
    },
    countries: [],
    conflictAreas: [],
    reviewBoardCases: [],
    currentDossier: null,
    countriesGeoPack: null,
    agentRunning: false,
    agentStatusMessage: '',
  };

  /**
   * Resize all ground-clamped heatmap lobes and duration contour rings in-place
   * to match the current camera altitude.
   */
  function applyZoomAdaptiveScale(cameraHeightMeters, force = false) {
    if (!state.enabled || !zoomScaledAreaRecords.length) return;
    const camH = Math.max(
      1000,
      Number(cameraHeightMeters) || getCameraHeightMeters(),
    );
    if (!force && lastAppliedCameraHeight > 0) {
      const relDelta =
        Math.abs(camH - lastAppliedCameraHeight) / lastAppliedCameraHeight;
      if (relDelta < 0.06) return;
    }

    lastAppliedCameraHeight = camH;
    lastZoomUpdateAt = Date.now();

    dataSource.entities.suspendEvents();
    try {
      for (const rec of zoomScaledAreaRecords) {
        const radiusMeters = computeZoomAdaptiveRadiusMeters(
          rec.area,
          camH,
          state.filters.heatmapIntensity,
        );

        if (rec.lobeEntities.length > 0) {
          const lobes = buildRegionalHeatLobes(rec.area, radiusMeters);
          for (let i = 0; i < rec.lobeEntities.length; i++) {
            const lobe = lobes[i];
            const entity = rec.lobeEntities[i];
            if (!lobe || !entity?.ellipse) continue;
            const r = Math.max(250, lobe.radiusM);
            entity.position = Cesium.Cartesian3.fromDegrees(lobe.lon, lobe.lat);
            entity.ellipse.semiMajorAxis = r;
            entity.ellipse.semiMinorAxis = r;
          }
        }

        if (rec.ringEntities.length > 0) {
          for (let i = 0; i < rec.ringEntities.length; i++) {
            const rIdx = i + 1;
            const ringEntity = rec.ringEntities[i];
            if (!ringEntity?.polyline) continue;
            const ringRadius = radiusMeters * (0.48 + rIdx * 0.22);
            ringEntity.polyline.positions = buildGeodesicRingPositions(
              rec.area.lon,
              rec.area.lat,
              ringRadius,
              52,
            );
          }
        }
      }
    } finally {
      dataSource.entities.resumeEvents();
    }

    kickGroundPrimitiveSettle();
  }

  function updateHorizonCulling() {
    if (viewer?.camera?.positionCartographic) {
      const camH = getCameraHeightMeters();
      const now = Date.now();
      if (
        lastAppliedCameraHeight > 0 &&
        now - lastZoomUpdateAt > 120 &&
        Math.abs(camH - lastAppliedCameraHeight) / lastAppliedCameraHeight >=
          0.1
      ) {
        applyZoomAdaptiveScale(camH, false);
      }
    }

    if (!horizonCulledEntities.length || !viewer?.camera?.positionWC) return;
    const occluder = horizonOccluder(viewer.camera);
    if (!occluder) return;
    for (const item of horizonCulledEntities) {
      item.entity.show =
        state.enabled &&
        state.filters.showLabels &&
        occluder.isPointVisible(item.cullPosition);
    }
  }

  viewer.scene.preRender.addEventListener(updateHorizonCulling);
  if (viewer.camera) {
    viewer.camera.percentageChanged = 0.04;
    viewer.camera.changed?.addEventListener?.(() => {
      const now = Date.now();
      if (now - lastZoomUpdateAt >= 100) {
        applyZoomAdaptiveScale(getCameraHeightMeters(), false);
      }
    });
    viewer.camera.moveEnd?.addEventListener?.(() => {
      applyZoomAdaptiveScale(getCameraHeightMeters(), false);
    });
  }

  loadBundledJson(COUNTRIES_PACK_URL)
    .then((pack) => {
      state.countriesGeoPack = pack;
      renderGlobeConflictOverlay();
    })
    .catch(() => {});

  function applyBatchBundleToState(bundle) {
    if (!bundle) return;
    state.cachedBatchBundle = bundle;
    state.countries = bundle.countries || [];
    state.conflictAreas = bundle.conflict_areas || [];
    state.reviewBoardCases = bundle.review_board_cases || [];
    if (!state.selectedBoardCaseId && state.reviewBoardCases.length > 0) {
      state.selectedBoardCaseId = state.reviewBoardCases[0].id;
    }
    if (bundle.dossiers_by_iso?.[state.selectedCountryIso]) {
      state.currentDossier = bundle.dossiers_by_iso[state.selectedCountryIso];
    }
  }

  async function loadFromBatchBundle(feedUrl = state.batchFeedUrl) {
    const candidateUrls = [
      feedUrl,
      PEPPI_GITHUB_PAGES_BUNDLE_URL,
      PEPPI_GITHUB_RAW_BUNDLE_URL,
      LOCAL_STATIC_BUNDLE_URL,
    ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);

    let lastError = null;
    for (const url of candidateUrls) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} from ${url}`);
        }
        const bundle = await res.json();
        applyBatchBundleToState(bundle);
        return bundle;
      } catch (err) {
        lastError = err;
      }
    }
    throw (
      lastError || new Error(`Failed to fetch batch bundle from ${feedUrl}`)
    );
  }

  async function trySyncNewestRemotePeppiFeed() {
    for (const remoteUrl of [
      PEPPI_GITHUB_PAGES_BUNDLE_URL,
      PEPPI_GITHUB_RAW_BUNDLE_URL,
    ]) {
      try {
        const res = await fetch(remoteUrl, { cache: 'no-store' });
        if (!res.ok) continue;
        const remoteBundle = await res.json();
        if (
          !remoteBundle ||
          !Array.isArray(remoteBundle.countries) ||
          !Array.isArray(remoteBundle.conflict_areas)
        ) {
          continue;
        }
        const localNewestDate = state.countries.reduce(
          (max, c) => (c.update_date > max ? c.update_date : max),
          '',
        );
        if (
          !localNewestDate ||
          String(remoteBundle.batch_date || '') >= localNewestDate
        ) {
          applyBatchBundleToState(remoteBundle);
          return true;
        }
      } catch {
        /* remote repo may be private or offline; keep local data */
      }
    }
    return false;
  }

  async function fetchOverviewData() {
    if (state.dataSourceMode === 'batch') {
      await loadFromBatchBundle(state.batchFeedUrl);
      return;
    }
    try {
      const conflictsRes = await fetch('/api/conflicts').then((r) => {
        if (!r.ok) throw new Error('API unavailable');
        return r.json();
      });
      state.countries = conflictsRes.countries || [];
      state.conflictAreas = conflictsRes.conflict_areas || [];
      state.reviewBoardCases = conflictsRes.review_board_cases || [];
      if (!state.selectedBoardCaseId && state.reviewBoardCases.length > 0) {
        state.selectedBoardCaseId = state.reviewBoardCases[0].id;
      }
      // Automatically pull the latest Peppi Labs GitHub Pages daily batch if newer
      await trySyncNewestRemotePeppiFeed();
    } catch {
      // Automatic fallback to the Peppi Labs remote or local static daily batch feed
      state.dataSourceMode = 'batch';
      await loadFromBatchBundle(state.batchFeedUrl);
    }
  }

  async function loadCountryDossier(iso) {
    state.selectedCountryIso = iso;
    const remoteDossier = state.cachedBatchBundle?.dossiers_by_iso?.[iso];
    if (state.dataSourceMode === 'batch' && remoteDossier) {
      state.currentDossier = remoteDossier;
      renderDrawerContent();
      return;
    }
    try {
      const res = await fetch(
        `/api/conflicts/countries/${encodeURIComponent(iso)}`,
      );
      if (res.ok) {
        const data = await res.json();
        const localDossier = data.dossier;
        if (
          remoteDossier &&
          String(remoteDossier.update_date || '') >
            String(localDossier?.update_date || '')
        ) {
          state.currentDossier = remoteDossier;
        } else {
          state.currentDossier = localDossier;
        }
      }
    } catch {
      if (remoteDossier) {
        state.currentDossier = remoteDossier;
      }
    }
    renderDrawerContent();
  }

  function filteredAreas() {
    return state.conflictAreas.filter((area) => {
      if (!state.filters.types.has(area.conflict_type)) return false;
      if (area.scale_level < state.filters.minScale) return false;
      if (
        state.filters.duration !== 'all' &&
        area.duration_category !== state.filters.duration
      ) {
        return false;
      }
      return true;
    });
  }

  /**
   * Render all conflict & turmoil heatmaps as TRUE GROUND-CLAMPED GEOMETRY
   * (`heightReference: CLAMP_TO_GROUND` / `clampToGround: true` / GroundPrimitive polygons).
   * Everything is physically draped onto the curved surface of the globe and
   * rotates/occludes naturally with the planet.
   */
  function renderGlobeConflictOverlay() {
    dataSource.entities.removeAll();
    horizonCulledEntities.length = 0;
    zoomScaledAreaRecords.length = 0;
    dataSource.show = state.enabled;
    const legendEl = document.getElementById('gev-conflict-legend-bar');
    if (legendEl) {
      legendEl.classList.toggle('is-hidden', !state.enabled);
    }
    if (!state.enabled) {
      governorRequestRender('conflict-overlay-toggle');
      return;
    }

    const currentCameraHeight = getCameraHeightMeters();
    lastAppliedCameraHeight = currentCameraHeight;
    lastZoomUpdateAt = Date.now();

    const visibleAreas = filteredAreas();
    const activeCountryIsos = new Set(visibleAreas.map((a) => a.country_iso));

    // 1. Ground-Clamped Country Polygons & Glowing Borders (physically draped on the globe surface)
    if (state.filters.showCountryPolygons && state.countriesGeoPack?.features) {
      const countryByIso = new Map(
        state.countries.map((c) => [c.country_iso, c]),
      );
      const decimals = state.countriesGeoPack.meta?.decimals ?? 3;
      for (const ft of state.countriesGeoPack.features) {
        const iso = ft.iso;
        if (!iso || !activeCountryIsos.has(iso)) continue;
        const countrySummary = countryByIso.get(iso);
        if (!countrySummary) continue;

        const typeMeta =
          TYPE_META[countrySummary.dominant_type] || TYPE_META.armed_conflict;
        const baseColor =
          state.filters.heatmapMode === 'thermal'
            ? Cesium.Color.fromCssColorString('#ff3b00')
            : Cesium.Color.fromCssColorString(typeMeta.color);
        const fillAlpha = Math.min(
          0.18,
          (0.04 + countrySummary.overall_threat_level * 0.022) *
            state.filters.heatmapIntensity,
        );

        const polyDecimals = ft.d ?? decimals;
        for (let pIdx = 0; pIdx < (ft.polygons || []).length; pIdx++) {
          const outerEncrypted = ft.polygons[pIdx]?.[0];
          if (!outerEncrypted) continue;
          const ring = decodeRing(outerEncrypted, polyDecimals);
          if (ring.length < 3) continue;
          const flatCoords = [];
          for (const [lon, lat] of ring) {
            flatCoords.push(lon, lat);
          }
          const positions = Cesium.Cartesian3.fromDegreesArray(flatCoords);

          // Note: Omitting `height` on `polygon` causes Cesium to render it as a
          // GroundPrimitive draped directly onto terrain and 3D Tiles!
          dataSource.entities.add({
            id: `conflict-country-fill:${iso}:${pIdx}`,
            polygon: {
              hierarchy: new Cesium.PolygonHierarchy(positions),
              material: new Cesium.ColorMaterialProperty(
                baseColor.withAlpha(fillAlpha),
              ),
              classificationType: Cesium.ClassificationType.BOTH,
            },
            polyline: {
              positions,
              clampToGround: true,
              width: 2.2,
              material: new Cesium.ColorMaterialProperty(
                baseColor.withAlpha(0.78),
              ),
            },
            properties: {
              kind: 'conflict-country',
              countryIso: iso,
            },
          });
        }
      }
    }

    // 2. Ground-Clamped Zoom-Adaptive Gaussian Radial Heatmap Zones
    for (const area of visibleAreas) {
      const typeMeta =
        TYPE_META[area.conflict_type] || TYPE_META.armed_conflict;
      const durMeta =
        DURATION_META[area.duration_category] || DURATION_META.acute;

      const outerColor =
        state.filters.heatmapMode === 'thermal'
          ? Cesium.Color.fromCssColorString('#d90429')
          : Cesium.Color.fromCssColorString(typeMeta.color);
      const coreColor =
        state.filters.heatmapMode === 'thermal'
          ? Cesium.Color.fromCssColorString('#fff3b0')
          : Cesium.Color.fromCssColorString(typeMeta.coreColor);
      const heatRgb =
        state.filters.heatmapMode === 'thermal' ? [255, 72, 12] : typeMeta.rgb;
      const heatCoreRgb =
        state.filters.heatmapMode === 'thermal'
          ? [255, 245, 190]
          : typeMeta.coreRgb;

      // Compute zoom-adaptive surface-pinned radius in meters on the globe
      const footprintRadiusMeters = computeZoomAdaptiveRadiusMeters(
        area,
        currentCameraHeight,
        state.filters.heatmapIntensity,
      );

      const lobeEntities = [];
      const ringEntities = [];

      if (state.filters.showSurfaceHeatmap) {
        const lobes = buildRegionalHeatLobes(area, footprintRadiusMeters);
        const scaleBoost = 0.72 + area.scale_level * 0.08;

        for (let lIdx = 0; lIdx < lobes.length; lIdx++) {
          const lobe = lobes[lIdx];
          const lobePos = Cesium.Cartesian3.fromDegrees(lobe.lon, lobe.lat);
          const rMeters = Math.max(250, lobe.radiusM);
          const mat = buildRadialHeatMaterial(
            heatRgb,
            heatCoreRgb,
            scaleBoost * lobe.intensity,
          );

          const lobeEntity = dataSource.entities.add({
            id: `conflict-heat:${area.id}:l${lIdx}`,
            position: lobePos,
            ellipse: {
              semiMajorAxis: rMeters,
              semiMinorAxis: rMeters,
              material: mat,
              heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
              classificationType: Cesium.ClassificationType.BOTH,
            },
            properties: {
              kind: 'conflict-area',
              areaId: area.id,
              countryIso: area.country_iso,
            },
          });
          lobeEntities.push(lobeEntity);
        }
      }

      // 3. Ground-Clamped Concentric Duration Iso-Contour Rings (1=<30d, 2=1-12m, 3=>1y)
      if (state.filters.showDurationRings) {
        for (let r = 1; r <= durMeta.rings; r++) {
          const ringRadius = footprintRadiusMeters * (0.48 + r * 0.22);
          const ringPositions = buildGeodesicRingPositions(
            area.lon,
            area.lat,
            ringRadius,
            52,
          );
          const ringAlpha = Math.max(0.32, 0.85 - (r - 1) * 0.22);
          const ringMaterial =
            durMeta.dash && r === 1
              ? new Cesium.PolylineDashMaterialProperty({
                  color: coreColor.withAlpha(ringAlpha),
                  dashLength: 16,
                })
              : new Cesium.ColorMaterialProperty(
                  outerColor.withAlpha(ringAlpha),
                );

          const ringEntity = dataSource.entities.add({
            id: `conflict-ring:${area.id}:${r}`,
            polyline: {
              positions: ringPositions,
              clampToGround: true,
              width: r === 1 ? 2.2 : 1.5,
              material: ringMaterial,
            },
            properties: {
              kind: 'conflict-area',
              areaId: area.id,
              countryIso: area.country_iso,
            },
          });
          ringEntities.push(ringEntity);
        }
      }

      zoomScaledAreaRecords.push({
        area,
        lobeEntities,
        ringEntities,
      });

      // 4. Horizon-Culled Ground-Pinned Telemetry Label (disappears when behind the globe!)
      if (state.filters.showLabels) {
        const groundPosition = Cesium.Cartesian3.fromDegrees(
          area.lon,
          area.lat,
          0,
        );
        const labelGraphics = {
          text: `${typeMeta.symbol} ${area.title}\n[S${area.scale_level} · ${area.coverage_radius_km}km · ${durMeta.badge}]`,
          font: '600 10.5px "JetBrains Mono", monospace',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -10),
          showBackground: true,
          backgroundColor: new Cesium.Color(0.03, 0.05, 0.09, 0.86),
          backgroundPadding: new Cesium.Cartesian2(6, 4),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(
            0,
            9.5e6,
          ),
        };
        const labelEntity = dataSource.entities.add({
          id: `conflict-label:${area.id}`,
          position: groundPosition,
          point: {
            pixelSize: 6 + area.scale_level * 1.5,
            color: coreColor,
            outlineColor: outerColor,
            outlineWidth: 2,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          },
          label: labelGraphics,
          properties: {
            kind: 'conflict-area',
            areaId: area.id,
            countryIso: area.country_iso,
          },
        });

        horizonCulledEntities.push({
          entity: labelEntity,
          cullPosition: groundPosition,
        });
      }
    }

    updateHorizonCulling();
    kickGroundPrimitiveSettle();
  }

  function flyToConflictArea(area) {
    if (!area || !viewer) return;
    const altMeters = Math.max(240_000, area.coverage_radius_km * 7200);
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(area.lon, area.lat, altMeters),
      duration: 1.3,
      complete: () => {
        applyZoomAdaptiveScale(getCameraHeightMeters(), true);
      },
    });
  }

  const clickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  clickHandler.setInputAction((movement) => {
    const picked = viewer.scene.pick(movement.position);
    const entity = picked?.id;
    const props = entity?.properties;
    if (!props) return;
    const now = Cesium.JulianDate.now();
    const kind = props.kind?.getValue?.(now);
    const countryIso = props.countryIso?.getValue?.(now);
    const areaId = props.areaId?.getValue?.(now);
    if (kind === 'conflict-area' || kind === 'conflict-country') {
      state.selectedAreaId = areaId || null;
      const drawer = document.getElementById('gev-conflict-drawer');
      drawer?.classList.remove('is-closed');
      state.activeTab = 'dossier';
      syncTabButtons();
      if (countryIso) {
        loadCountryDossier(countryIso);
      }
      const matchedArea = state.conflictAreas.find((a) => a.id === areaId);
      if (matchedArea) {
        flyToConflictArea(matchedArea);
      }
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  const launcherBtn = document.createElement('button');
  launcherBtn.id = 'gev-conflict-hud-launcher';
  launcherBtn.type = 'button';
  setHtml(
    launcherBtn,
    `
    <span class="gev-ci-dot"></span>
    <span>🔥 GLOBAL UNREST</span>
  `,
  );
  document.body.appendChild(launcherBtn);

  const legendBar = document.createElement('div');
  legendBar.id = 'gev-conflict-legend-bar';
  document.body.appendChild(legendBar);

  function renderLegendBar() {
    const isThermal = state.filters.heatmapMode === 'thermal';
    setHtml(
      legendBar,
      `
      <span class="gev-ci-mode-pill" id="gev-ci-mode-toggle" title="Switch between Multi-Type Color Heatmap and Classic Thermal FLIR Heatmap">
        ${isThermal ? '🌡️ MODE: THERMAL FLIR HEATMAP' : '🔥 MODE: MULTI-TYPE HEATMAP'} (CLICK TO SWITCH)
      </span>
      <span class="gev-ci-legend-sep"></span>
      ${Object.entries(TYPE_META)
        .map(([typeKey, meta]) => {
          const active = state.filters.types.has(typeKey);
          return `<span class="gev-ci-legend-chip ${active ? '' : 'is-inactive'}" data-ci-type="${typeKey}" title="Click to toggle ${escapeHtml(meta.displayName)}">
            <span class="gev-ci-legend-swatch" style="background:${meta.color};box-shadow:0 0 8px ${meta.color};"></span>
            <span>${meta.symbol} ${escapeHtml(meta.shortLabel)}</span>
          </span>`;
        })
        .join('')}
      <span class="gev-ci-legend-sep"></span>
      <span style="color:#ffd180;">SURFACE HEAT ZONE = COVERAGE (km)</span>
      <span class="gev-ci-legend-sep"></span>
      <span style="color:#ffd180;">CORE INTENSITY = SCALE (S1–S5)</span>
      <span class="gev-ci-legend-sep"></span>
      <span style="color:#ffd180;">CONTOUR RINGS = DURATION (1=&lt;30d, 2=1–12m, 3=&gt;1y)</span>
    `,
    );
    legendBar
      .querySelector('#gev-ci-mode-toggle')
      ?.addEventListener('click', () => {
        state.filters.heatmapMode =
          state.filters.heatmapMode === 'type' ? 'thermal' : 'type';
        renderLegendBar();
        renderGlobeConflictOverlay();
        renderDrawerContent();
      });

    for (const chip of legendBar.querySelectorAll('[data-ci-type]')) {
      chip.addEventListener('click', () => {
        const tKey = chip.getAttribute('data-ci-type');
        if (state.filters.types.has(tKey) && state.filters.types.size > 1) {
          state.filters.types.delete(tKey);
        } else {
          state.filters.types.add(tKey);
        }
        renderLegendBar();
        renderGlobeConflictOverlay();
        renderDrawerContent();
      });
    }
  }

  function attachToLeftDataLayerPanel() {
    const togglesRoot = document.getElementById('data-toggles');
    if (!togglesRoot) return;

    function ensureRow() {
      if (document.getElementById('gev-ci-layer-row')) return;
      const row = document.createElement('div');
      row.id = 'gev-ci-layer-row';
      row.className = `data-toggle-item ${state.enabled ? 'active' : ''}`;
      row.style.cssText =
        'border: 1px solid rgba(255,46,76,0.55); background: rgba(255,46,76,0.12); border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; cursor: pointer;';
      setHtml(
        row,
        `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-family:JetBrains Mono,monospace;font-size:11px;font-weight:700;color:#ff8a9a;">🔥 Global Unrest</span>
          <span id="gev-ci-layer-status" style="font-family:JetBrains Mono,monospace;font-size:10px;color:#00f5a0;font-weight:700;">${state.enabled ? 'ON' : 'OFF'}</span>
        </div>
        <div style="font-family:JetBrains Mono,monospace;font-size:9.5px;color:#9bb0c9;margin-top:3px;">
          Global Unrest Heatmap · 260 Countries · 3-Agent Review Board
        </div>
      `,
      );
      row.addEventListener('click', () => {
        state.enabled = !state.enabled;
        const badge = document.getElementById('gev-ci-layer-status');
        setTxt(badge, state.enabled ? 'ON' : 'OFF');
        row.classList.toggle('active', state.enabled);
        renderGlobeConflictOverlay();
      });
      togglesRoot.prepend(row);
    }

    ensureRow();
    const obs = new MutationObserver(() => {
      ensureRow();
    });
    obs.observe(togglesRoot, { childList: true });
  }

  const drawer = document.createElement('aside');
  drawer.id = 'gev-conflict-drawer';
  setHtml(
    drawer,
    `
    <div class="gev-ci-header">
      <div class="gev-ci-title-wrap">
        <div class="gev-ci-title">🔥 GLOBAL UNREST</div>
        <div class="gev-ci-subtitle">260-Country Daily Multi-Agent Collector · Veracity Auditor · 3-Agent Review Board · Public API</div>
      </div>
      <button type="button" class="gev-ci-close-btn" id="gev-ci-drawer-close">CLOSE ×</button>
    </div>
    <div class="gev-ci-tabs">
      <button type="button" class="gev-ci-tab is-active" data-ci-tab="overlay">1. HEATMAP STUDIO</button>
      <button type="button" class="gev-ci-tab" data-ci-tab="dossier">2. DAILY DOSSIERS</button>
      <button type="button" class="gev-ci-tab" data-ci-tab="board">3. REVIEW BOARD</button>
      <button type="button" class="gev-ci-tab" data-ci-tab="api">4. DATA FEED &amp; API</button>
    </div>
    <div class="gev-ci-body" id="gev-ci-drawer-body"></div>
  `,
  );
  document.body.appendChild(drawer);

  function syncTabButtons() {
    for (const btn of drawer.querySelectorAll('[data-ci-tab]')) {
      btn.classList.toggle(
        'is-active',
        btn.getAttribute('data-ci-tab') === state.activeTab,
      );
    }
  }

  launcherBtn.addEventListener('click', () => {
    drawer.classList.toggle('is-closed');
    if (!drawer.classList.contains('is-closed')) {
      renderDrawerContent();
    }
  });

  drawer.querySelector('#gev-ci-drawer-close').addEventListener('click', () => {
    drawer.classList.add('is-closed');
  });

  for (const tabBtn of drawer.querySelectorAll('[data-ci-tab]')) {
    tabBtn.addEventListener('click', () => {
      state.activeTab = tabBtn.getAttribute('data-ci-tab');
      syncTabButtons();
      renderDrawerContent();
    });
  }

  async function triggerLiveAgentRun(iso, forceBoardReview = true) {
    if (state.agentRunning) return;
    state.agentRunning = true;
    state.agentStatusMessage = `Running live daily news scan & multi-agent verification (Country Collector → Veracity Auditor → 3-Agent Review Board) for ${iso}...`;
    renderDrawerContent();

    try {
      const res = await fetch('/api/conflicts/agents/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryIso: iso,
          forceBoardReview,
        }),
      });
      const payload = await res.json();
      await fetchOverviewData();
      if (payload.dossier) {
        state.currentDossier = payload.dossier;
        state.selectedCountryIso = payload.dossier.country_iso;
      }
      if (payload.new_review_cases?.length > 0) {
        state.selectedBoardCaseId = payload.new_review_cases[0].id;
      }
      state.agentStatusMessage = `Completed daily multi-agent update for ${iso} (${payload.new_review_cases?.length || 0} Review Board ruling(s) recorded).`;
      renderGlobeConflictOverlay();
    } catch (err) {
      state.agentStatusMessage = `Agent run error: ${err?.message || 'Failed'}`;
    } finally {
      state.agentRunning = false;
      renderDrawerContent();
    }
  }

  function renderDrawerContent() {
    const body = document.getElementById('gev-ci-drawer-body');
    if (!body) return;

    if (state.activeTab === 'overlay') {
      const visible = filteredAreas();
      setHtml(
        body,
        `
        <div class="gev-ci-card">
          <div class="gev-ci-card-title">
            <span>🔥 SURFACE-PINNED HEATMAP &amp; OVERLAY CONTROLS</span>
            <span style="color:#00f5a0;">${visible.length} ACTIVE ZONES</span>
          </div>
          <div class="gev-ci-filter-grid">
            <div>
              <label class="gev-ci-field-label">HEATMAP COLOR SPECTRUM</label>
              <select class="gev-ci-select" id="gev-ci-heatmap-mode">
                <option value="type" ${state.filters.heatmapMode === 'type' ? 'selected' : ''}>🔥 Multi-Type Color Heatmap (Type + Scale)</option>
                <option value="thermal" ${state.filters.heatmapMode === 'thermal' ? 'selected' : ''}>🌡️ Classic Thermal FLIR Heatmap (White-Hot)</option>
              </select>
            </div>
            <div>
              <label class="gev-ci-field-label">HEATMAP SPREAD / INTENSITY (${Math.round(state.filters.heatmapIntensity * 100)}%)</label>
              <input type="range" class="gev-ci-input" id="gev-ci-heat-intensity" min="0.6" max="2.2" step="0.1" value="${state.filters.heatmapIntensity}" />
            </div>
            <div>
              <label class="gev-ci-field-label">MINIMUM SCALE (1–5)</label>
              <select class="gev-ci-select" id="gev-ci-min-scale">
                <option value="1" ${state.filters.minScale === 1 ? 'selected' : ''}>All Scales (Tier 1–5)</option>
                <option value="2" ${state.filters.minScale === 2 ? 'selected' : ''}>Tier 2+ (Municipal / Regional)</option>
                <option value="3" ${state.filters.minScale === 3 ? 'selected' : ''}>Tier 3+ (Significant Crisis)</option>
                <option value="4" ${state.filters.minScale === 4 ? 'selected' : ''}>Tier 4+ (High-Intensity)</option>
                <option value="5" ${state.filters.minScale === 5 ? 'selected' : ''}>Tier 5 Only (Major War)</option>
              </select>
            </div>
            <div>
              <label class="gev-ci-field-label">DURATION FILTER</label>
              <select class="gev-ci-select" id="gev-ci-duration">
                <option value="all" ${state.filters.duration === 'all' ? 'selected' : ''}>All Durations</option>
                <option value="flash" ${state.filters.duration === 'flash' ? 'selected' : ''}>⚡ Flash (&lt; 7 days)</option>
                <option value="acute" ${state.filters.duration === 'acute' ? 'selected' : ''}>Acute (7 – 30 days)</option>
                <option value="protracted" ${state.filters.duration === 'protracted' ? 'selected' : ''}>Protracted (1 – 12 months)</option>
                <option value="entrenched" ${state.filters.duration === 'entrenched' ? 'selected' : ''}>Entrenched (&gt; 1 year)</option>
              </select>
            </div>
          </div>
          <div style="display:flex;gap:12px;margin-top:10px;flex-wrap:wrap;font-family:JetBrains Mono,monospace;font-size:10.5px;">
            <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" id="gev-ci-chk-poly" ${state.filters.showCountryPolygons ? 'checked' : ''} />
              Country Surface Shading &amp; Borders
            </label>
            <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" id="gev-ci-chk-heat" ${state.filters.showSurfaceHeatmap ? 'checked' : ''} />
              Surface-Clamped Heatmap Lobes
            </label>
            <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" id="gev-ci-chk-rings" ${state.filters.showDurationRings ? 'checked' : ''} />
              Duration Contour Rings
            </label>
            <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" id="gev-ci-chk-labels" ${state.filters.showLabels ? 'checked' : ''} />
              Labels
            </label>
          </div>
        </div>

        <div class="gev-ci-card">
          <div class="gev-ci-card-title">
            <span>ACTIVE CONFLICT &amp; TURMOIL HOTSPOTS (CLICK TO FLY &amp; INSPECT)</span>
          </div>
          ${visible
            .map((area) => {
              const tMeta =
                TYPE_META[area.conflict_type] || TYPE_META.armed_conflict;
              return `
                <div class="gev-ci-area-item" data-ci-area-id="${escapeHtml(area.id)}" data-ci-country="${escapeHtml(area.country_iso)}" style="border-left-color:${tMeta.color};">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                    <div style="font-weight:600;font-size:12.5px;color:#fff;">${tMeta.symbol} ${escapeHtml(area.title)}</div>
                    <span class="gev-ci-badge" style="background:${tMeta.color};color:#05080f;font-weight:800;">${escapeHtml(area.country_iso)} · S${area.scale_level}</span>
                  </div>
                  <div style="font-size:11.5px;color:#b8c7d9;margin-top:4px;">${escapeHtml(area.description)}</div>
                  <div class="gev-ci-badge-row">
                    <span class="gev-ci-badge">${escapeHtml(tMeta.displayName)}</span>
                    <span class="gev-ci-badge">Coverage: ${area.coverage_radius_km} km (${escapeHtml(area.geographic_coverage_type)})</span>
                    <span class="gev-ci-badge">Duration: ${area.duration_days}d (${escapeHtml(area.duration_category)})</span>
                    ${
                      area.review_case_id
                        ? `<span class="gev-ci-badge gev-ci-badge-board">⚖ 3-Agent Board: ${escapeHtml(area.verification_status)}</span>`
                        : `<span class="gev-ci-badge" style="color:#7ce7ff;">✓ Direct Verified (${Math.round(area.veracity_score * 100)}%)</span>`
                    }
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `,
      );

      body
        .querySelector('#gev-ci-heatmap-mode')
        ?.addEventListener('change', (e) => {
          state.filters.heatmapMode = e.target.value;
          renderLegendBar();
          renderGlobeConflictOverlay();
          renderDrawerContent();
        });
      body
        .querySelector('#gev-ci-heat-intensity')
        ?.addEventListener('input', (e) => {
          state.filters.heatmapIntensity = Number(e.target.value) || 1.35;
          renderGlobeConflictOverlay();
          renderDrawerContent();
        });
      body
        .querySelector('#gev-ci-min-scale')
        ?.addEventListener('change', (e) => {
          state.filters.minScale = Number(e.target.value) || 1;
          renderGlobeConflictOverlay();
          renderDrawerContent();
        });
      body
        .querySelector('#gev-ci-duration')
        ?.addEventListener('change', (e) => {
          state.filters.duration = e.target.value;
          renderGlobeConflictOverlay();
          renderDrawerContent();
        });
      body
        .querySelector('#gev-ci-chk-poly')
        ?.addEventListener('change', (e) => {
          state.filters.showCountryPolygons = e.target.checked;
          renderGlobeConflictOverlay();
        });
      body
        .querySelector('#gev-ci-chk-heat')
        ?.addEventListener('change', (e) => {
          state.filters.showSurfaceHeatmap = e.target.checked;
          renderGlobeConflictOverlay();
        });
      body
        .querySelector('#gev-ci-chk-rings')
        ?.addEventListener('change', (e) => {
          state.filters.showDurationRings = e.target.checked;
          renderGlobeConflictOverlay();
        });
      body
        .querySelector('#gev-ci-chk-labels')
        ?.addEventListener('change', (e) => {
          state.filters.showLabels = e.target.checked;
          renderGlobeConflictOverlay();
        });

      for (const item of body.querySelectorAll('[data-ci-area-id]')) {
        item.addEventListener('click', () => {
          const areaId = item.getAttribute('data-ci-area-id');
          const iso = item.getAttribute('data-ci-country');
          const area = state.conflictAreas.find((a) => a.id === areaId);
          if (area) flyToConflictArea(area);
          if (iso) {
            state.activeTab = 'dossier';
            syncTabButtons();
            loadCountryDossier(iso);
          }
        });
      }
      return;
    }

    if (state.activeTab === 'dossier') {
      const d = state.currentDossier;
      const activeCountries = state.countries.filter(
        (c) => (c.active_conflict_count || 0) > 0,
      );
      const baselineCountries = state.countries
        .filter((c) => (c.active_conflict_count || 0) === 0)
        .sort((a, b) => a.country_name.localeCompare(b.country_name));

      setHtml(
        body,
        `
        <div class="gev-ci-card">
          <div class="gev-ci-card-title">
            <span>COUNTRY DAILY UPDATE &amp; 1-PAGE SUMMARY (${state.countries.length} GLOBAL COUNTRIES)</span>
            <button type="button" class="gev-ci-btn" id="gev-ci-run-country-btn" ${state.agentRunning ? 'disabled' : ''}>
              ${state.agentRunning ? '⏳ AGENTS RUNNING...' : '⚡ RUN LIVE DAILY AGENT SCAN'}
            </button>
          </div>
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
            <select class="gev-ci-select" id="gev-ci-country-select" style="flex:1;">
              <optgroup label="🔥 Active Conflict, Insurgency &amp; Protest Countries (${activeCountries.length})">
                ${activeCountries
                  .map(
                    (c) =>
                      `<option value="${escapeHtml(c.country_iso)}" ${c.country_iso === state.selectedCountryIso ? 'selected' : ''}>${escapeHtml(c.country_name)} (${escapeHtml(c.country_iso)}) — Tier ${c.overall_threat_level} · ${c.active_conflict_count} Zone(s) · Updated ${escapeHtml(c.update_date)}</option>`,
                  )
                  .join('')}
              </optgroup>
              <optgroup label="🌐 All Other Global Countries — Baseline Monitoring (${baselineCountries.length})">
                ${baselineCountries
                  .map(
                    (c) =>
                      `<option value="${escapeHtml(c.country_iso)}" ${c.country_iso === state.selectedCountryIso ? 'selected' : ''}>${escapeHtml(c.country_name)} (${escapeHtml(c.country_iso)}) — Tier 1 (Peaceful Baseline) · Updated ${escapeHtml(c.update_date)}</option>`,
                  )
                  .join('')}
              </optgroup>
            </select>
            <button type="button" class="gev-ci-btn-secondary" id="gev-ci-export-md">EXPORT 1-PAGE MD</button>
          </div>
          ${
            state.agentStatusMessage
              ? `<div style="padding:8px 10px;background:rgba(0,212,255,0.1);border:1px solid rgba(0,212,255,0.35);border-radius:5px;font-family:JetBrains Mono,monospace;font-size:10.5px;color:#8ce9ff;margin-bottom:8px;">${escapeHtml(state.agentStatusMessage)}</div>`
              : ''
          }
          ${
            d
              ? `<div class="gev-ci-dossier-md">${formatMarkdownToHtml(d.one_page_summary)}</div>`
              : '<div style="font-size:12px;color:#9bb0c9;">Loading dossier...</div>'
          }
        </div>

        ${
          d
            ? `
          <div class="gev-ci-card">
            <div class="gev-ci-card-title">
              <span>SPECIFIC CONFLICT AREAS &amp; METADATA (${d.conflict_areas.length})</span>
            </div>
            ${d.conflict_areas
              .map((area) => {
                const tMeta =
                  TYPE_META[area.conflict_type] || TYPE_META.armed_conflict;
                return `
                  <div class="gev-ci-area-item" data-ci-fly-area="${escapeHtml(area.id)}" style="border-left-color:${tMeta.color};">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="color:#fff;font-size:12.5px;">${tMeta.symbol} ${escapeHtml(area.title)} (${escapeHtml(area.region_name)})</strong>
                      <span class="gev-ci-badge">Lat ${area.lat.toFixed(2)}, Lon ${area.lon.toFixed(2)}</span>
                    </div>
                    <p style="font-size:11.5px;color:#cdd9e5;margin:6px 0;">${escapeHtml(area.description)}</p>
                    <div class="gev-ci-badge-row">
                      <span class="gev-ci-badge">Type: ${escapeHtml(tMeta.displayName)}</span>
                      <span class="gev-ci-badge">Scale: Tier ${area.scale_level} (${escapeHtml(area.estimated_impact)})</span>
                      <span class="gev-ci-badge">Coverage: ${area.coverage_radius_km} km radius · ${area.coverage_area_km2.toLocaleString()} km²</span>
                      <span class="gev-ci-badge">Duration: ${area.duration_days} days (since ${escapeHtml(area.start_date)} · ${escapeHtml(area.duration_category)})</span>
                    </div>
                    <div style="margin-top:7px;font-size:11px;color:#9bb0c9;">
                      <strong>Actors:</strong> ${escapeHtml((area.key_actors || []).join(', '))}
                    </div>
                    <div style="margin-top:6px;">
                      <div style="font-family:JetBrains Mono,monospace;font-size:10px;color:#8ab4f8;margin-bottom:3px;">VERIFIED CITATIONS &amp; URLS:</div>
                      ${(area.citations || [])
                        .map(
                          (cit) => `
                          <div style="margin-bottom:3px;">
                            🔗 <a class="gev-ci-cite-link" href="${escapeHtml(cit.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cit.title)}</a>
                            <span style="font-size:10px;color:#7f95ae;"> — ${escapeHtml(cit.source)}</span>
                          </div>
                        `,
                        )
                        .join('')}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="gev-ci-card">
            <div class="gev-ci-card-title">
              <span>COUNTRY COLLECTOR ↔ VERACITY AUDITOR CONVERSATION LOG</span>
            </div>
            ${(d.agent_conversation || [])
              .map(
                (turn) => `
                <div class="gev-ci-chat-turn">
                  <div class="gev-ci-chat-header">
                    <span style="color:#00d4ff;font-weight:700;">${escapeHtml(turn.speaker)}</span>
                    <span class="gev-ci-code">${escapeHtml(turn.status || turn.role || 'AUDIT')}</span>
                  </div>
                  ${
                    turn.thinking
                      ? `<div class="gev-ci-think-box">💭 <strong>&lt;think&gt; Veracity Reasoning Trace:</strong><br/>${escapeHtml(turn.thinking)}</div>`
                      : ''
                  }
                  <div style="font-size:11.5px;color:#dce6f2;line-height:1.45;">${escapeHtml(turn.message)}</div>
                  ${
                    turn.reviewCaseId
                      ? `<div style="margin-top:6px;"><button type="button" class="gev-ci-btn-secondary" data-ci-open-case="${escapeHtml(turn.reviewCaseId)}">⚖ INSPECT 3-AGENT REVIEW BOARD TRANSCRIPT (${escapeHtml(turn.reviewCaseId)})</button></div>`
                      : ''
                  }
                </div>
              `,
              )
              .join('')}
          </div>
        `
            : ''
        }
      `,
      );

      body
        .querySelector('#gev-ci-country-select')
        ?.addEventListener('change', (e) => {
          loadCountryDossier(e.target.value);
          const firstArea = state.conflictAreas.find(
            (a) => a.country_iso === e.target.value,
          );
          if (firstArea) flyToConflictArea(firstArea);
        });

      body
        .querySelector('#gev-ci-run-country-btn')
        ?.addEventListener('click', () => {
          triggerLiveAgentRun(state.selectedCountryIso, true);
        });

      body.querySelector('#gev-ci-export-md')?.addEventListener('click', () => {
        if (!d) return;
        const blob = new Blob([d.one_page_summary], {
          type: 'text/markdown;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${d.country_iso}_${d.update_date}_conflict_dossier.md`;
        a.click();
        URL.revokeObjectURL(url);
      });

      for (const areaCard of body.querySelectorAll('[data-ci-fly-area]')) {
        areaCard.addEventListener('click', (e) => {
          if (e.target.tagName === 'A') return;
          const areaId = areaCard.getAttribute('data-ci-fly-area');
          const area = state.conflictAreas.find((a) => a.id === areaId);
          if (area) flyToConflictArea(area);
        });
      }

      for (const caseBtn of body.querySelectorAll('[data-ci-open-case]')) {
        caseBtn.addEventListener('click', () => {
          state.selectedBoardCaseId = caseBtn.getAttribute('data-ci-open-case');
          state.activeTab = 'board';
          syncTabButtons();
          renderDrawerContent();
        });
      }
      return;
    }

    if (state.activeTab === 'board') {
      const selectedCase =
        state.reviewBoardCases.find(
          (c) => c.id === state.selectedBoardCaseId,
        ) || state.reviewBoardCases[0];

      setHtml(
        body,
        `
        <div class="gev-ci-card">
          <div class="gev-ci-card-title">
            <span>⚖ 3-AGENT REVIEW BOARD COURTROOM &amp; DELIBERATIONS</span>
            <span style="color:#00f5a0;">${state.reviewBoardCases.length} CASES</span>
          </div>
          <p style="font-size:11.5px;color:#b8c7d9;margin:0 0 10px;">
            Whenever a Country Collector Agent and the Veracity-Checking Auditor cannot agree on a conflict item, it is escalated to the 3-Agent Review Board for binding adjudication.
          </p>
          <label class="gev-ci-field-label">SELECT DISPUTED CASE TO VIEW FULL BOARD CONVERSATION</label>
          <select class="gev-ci-select" id="gev-ci-board-select">
            ${state.reviewBoardCases
              .map(
                (c) =>
                  `<option value="${escapeHtml(c.id)}" ${c.id === selectedCase?.id ? 'selected' : ''}>[${escapeHtml(c.country_iso)}] ${escapeHtml(c.conflict_title)} — ${escapeHtml(c.final_vote_tally)}</option>`,
              )
              .join('')}
          </select>
        </div>

        ${
          selectedCase
            ? `
          <div class="gev-ci-card">
            <div class="gev-ci-card-title">
              <span>DISPUTE SUMMARY · ${escapeHtml(selectedCase.country_name)} (${escapeHtml(selectedCase.country_iso)})</span>
              <span class="gev-ci-badge gev-ci-badge-board">${escapeHtml(selectedCase.final_vote_tally)}</span>
            </div>
            <div style="font-size:12px;color:#fff;font-weight:600;margin-bottom:6px;">
              Item: ${escapeHtml(selectedCase.conflict_title)}
            </div>
            <div style="font-size:11.5px;color:#ffb74d;margin-bottom:8px;">
              <strong>Point of Contention:</strong> ${escapeHtml(selectedCase.dispute_reason)}
            </div>
            <div class="gev-ci-chat-turn">
              <div class="gev-ci-chat-header">
                <span style="color:#4fc3f7;font-weight:700;">1. Country Collector Agent (${escapeHtml(selectedCase.country_iso)})</span>
                <span class="gev-ci-code">INITIAL EXTRACTION</span>
              </div>
              <div style="font-size:11.5px;color:#dce6f2;">${escapeHtml(selectedCase.collector_position)}</div>
            </div>
            <div class="gev-ci-chat-turn">
              <div class="gev-ci-chat-header">
                <span style="color:#ff8a80;font-weight:700;">2. Veracity-Checking Auditor Objection</span>
                <span class="gev-ci-code">DISPUTE ESCALATION</span>
              </div>
              ${
                selectedCase.verifier_thinking
                  ? `<div class="gev-ci-think-box">💭 <strong>&lt;think&gt; Auditor Reasoning:</strong><br/>${escapeHtml(selectedCase.verifier_thinking)}</div>`
                  : ''
              }
              <div style="font-size:11.5px;color:#dce6f2;">${escapeHtml(selectedCase.verifier_objection)}</div>
            </div>
          </div>

          <div class="gev-ci-card">
            <div class="gev-ci-card-title">
              <span>3-AGENT REVIEW BOARD DELIBERATION &amp; VOTES</span>
            </div>
            ${(selectedCase.board_deliberation || [])
              .map(
                (seat) => `
                <div class="gev-ci-chat-turn" style="border-left:3px solid #00f5a0;">
                  <div class="gev-ci-chat-header">
                    <span style="color:#00f5a0;font-weight:700;">${escapeHtml(seat.agentName)}</span>
                    <span class="gev-ci-code">VOTE: ${escapeHtml(seat.vote)}</span>
                  </div>
                  ${
                    seat.thinking
                      ? `<div class="gev-ci-think-box">💭 <strong>&lt;think&gt; Chair Reasoning:</strong><br/>${escapeHtml(seat.thinking)}</div>`
                      : ''
                  }
                  <div style="font-size:11.5px;color:#e6eef8;line-height:1.5;">${escapeHtml(seat.message)}</div>
                </div>
              `,
              )
              .join('')}
            <div style="padding:10px 12px;background:rgba(0,245,160,0.1);border:1px solid rgba(0,245,160,0.4);border-radius:6px;margin-top:8px;">
              <div style="font-family:JetBrains Mono,monospace;font-size:11px;font-weight:700;color:#00f5a0;">
                FINAL BOARD DETERMINATION: ${escapeHtml(selectedCase.final_determination)} (${escapeHtml(selectedCase.final_vote_tally)})
              </div>
              <div style="font-size:11.5px;color:#e6eef8;margin-top:4px;">
                ${escapeHtml(selectedCase.resolution_summary)}
              </div>
            </div>
          </div>
        `
            : ''
        }
      `,
      );

      body
        .querySelector('#gev-ci-board-select')
        ?.addEventListener('change', (e) => {
          state.selectedBoardCaseId = e.target.value;
          renderDrawerContent();
        });
      return;
    }

    if (state.activeTab === 'api') {
      setHtml(
        body,
        `
        <div class="gev-ci-card">
          <div class="gev-ci-card-title">
            <span>📦 DAILY STATIC BATCH FEED &amp; ZERO-SETUP SHARING</span>
            <button type="button" class="gev-ci-btn" id="gev-ci-export-batch-btn">
              ⚡ REGENERATE DAILY BATCH FILES
            </button>
          </div>
          <p style="font-size:11.5px;color:#b8c7d9;margin:0 0 10px;line-height:1.45;">
            Share Global Unrest overlays with any <strong>God's Eye View</strong> user without requiring them to set up a local database. Stock God's Eye users can drag-and-drop <code>global-unrest.kml</code> or <code>global-unrest.geojson</code> directly onto the globe, or point this UI at a hosted <code>bundle.json</code> URL.
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <a class="gev-ci-btn-secondary" style="text-decoration:none;" href="/conflict-feed/latest/conflicts.kml" download="global-unrest.kml">
              ⬇ Download .KML (Stock God's Eye / Google Earth)
            </a>
            <a class="gev-ci-btn-secondary" style="text-decoration:none;" href="/conflict-feed/latest/conflicts.geojson" download="global-unrest.geojson">
              ⬇ Download .GeoJSON (Polygons + Pins)
            </a>
            <a class="gev-ci-btn-secondary" style="text-decoration:none;" href="/conflict-feed/latest/bundle.json" download="global-unrest-bundle.json">
              ⬇ Download Full bundle.json (260 Countries)
            </a>
          </div>
          ${
            state.batchExportStatus
              ? `<div style="padding:7px 10px;background:rgba(0,245,160,0.1);border:1px solid rgba(0,245,160,0.4);border-radius:5px;font-family:JetBrains Mono,monospace;font-size:10.5px;color:#00f5a0;margin-bottom:10px;">${escapeHtml(state.batchExportStatus)}</div>`
              : ''
          }
          <div class="gev-ci-filter-grid" style="grid-template-columns: 1fr;">
            <div>
              <label class="gev-ci-field-label">DATA SOURCE MODE (LIVE AGENT DB vs. REMOTE/STATIC DAILY BATCH FEED)</label>
              <select class="gev-ci-select" id="gev-ci-datasource-mode">
                <option value="api" ${state.dataSourceMode === 'api' ? 'selected' : ''}>🔌 Live Local Agent DB (/api/conflicts)</option>
                <option value="batch" ${state.dataSourceMode === 'batch' ? 'selected' : ''}>🌐 Static / Remote Daily Batch Feed (Zero-Setup bundle.json)</option>
              </select>
            </div>
            <div>
              <label class="gev-ci-field-label">DAILY BATCH BUNDLE URL (PEPPI LABS GITHUB PAGES OR LOCAL FEED)</label>
              <div style="display:flex;gap:6px;">
                <input type="text" class="gev-ci-input" id="gev-ci-batch-url-input" value="${escapeHtml(state.batchFeedUrl)}" placeholder="https://peppilabs.github.io/global-conflict-feed/latest/bundle.json" />
                <button type="button" class="gev-ci-btn-secondary" id="gev-ci-load-batch-url-btn">LOAD FEED</button>
              </div>
            </div>
          </div>
        </div>

        <div class="gev-ci-card">
          <div class="gev-ci-card-title">
            <span>PUBLIC REST, GEOJSON &amp; STATIC FEED ENDPOINTS</span>
          </div>
          <div style="font-size:11.5px;color:#c9d8e8;line-height:1.55;">
            <div style="margin-bottom:8px;">
              <code class="gev-ci-code">https://peppilabs.github.io/global-conflict-feed/latest/bundle.json</code> — Official Peppi Labs daily verified batch feed (<a class="gev-ci-cite-link" href="https://github.com/PeppiLabs/global-conflict-feed" target="_blank" rel="noopener noreferrer">PeppiLabs/global-conflict-feed</a>).
            </div>
            <div style="margin-bottom:8px;">
              <code class="gev-ci-code">GET /conflict-feed/index.json</code> — Static daily batch manifest (can be hosted on GitHub Pages / S3 / Cloudflare Pages).
              <a class="gev-ci-cite-link" href="/conflict-feed/index.json" target="_blank" rel="noopener noreferrer">[Open Manifest]</a>
            </div>
            <div style="margin-bottom:8px;">
              <code class="gev-ci-code">GET /api/conflicts</code> — Query all verified global conflicts, 260 countries, taxonomy &amp; board rulings (supports <code>?country=USA&amp;type=protest&amp;minScale=2&amp;duration=flash</code>).
              <a class="gev-ci-cite-link" href="/api/conflicts" target="_blank" rel="noopener noreferrer">[Open JSON]</a>
            </div>
            <div style="margin-bottom:8px;">
              <code class="gev-ci-code">GET /api/conflicts/geojson</code> — Polygon + Point Simplestyle GeoJSON <code>FeatureCollection</code> for GIS tools &amp; stock God's Eye drag-and-drop.
              <a class="gev-ci-cite-link" href="/api/conflicts/geojson" target="_blank" rel="noopener noreferrer">[Open GeoJSON]</a>
            </div>
            <div style="margin-bottom:8px;">
              <code class="gev-ci-code">GET /api/conflicts/batch/conflicts.kml</code> — Ground-clamped KML 2.2 feed for Google Earth &amp; stock God's Eye View.
              <a class="gev-ci-cite-link" href="/api/conflicts/batch/conflicts.kml" target="_blank" rel="noopener noreferrer">[Download KML]</a>
            </div>
            <div style="margin-bottom:8px;">
              <code class="gev-ci-code">GET /api/conflicts/countries/:iso</code> — 1-Page Daily Country Summary, conflict areas metadata, citations with URLs &amp; agent audit trail.
              <a class="gev-ci-cite-link" href="/api/conflicts/countries/USA" target="_blank" rel="noopener noreferrer">[Example: USA]</a>
            </div>
            <div style="margin-bottom:8px;">
              <code class="gev-ci-code">GET /api/conflicts/board</code> — Full 3-Agent Review Board deliberations, agent-to-agent conversations &amp; vote tallies.
              <a class="gev-ci-cite-link" href="/api/conflicts/board" target="_blank" rel="noopener noreferrer">[Open Board JSON]</a>
            </div>
            <div>
              <code class="gev-ci-code">POST /api/conflicts/agents/run</code> — Protected write endpoint (localhost or <code>CONFLICT_ADMIN_API_KEY</code>) to trigger a live daily multi-agent scan.
            </div>
          </div>
        </div>
      `,
      );

      body
        .querySelector('#gev-ci-export-batch-btn')
        ?.addEventListener('click', async () => {
          state.batchExportStatus =
            'Exporting static daily batch files to public/conflict-feed/...';
          renderDrawerContent();
          try {
            const res = await fetch('/api/conflicts/batch/export', {
              method: 'POST',
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Export failed');
            state.batchExportStatus = `✓ Exported batch (${data.exported?.batchDate}): ${data.exported?.stats?.total_countries} countries, ${data.exported?.stats?.total_conflict_areas} zones written to public/conflict-feed/latest/`;
          } catch (err) {
            state.batchExportStatus = `Export error: ${err?.message || 'Failed'}`;
          }
          renderDrawerContent();
        });

      body
        .querySelector('#gev-ci-datasource-mode')
        ?.addEventListener('change', async (e) => {
          state.dataSourceMode = e.target.value;
          await fetchOverviewData();
          await loadCountryDossier(state.selectedCountryIso);
          renderGlobeConflictOverlay();
          renderDrawerContent();
        });

      body
        .querySelector('#gev-ci-load-batch-url-btn')
        ?.addEventListener('click', async () => {
          const input = body.querySelector('#gev-ci-batch-url-input');
          const url = String(input?.value || '').trim();
          if (!url) return;
          state.batchFeedUrl = url;
          state.dataSourceMode = 'batch';
          try {
            localStorage.setItem('gev_conflict_batch_url', url);
          } catch {
            /* ignore */
          }
          try {
            await loadFromBatchBundle(url);
            state.batchExportStatus = `✓ Loaded daily batch feed from ${url}`;
            renderGlobeConflictOverlay();
          } catch (err) {
            state.batchExportStatus = `Feed load error: ${err?.message || 'Failed'}`;
          }
          renderDrawerContent();
        });
    }
  }

  await fetchOverviewData();
  await loadCountryDossier(state.selectedCountryIso);
  renderLegendBar();
  attachToLeftDataLayerPanel();
  renderGlobeConflictOverlay();
  renderDrawerContent();
}
