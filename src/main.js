import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#game');
const ui = {
  score: document.querySelector('#score'),
  combo: document.querySelector('#combo'),
  best: document.querySelector('#best'),
  shields: Array.from(document.querySelectorAll('.shield')),
  flash: document.querySelector('#flash'),
  menu: document.querySelector('#menu'),
  pause: document.querySelector('#pause'),
  gameover: document.querySelector('#gameover'),
  finalScore: document.querySelector('#final-score'),
  finalBest: document.querySelector('#final-best'),
  resultLabel: document.querySelector('#result-label'),
  play: document.querySelector('#play'),
  dailyPlay: document.querySelector('#daily-play'),
  dailyInfo: document.querySelector('#daily-info'),
  duelCode: document.querySelector('#duel-code'),
  duelPlay: document.querySelector('#duel-play'),
  duelInfo: document.querySelector('#duel-info'),
  modeBadge: document.querySelector('#mode-badge'),
  seedLine: document.querySelector('#seed-line'),
  again: document.querySelector('#again'),
  resume: document.querySelector('#resume'),
  sound: document.querySelector('#sound'),
  leaderboard: document.querySelector('#leaderboard'),
  boardOpen: document.querySelector('#leaderboard-open'),
  boardOpenOver: document.querySelector('#leaderboard-open-over'),
  boardClose: document.querySelector('#board-close'),
  boardClear: document.querySelector('#board-clear'),
  boardEmpty: document.querySelector('#board-empty'),
  boardTable: document.querySelector('#board-table'),
  boardBody: document.querySelector('#board-body'),
  boardDate: document.querySelector('#board-date'),
  boardFilter: document.querySelector('#board-filter'),
  tabDaily: document.querySelector('#tab-daily'),
  tabAll: document.querySelector('#tab-all'),
  savePanel: document.querySelector('#save-panel'),
  saveName: document.querySelector('#player-name'),
  saveButton: document.querySelector('#save-button'),
  saveStatus: document.querySelector('#save-status'),
  shareScore: document.querySelector('#share-score'),
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const colors = {
  cyan: 0x4cc9f0,
  lime: 0xb8ff5c,
  magenta: 0xff4fd8,
  red: 0xff5470,
  dim: 0x1e2b3d,
};

const state = {
  mode: 'menu',
  score: 0,
  best: safeBest(),
  combo: 0,
  shield: 3,
  elapsed: 0,
  speed: 16,
  gateTimer: 0.6,
  gemTimer: 1.0,
  blockerTimer: 3.2,
  shake: 0,
  flash: 0,
  muted: false,
  lastGateX: null,
  scoreSaved: false,
  lastEntryId: null,
  qaManual: false,
  runMode: 'classic',
  dailyDate: new Date().toISOString().slice(0, 10),
  dailySeed: 0,
  seed: 0,
  duelSeed: null,
  boardTab: 'daily',
  boardFilter: '',
};

const pointer = { active: false, x: 0, y: 0 };
const keys = new Set();
let audioCtx = null;

const LEADERBOARD_KEY = 'gate-rush-leaderboard-v1';
const DAILY_KEY_PREFIX = 'gate-rush-daily-v1-';
const LEADERBOARD_IMPORT_KEY = 'gate-rush-leaderboard-imported-v1';
const LAST_TAG_KEY = 'gate-rush-last-tag';
const LEADERBOARD_LIMIT = 10;

let rng = () => Math.random();

function seedFromString(text) {
  let hash = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6D2B79F5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function courseRandom() {
  return rng();
}

function randomSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

function seedCode(seed = state.seed) {
  return (seed >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

function parseSeedCode(value) {
  const cleaned = String(value || '').trim().replace(/^0X/i, '').replace(/[^0-9a-fA-F]/g, '');
  if (!/^[0-9a-fA-F]{1,8}$/.test(cleaned)) return null;
  return parseInt(cleaned, 16) >>> 0;
}

function duelUrl(seed = state.seed) {
  const url = new URL(window.location.href);
  url.searchParams.set('seed', seedCode(seed));
  return url.toString();
}

function dailyKey(date = state.dailyDate) {
  return `${DAILY_KEY_PREFIX}${date}`;
}

state.dailySeed = seedFromString(state.dailyDate);

function safeBest() {
  try {
    return Number(localStorage.getItem('gate-rush-best') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem('gate-rush-best', String(value));
  } catch {
    /* storage unavailable */
  }
}

function loadLeaderboard(key = LEADERBOARD_KEY) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry) => ({
        id: String(entry.id || ''),
        name: String(entry.name || 'YOU').slice(0, 8),
        score: Math.max(0, Math.round(Number(entry.score) || 0)),
        combo: Math.max(0, Math.round(Number(entry.combo) || 0)),
        date: String(entry.date || ''),
        imported: Boolean(entry.imported),
        mode: String(entry.mode || (key.startsWith(DAILY_KEY_PREFIX) ? 'daily' : 'classic')),
        seed: String(entry.seed || ''),
      }))
      .sort((a, b) => b.score - a.score || String(a.date).localeCompare(String(b.date)))
      .slice(0, LEADERBOARD_LIMIT);
  } catch {
    return [];
  }
}

function saveLeaderboard(entries, key = LEADERBOARD_KEY) {
  try {
    localStorage.setItem(key, JSON.stringify(entries.slice(0, LEADERBOARD_LIMIT)));
  } catch {
    /* storage unavailable */
  }
}

function sanitizeTag(value) {
  const cleaned = String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9 _-]/g, '')
    .trim()
    .slice(0, 8);
  return cleaned || 'YOU';
}

function qualifiedScore(score, key = LEADERBOARD_KEY) {
  const value = Math.round(Number(score) || 0);
  if (value <= 0) return false;
  const board = loadLeaderboard(key);
  return board.length < LEADERBOARD_LIMIT || value > board[board.length - 1].score;
}

function addLeaderboardEntry(name, score, combo, key = LEADERBOARD_KEY, seed = state.seed) {
  const entry = {
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: sanitizeTag(name),
    score: Math.round(Number(score) || 0),
    combo: Math.max(0, Math.round(Number(combo) || 0)),
    date: new Date().toISOString(),
    imported: false,
    mode: key.startsWith(DAILY_KEY_PREFIX) ? 'daily' : 'classic',
    seed: seedCode(seed),
  };
  const entries = [...loadLeaderboard(key), entry]
    .sort((a, b) => b.score - a.score || a.date.localeCompare(b.date))
    .slice(0, LEADERBOARD_LIMIT);
  saveLeaderboard(entries, key);
  try {
    localStorage.setItem(LAST_TAG_KEY, entry.name);
  } catch {
    /* storage unavailable */
  }
  state.lastEntryId = entry.id;
  return entry;
}

function importLegacyBest() {
  try {
    if (localStorage.getItem(LEADERBOARD_IMPORT_KEY)) return;
    localStorage.setItem(LEADERBOARD_IMPORT_KEY, 'true');
    if (state.best <= 0 || loadLeaderboard().length > 0) return;
    saveLeaderboard([{
      id: 'legacy-best',
      name: 'BEST',
      score: Math.round(state.best),
      combo: 0,
      date: new Date().toISOString(),
      imported: true,
    }]);
  } catch {
    /* storage unavailable */
  }
}

function currentBoardKey() {
  return state.boardTab === 'daily' ? dailyKey() : LEADERBOARD_KEY;
}

function renderLeaderboard() {
  const allEntries = loadLeaderboard(currentBoardKey());
  const filter = state.boardFilter.trim().toUpperCase();
  const entries = filter ? allEntries.filter((entry) => entry.seed.toUpperCase().includes(filter)) : allEntries;
  ui.boardFilter.value = state.boardFilter;
  ui.tabDaily.classList.toggle('active', state.boardTab === 'daily');
  ui.tabAll.classList.toggle('active', state.boardTab === 'all');
  ui.boardDate.textContent = state.boardTab === 'daily'
    ? `${state.dailyDate} · seed ${seedCode(state.dailySeed)} · same course for everyone`
    : 'Classic runs · random courses';
  setOverlay(ui.boardEmpty, entries.length === 0);
  ui.boardEmpty.textContent = filter
    ? `No scores found for seed ${state.boardFilter.toUpperCase()}.`
    : 'No scores saved yet. Finish a run to claim rank 01.';
  ui.boardTable.classList.toggle('hidden', entries.length === 0);
  ui.boardClear.disabled = allEntries.length === 0;
  ui.boardBody.replaceChildren();
  for (let index = 0; index < LEADERBOARD_LIMIT; index += 1) {
    const entry = entries[index];
    const row = document.createElement('tr');
    const rank = document.createElement('td');
    rank.className = `rank ${index === 0 ? 'first' : index === 1 ? 'second' : index === 2 ? 'third' : ''}`.trim();
    rank.textContent = String(index + 1).padStart(2, '0');
    row.append(rank);

    if (!entry) {
      row.classList.add('empty');
      for (const value of ['---', '------', '—', '—', '—', '—']) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }
      ui.boardBody.append(row);
      continue;
    }

    if (entry.id === state.lastEntryId) row.classList.add('latest');
    const nameCell = document.createElement('td');
    nameCell.textContent = entry.name;
    if (entry.id === state.lastEntryId) {
      const latest = document.createElement('span');
      latest.className = 'latest-tag';
      latest.textContent = ' LATEST';
      nameCell.append(latest);
    }
    const values = [
      String(entry.score).padStart(6, '0'),
      entry.combo > 0 ? `x${entry.combo}` : '—',
      entry.seed || '—',
      entry.imported ? 'imported' : new Date(entry.date).toISOString().slice(0, 10),
    ];
    row.append(nameCell);
    for (const value of values) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    ui.boardBody.append(row);
  }
}

function openLeaderboard(tab = state.boardTab) {
  state.boardTab = tab;
  renderLeaderboard();
  setOverlay(ui.leaderboard, true);
}

function closeLeaderboard() {
  setOverlay(ui.leaderboard, false);
}

function updateDailyInfo() {
  ui.dailyInfo.textContent = `DAILY · ${state.dailyDate} · SEED ${seedCode(state.dailySeed)}`;
}

function updateDuelInfo() {
  ui.duelInfo.textContent = state.duelSeed === null
    ? 'Paste a full 8-char seed code to run the same course.'
    : `Duel seed ${seedCode(state.duelSeed)} loaded. Same course, same chaos.`;
}

function startDuelFromInput() {
  const parsed = parseSeedCode(ui.duelCode.value);
  if (parsed === null) {
    ui.duelInfo.textContent = 'Invalid code. Use hex characters only.';
    return;
  }
  state.duelSeed = parsed;
  ui.duelCode.value = seedCode(parsed);
  updateDuelInfo();
  startGame('duel', parsed);
}

async function shareScore() {
  const mode = state.runMode === 'daily'
    ? `daily ${state.dailyDate} seed ${seedCode(state.dailySeed)}`
    : state.runMode === 'duel'
      ? `duel seed ${seedCode(state.seed)}`
      : `classic seed ${seedCode(state.seed)}`;
  const text = `I scored ${Math.round(state.score)} in Gate Rush (${mode}). Same course here: ${duelUrl(state.seed)}`;
  try {
    await navigator.clipboard.writeText(text);
    ui.shareScore.textContent = 'COPIED';
  } catch {
    ui.shareScore.textContent = 'COPY FAILED';
  }
  setTimeout(() => { ui.shareScore.textContent = 'COPY SCORE'; }, 1600);
}

function saveCurrentScore() {
  if (state.scoreSaved || state.score <= 0) return;
  const keys = [];
  if (qualifiedScore(state.score, LEADERBOARD_KEY)) keys.push(LEADERBOARD_KEY);
  if (state.runMode === 'daily' && qualifiedScore(state.score, dailyKey())) keys.push(dailyKey());
  if (!keys.length) return;

  const name = sanitizeTag(ui.saveName.value);
  let allEntry = null;
  let dailyEntry = null;
  for (const key of keys) {
    const entry = addLeaderboardEntry(name, state.score, state.combo, key, state.seed);
    if (key === LEADERBOARD_KEY) allEntry = entry;
    else dailyEntry = entry;
  }
  state.scoreSaved = true;
  const allRank = allEntry ? loadLeaderboard(LEADERBOARD_KEY).findIndex((item) => item.id === allEntry.id) + 1 : 0;
  const dailyRank = dailyEntry ? loadLeaderboard(dailyKey()).findIndex((item) => item.id === dailyEntry.id) + 1 : 0;
  state.lastEntryId = dailyEntry ? dailyEntry.id : allEntry.id;
  setOverlay(ui.savePanel, false);
  ui.resultLabel.textContent = 'score saved';
  const parts = [`Saved as ${name}`];
  if (dailyRank) parts.push(`daily ${String(dailyRank).padStart(2, '0')}`);
  if (allRank) parts.push(`all-time ${String(allRank).padStart(2, '0')}`);
  ui.saveStatus.textContent = parts.join(' · ');
  beep(760, 0.1, 'square', 0.035);
}

function clearLeaderboard() {
  const label = state.boardTab === 'daily' ? 'today\'s daily board' : 'the all-time board';
  const ok = window.confirm ? window.confirm(`Clear this browser's ${label}?`) : true;
  if (!ok) return;
  saveLeaderboard([], currentBoardKey());
  state.lastEntryId = null;
  renderLeaderboard();
}

importLegacyBest();

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);
scene.fog = new THREE.FogExp2(0x05070d, 0.018);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 140);
const cameraBase = new THREE.Vector3(0, 1.7, 8);
camera.position.copy(cameraBase);
camera.lookAt(0, 0, -14);

// Starfield
const STAR_COUNT = 700;
const starPositions = new Float32Array(STAR_COUNT * 3);
for (let i = 0; i < STAR_COUNT; i += 1) {
  starPositions[i * 3] = (Math.random() - 0.5) * 34;
  starPositions[i * 3 + 1] = (Math.random() - 0.5) * 20;
  starPositions[i * 3 + 2] = -Math.random() * 90 + 8;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
  color: 0x7fb8d6, size: 0.07, transparent: true, opacity: 0.72, sizeAttenuation: true,
}));
scene.add(stars);

// Ship
const ship = new THREE.Group();
const shipMaterial = new THREE.MeshBasicMaterial({ color: colors.cyan });
const shipBody = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.25, 4), shipMaterial);
shipBody.rotation.x = -Math.PI / 2;
shipBody.rotation.z = Math.PI / 4;
const wingGeo = new THREE.BoxGeometry(1.05, 0.07, 0.28);
const wingLeft = new THREE.Mesh(wingGeo, new THREE.MeshBasicMaterial({ color: colors.lime }));
wingLeft.position.set(-0.52, -0.05, 0.16);
wingLeft.rotation.z = -0.18;
const wingRight = wingLeft.clone();
wingRight.position.x = 0.52;
wingRight.rotation.z = 0.18;
const engine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.32), new THREE.MeshBasicMaterial({ color: colors.magenta }));
engine.position.set(0, 0, 0.62);
ship.add(shipBody, wingLeft, wingRight, engine);
scene.add(ship);

// Shared geometries and materials
const gateOuterGeo = new THREE.TorusGeometry(1.62, 0.09, 8, 36);
const gateInnerGeo = new THREE.TorusGeometry(1.42, 0.025, 6, 36);
const gateMat = new THREE.MeshBasicMaterial({ color: colors.cyan });
const gateInnerMat = new THREE.MeshBasicMaterial({ color: colors.dim });
const gemGeo = new THREE.OctahedronGeometry(0.38, 0);
const gemMat = new THREE.MeshBasicMaterial({ color: colors.lime });
const blockerGeo = new THREE.BoxGeometry(0.86, 0.86, 0.86);
const blockerMat = new THREE.MeshBasicMaterial({ color: colors.red });
const particleGeo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
const particleMats = {
  cyan: new THREE.MeshBasicMaterial({ color: colors.cyan }),
  lime: new THREE.MeshBasicMaterial({ color: colors.lime }),
  magenta: new THREE.MeshBasicMaterial({ color: colors.magenta }),
  red: new THREE.MeshBasicMaterial({ color: colors.red }),
};

const objects = [];
const particles = [];

function createObject(kind) {
  let mesh;
  if (kind === 'gate') {
    mesh = new THREE.Group();
    mesh.add(new THREE.Mesh(gateOuterGeo, gateMat));
    mesh.add(new THREE.Mesh(gateInnerGeo, gateInnerMat));
  } else if (kind === 'gem') {
    mesh = new THREE.Mesh(gemGeo, gemMat);
  } else {
    mesh = new THREE.Mesh(blockerGeo, blockerMat);
  }
  mesh.visible = false;
  scene.add(mesh);
  return { kind, mesh, active: false, scored: false, phase: Math.random() * Math.PI * 2 };
}

function acquire(kind) {
  let item = objects.find((entry) => !entry.active && entry.kind === kind);
  if (!item) {
    item = createObject(kind);
    objects.push(item);
  }
  item.active = true;
  item.scored = false;
  item.mesh.visible = true;
  return item;
}

function release(item) {
  item.active = false;
  item.mesh.visible = false;
}

function acquireParticle() {
  if (particles.length >= (reduceMotion ? 40 : 140)) return null;
  let particle = particles.find((entry) => !entry.active);
  if (!particle) {
    const mesh = new THREE.Mesh(particleGeo, particleMats.cyan);
    mesh.visible = false;
    scene.add(mesh);
    particle = { mesh, active: false, life: 0, maxLife: 1, vel: new THREE.Vector3() };
    particles.push(particle);
  }
  particle.active = true;
  particle.mesh.visible = true;
  return particle;
}

function burst(x, y, z, colorName, amount = 12) {
  const count = reduceMotion ? Math.ceil(amount / 3) : amount;
  for (let i = 0; i < count; i += 1) {
    const particle = acquireParticle();
    if (!particle) return;
    particle.mesh.material = particleMats[colorName];
    particle.mesh.position.set(x, y, z);
    particle.mesh.scale.setScalar(1);
    particle.vel.set(
      (Math.random() - 0.5) * 5.5,
      (Math.random() - 0.5) * 5.5,
      (Math.random() - 0.2) * 4.5,
    );
    particle.maxLife = 0.45 + Math.random() * 0.45;
    particle.life = particle.maxLife;
  }
}

function ensureAudio() {
  try {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  } catch {
    audioCtx = null;
  }
}

function beep(frequency, duration = 0.08, type = 'triangle', volume = 0.04) {
  if (state.muted || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(audioCtx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch {
    /* audio is optional */
  }
}

function multiplier() {
  return Math.min(8, 1 + Math.floor(state.combo / 5));
}

function updateHUD() {
  ui.score.textContent = String(Math.round(state.score)).padStart(6, '0');
  ui.combo.textContent = `x${multiplier()}`;
  ui.best.textContent = String(Math.round(state.best)).padStart(6, '0');
  ui.modeBadge.textContent = state.runMode === 'daily'
    ? `DAILY ${seedCode(state.dailySeed)}`
    : state.runMode === 'duel'
      ? `DUEL ${seedCode(state.seed)}`
      : `CLASSIC ${seedCode(state.seed)}`;
  ui.modeBadge.classList.toggle('daily', state.runMode !== 'classic');
  for (let i = 0; i < ui.shields.length; i += 1) {
    ui.shields[i].classList.toggle('on', i < state.shield);
  }
}

function flashScreen(colorName, amount) {
  const hex = {
    cyan: '#4cc9f0', lime: '#b8ff5c', magenta: '#ff4fd8', red: '#ff5470',
  }[colorName] || '#4cc9f0';
  ui.flash.style.background = hex;
  state.flash = Math.max(state.flash, amount);
}

function setOverlay(element, visible) {
  element.classList.toggle('hidden', !visible);
  element.setAttribute('aria-hidden', String(!visible));
}

function startGame(mode = state.runMode, seedOverride = null) {
  ensureAudio();
  state.mode = 'playing';
  state.runMode = mode === 'daily' ? 'daily' : mode === 'duel' ? 'duel' : 'classic';
  state.seed = state.runMode === 'daily'
    ? state.dailySeed
    : state.runMode === 'duel' && seedOverride !== null
      ? (seedOverride >>> 0)
      : randomSeed();
  rng = mulberry32(state.seed);
  state.score = 0;
  state.combo = 0;
  state.shield = 3;
  state.elapsed = 0;
  state.speed = 16;
  state.gateTimer = 0.6;
  state.gemTimer = 1.1;
  state.blockerTimer = 3.4;
  state.shake = 0;
  state.flash = 0;
  state.lastGateX = null;
  state.scoreSaved = false;
  lastFrame = performance.now();
  ship.position.set(0, 0, 0);
  pointer.active = false;
  for (const item of objects) release(item);
  for (const particle of particles) {
    particle.active = false;
    particle.mesh.visible = false;
  }
  setOverlay(ui.menu, false);
  setOverlay(ui.gameover, false);
  setOverlay(ui.pause, false);
  updateHUD();
  beep(520, 0.12, 'square', 0.035);
}

function togglePause() {
  if (state.mode === 'playing') {
    state.mode = 'paused';
    setOverlay(ui.pause, true);
    beep(220, 0.08, 'square', 0.025);
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
    setOverlay(ui.pause, false);
    beep(440, 0.08, 'square', 0.025);
  }
}

function gameOver() {
  if (state.mode === 'over') return;
  state.mode = 'over';
  const isBest = state.score > state.best;
  if (isBest) {
    state.best = Math.round(state.score);
    saveBest(state.best);
  }
  ui.finalScore.textContent = String(Math.round(state.score));
  ui.finalBest.textContent = String(Math.round(state.best));
  ui.resultLabel.textContent = state.runMode === 'daily'
    ? (isBest ? 'daily personal best' : 'daily run complete')
    : state.runMode === 'duel'
      ? (isBest ? 'duel personal best' : 'duel run complete')
      : (isBest ? 'new personal best' : 'run complete');
  ui.seedLine.textContent = `${state.runMode.toUpperCase()} · SEED ${seedCode(state.seed)}`;
  const canSave = (
    qualifiedScore(state.score, LEADERBOARD_KEY)
    || (state.runMode === 'daily' && qualifiedScore(state.score, dailyKey()))
  ) && !state.scoreSaved;
  setOverlay(ui.savePanel, canSave);
  if (canSave) {
    let lastTag = '';
    try { lastTag = localStorage.getItem(LAST_TAG_KEY) || ''; } catch { /* storage unavailable */ }
    ui.saveName.value = lastTag;
    ui.saveStatus.textContent = 'Tag it or stay anonymous.';
    setTimeout(() => ui.saveName.focus(), 60);
  } else {
    ui.saveStatus.textContent = 'Press R or Enter to restart';
  }
  setOverlay(ui.gameover, true);
  flashScreen('magenta', 0.35);
  burst(ship.position.x, ship.position.y, 0, 'magenta', 26);
  beep(110, 0.35, 'sawtooth', 0.045);
}

function gatePass(item, perfect) {
  const base = perfect ? 150 : 100;
  state.score += Math.round(base * multiplier());
  state.combo += 1;
  flashScreen(perfect ? 'lime' : 'cyan', perfect ? 0.2 : 0.13);
  burst(item.mesh.position.x, item.mesh.position.y, 0, perfect ? 'lime' : 'cyan', perfect ? 18 : 10);
  beep(perfect ? 880 : 660, 0.08, 'square', 0.035);
  updateHUD();
}

function graze(item) {
  state.score += Math.round(50 * multiplier());
  flashScreen('magenta', 0.1);
  burst(item.mesh.position.x, item.mesh.position.y, 0, 'magenta', 7);
  beep(520, 0.06, 'triangle', 0.03);
  updateHUD();
}

function fail(reason, item) {
  state.shield -= 1;
  state.combo = 0;
  state.shake = reduceMotion ? 0 : 0.35;
  flashScreen('red', 0.28);
  burst(item ? item.mesh.position.x : ship.position.x, item ? item.mesh.position.y : ship.position.y, 0, 'red', 16);
  beep(140, 0.16, 'sawtooth', 0.05);
  updateHUD();
  if (state.shield <= 0) gameOver();
  else if (reason === 'collision') item && release(item);
}

function collectGem(item) {
  state.score += Math.round(50 * multiplier());
  state.combo += 1;
  burst(item.mesh.position.x, item.mesh.position.y, 0, 'lime', 12);
  beep(1040, 0.07, 'sine', 0.035);
  updateHUD();
}

function evaluate(item) {
  item.scored = true;
  const dx = item.mesh.position.x - ship.position.x;
  const dy = item.mesh.position.y - ship.position.y;
  const distance = Math.hypot(dx, dy);

  if (item.kind === 'gate') {
    if (distance < 1.45) gatePass(item, true);
    else if (distance < 2.15) gatePass(item, false);
    else if (distance < 2.8) graze(item);
    else fail('gate', item);
  } else if (item.kind === 'gem') {
    if (distance < 0.85) {
      collectGem(item);
      release(item);
    }
  } else if (item.kind === 'blocker') {
    if (distance < 0.95) fail('collision', item);
  }
}

function spawnGate() {
  const item = acquire('gate');
  let x = (Math.floor(courseRandom() * 5) - 2) * 1.9;
  if (x === state.lastGateX) x += courseRandom() < 0.5 ? -1.1 : 1.1;
  x = THREE.MathUtils.clamp(x, -4.6, 4.6);
  state.lastGateX = x;
  const y = (Math.floor(courseRandom() * 3) - 1) * 1.35;
  item.mesh.position.set(x, y, -58);
  item.mesh.scale.setScalar(1);
}

function spawnGem() {
  const item = acquire('gem');
  item.mesh.position.set(
    (courseRandom() - 0.5) * 9.2,
    (courseRandom() - 0.5) * 5.0,
    -58,
  );
}

function spawnBlocker() {
  const item = acquire('blocker');
  item.mesh.position.set(
    (courseRandom() - 0.5) * 9.2,
    (courseRandom() - 0.5) * 5.0,
    -58,
  );
}

function updatePlayer(dt) {
  const oldX = ship.position.x;
  const oldY = ship.position.y;
  let dx = 0;
  let dy = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) dy += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) dy -= 1;

  if (dx || dy) {
    pointer.active = false;
    const length = Math.hypot(dx, dy) || 1;
    ship.position.x += (dx / length) * 9.5 * dt;
    ship.position.y += (dy / length) * 7.2 * dt;
  } else if (pointer.active) {
    const smoothing = 1 - Math.exp(-9 * dt);
    ship.position.x += (pointer.x - ship.position.x) * smoothing;
    ship.position.y += (pointer.y - ship.position.y) * smoothing;
  }

  ship.position.x = THREE.MathUtils.clamp(ship.position.x, -5.4, 5.4);
  ship.position.y = THREE.MathUtils.clamp(ship.position.y, -3.1, 3.1);

  const vx = (ship.position.x - oldX) / Math.max(dt, 0.001);
  const vy = (ship.position.y - oldY) / Math.max(dt, 0.001);
  ship.rotation.z = THREE.MathUtils.lerp(ship.rotation.z, -vx * 0.045, 1 - Math.exp(-10 * dt));
  ship.rotation.x = THREE.MathUtils.lerp(ship.rotation.x, vy * 0.035, 1 - Math.exp(-10 * dt));
}

function updateStars(dt, speed) {
  const array = starGeo.attributes.position.array;
  for (let i = 0; i < STAR_COUNT; i += 1) {
    const index = i * 3 + 2;
    array[index] += speed * 0.32 * dt;
    if (array[index] > 8) {
      array[index] = -82;
      array[index - 2] = (Math.random() - 0.5) * 34;
      array[index - 1] = (Math.random() - 0.5) * 20;
    }
  }
  starGeo.attributes.position.needsUpdate = true;
}

function updateObjects(dt) {
  for (let i = objects.length - 1; i >= 0; i -= 1) {
    const item = objects[i];
    if (!item.active) continue;
    item.mesh.position.z += state.speed * dt;
    if (item.kind === 'gate') {
      const pulse = 1 + Math.sin(state.elapsed * 5 + item.phase) * 0.025;
      item.mesh.scale.setScalar(pulse);
      item.mesh.rotation.z += dt * 0.3;
    } else {
      item.mesh.rotation.x += dt * 1.7;
      item.mesh.rotation.y += dt * 1.3;
    }
    if (!item.scored && item.mesh.position.z >= 0) evaluate(item);
    if (item.mesh.position.z > 5) release(item);
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const particle = particles[i];
    if (!particle.active) continue;
    particle.life -= dt;
    if (particle.life <= 0) {
      particle.active = false;
      particle.mesh.visible = false;
      continue;
    }
    particle.mesh.position.addScaledVector(particle.vel, dt);
    const scale = Math.max(0.05, particle.life / particle.maxLife);
    particle.mesh.scale.setScalar(scale);
  }
}

function updateCamera(dt) {
  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 1.8);
    const amount = state.shake;
    camera.position.set(
      cameraBase.x + (Math.random() - 0.5) * amount,
      cameraBase.y + (Math.random() - 0.5) * amount,
      cameraBase.z,
    );
  } else {
    camera.position.lerp(cameraBase, 1 - Math.exp(-8 * dt));
  }
  camera.lookAt(0, 0, -14);
}

function update(dt) {
  state.elapsed += dt;
  state.speed = 16 + Math.min(14, state.elapsed * 0.22) + Math.min(6, state.score / 320);

  updatePlayer(dt);
  updateStars(dt, state.speed);
  updateObjects(dt);
  updateParticles(dt);
  updateCamera(dt);

  state.gateTimer -= dt;
  state.gemTimer -= dt;
  state.blockerTimer -= dt;
  if (state.gateTimer <= 0) {
    spawnGate();
    state.gateTimer = Math.max(0.85, 1.6 - state.elapsed * 0.01);
  }
  if (state.gemTimer <= 0) {
    spawnGem();
    state.gemTimer = 0.9 + courseRandom() * 0.7;
  }
  if (state.blockerTimer <= 0) {
    spawnBlocker();
    state.blockerTimer = Math.max(1.6, 3.4 - state.elapsed * 0.016);
  }

  if (state.flash > 0) {
    state.flash = Math.max(0, state.flash - dt * 1.8);
    ui.flash.style.opacity = String(state.flash);
  }
}

function ambient(dt) {
  updateStars(dt, 6);
  ship.rotation.z = Math.sin(performance.now() * 0.0014) * 0.08;
  ship.position.y = Math.sin(performance.now() * 0.0018) * 0.12;
  if (state.flash > 0) {
    state.flash = Math.max(0, state.flash - dt * 1.8);
    ui.flash.style.opacity = String(state.flash);
  }
  updateParticles(dt);
  updateCamera(dt);
}

let lastFrame = performance.now();
let rafSeen = false;

function tick(now) {
  try {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (state.mode === 'playing') update(dt);
    else ambient(dt);
    renderer.render(scene, camera);
  } catch (error) {
    window.__gateRushError = String(error && error.stack ? error.stack : error);
  }
}

function frame(now) {
  rafSeen = true;
  if (!state.qaManual) tick(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Fallback for environments that throttle rAF. Real browsers use rAF only.
setInterval(() => {
  if (!rafSeen && !state.qaManual) tick(performance.now());
}, 16);

function toggleSound() {
  state.muted = !state.muted;
  ui.sound.textContent = state.muted ? 'SND OFF' : 'SND ON';
  if (!state.muted) {
    ensureAudio();
    beep(660, 0.06, 'square', 0.03);
  }
}

ui.play.addEventListener('click', () => startGame('classic'));
ui.dailyPlay.addEventListener('click', () => startGame('daily'));
ui.duelPlay.addEventListener('click', startDuelFromInput);
ui.again.addEventListener('click', () => startGame(state.runMode, state.runMode === 'duel' ? state.duelSeed : null));
ui.resume.addEventListener('click', togglePause);
ui.sound.addEventListener('click', toggleSound);
ui.boardOpen.addEventListener('click', () => openLeaderboard(state.runMode === 'daily' ? 'daily' : state.boardTab));
ui.boardOpenOver.addEventListener('click', () => openLeaderboard(state.runMode === 'daily' ? 'daily' : state.boardTab));
ui.tabDaily.addEventListener('click', () => openLeaderboard('daily'));
ui.tabAll.addEventListener('click', () => openLeaderboard('all'));
ui.boardClose.addEventListener('click', closeLeaderboard);
ui.boardClear.addEventListener('click', clearLeaderboard);
ui.saveButton.addEventListener('click', saveCurrentScore);
ui.shareScore.addEventListener('click', shareScore);
ui.boardFilter.addEventListener('input', () => {
  state.boardFilter = ui.boardFilter.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 8);
  ui.boardFilter.value = state.boardFilter;
  renderLeaderboard();
});
ui.duelCode.addEventListener('keydown', (event) => {
  if (event.code === 'Enter') {
    event.preventDefault();
    startDuelFromInput();
  }
});
ui.saveName.addEventListener('keydown', (event) => {
  if (event.code === 'Enter') {
    event.preventDefault();
    saveCurrentScore();
  }
});

window.addEventListener('keydown', (event) => {
  const boardVisible = !ui.leaderboard.classList.contains('hidden');
  if (boardVisible) {
    if (event.code === 'Escape' || event.code === 'KeyL') closeLeaderboard();
    return;
  }
  if (event.target instanceof HTMLInputElement) return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  if (event.code === 'KeyM') toggleSound();
  if (event.code === 'KeyL' && state.mode !== 'playing') openLeaderboard();
  if (event.code === 'KeyP') togglePause();
  if ((event.code === 'Enter' || event.code === 'Space') && state.mode === 'menu') startGame('classic');
  if ((event.code === 'Enter' || event.code === 'Space') && state.mode === 'over') {
    startGame(state.runMode, state.runMode === 'duel' ? state.duelSeed : null);
  }
  if (event.code === 'KeyR' && state.mode !== 'menu') {
    startGame(state.runMode, state.runMode === 'duel' ? state.duelSeed : null);
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  if (state.mode === 'playing') togglePause();
});

function setPointer(event) {
  pointer.active = true;
  pointer.x = ((event.clientX / window.innerWidth) - 0.5) * 10.4;
  pointer.y = (0.5 - (event.clientY / window.innerHeight)) * 6.0;
}
canvas.addEventListener('pointermove', (event) => {
  if (state.mode === 'playing') setPointer(event);
});
canvas.addEventListener('pointerdown', (event) => {
  if (state.mode !== 'playing') return;
  setPointer(event);
  if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
});

window.addEventListener('resize', () => {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

const urlSeed = parseSeedCode(new URLSearchParams(window.location.search).get('seed'));
if (urlSeed !== null) {
  state.duelSeed = urlSeed;
  ui.duelCode.value = seedCode(urlSeed);
}

updateHUD();
updateDailyInfo();
updateDuelInfo();

function manualStep(dt = 1 / 60) {
  update(Math.min(0.05, Math.max(0, dt)));
}

// Small debug hook for browser QA.
window.__gateRush = {
  state, objects, ship, tick, gameOver, startGame, manualStep,
  loadLeaderboard, addLeaderboardEntry, saveLeaderboard, renderLeaderboard,
  seedFromString, dailyKey, seedCode, parseSeedCode, duelUrl,
};
