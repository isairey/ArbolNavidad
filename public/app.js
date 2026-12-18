import { createTreeScene, GIFT_HEX, TREE_STYLES } from './scene3d.js';
import { STRINGS, LOCALES } from './strings.js';

/* ---------- Configuración de Supabase ---------- */

const SUPABASE_URL = 'https://vroocmfefxwegxhczuik.supabase.co/rest/v1/';
const SUPABASE_KEY = 'sb_publishable_7LeQpeg0KWdHuA65oW7R9A_7t1dLC6J';

/* ---------- Paleta y opciones ---------- */

const GIFT_COLORS = {
  red: { hex: '#d64545', dark: '#9e2d2d', light: '#f07b7b', label: 'colorRed' },
  green: { hex: '#2f8f5b', dark: '#1c5e3b', light: '#5fc28a', label: 'colorGreen' },
  gold: { hex: '#e0a93b', dark: '#9c711f', light: '#ffd67a', label: 'colorGold' },
  blue: { hex: '#3f6fb5', dark: '#284a80', light: '#7aa6e8', label: 'colorBlue' },
  pink: { hex: '#d96a8a', dark: '#9c3f5c', light: '#f59ab4', label: 'colorPink' },
  purple: { hex: '#7b5bb5', dark: '#4f3780', light: '#ad92e6', label: 'colorPurple' },
  teal: { hex: '#22a6a1', dark: '#14706d', light: '#6fe0d8', label: 'colorTeal' },
};
const COLOR_IDS = Object.keys(GIFT_COLORS);

const PATTERNS = [
  { id: 'plain', label: 'patternPlain' },
  { id: 'dots', label: 'patternDots' },
  { id: 'stripes', label: 'patternStripes' },
  { id: 'stars', label: 'patternStars' },
  { id: 'plaid', label: 'patternPlaid' },
];
const PATTERN_IDS = PATTERNS.map((p) => p.id);

const STICKERS = [
  { id: 'gift', emoji: '🎁', label: 'stickerGift' },
  { id: 'heart', emoji: '❤️', label: 'stickerHeart' },
  { id: 'star', emoji: '⭐', label: 'stickerStar' },
  { id: 'tree', emoji: '🎄', label: 'stickerTree' },
  { id: 'snow', emoji: '❄️', label: 'stickerSnow' },
  { id: 'candy', emoji: '🍬', label: 'stickerCandy' },
  { id: 'sock', emoji: '🧦', label: 'stickerSock' },
  { id: 'bell', emoji: '🔔', label: 'stickerBell' },
];
const STICKER_IDS = STICKERS.map((s) => s.id);
const STICKER_MAP = Object.fromEntries(STICKERS.map((s) => [s.id, s]));

const THEME_IDS = ['midnight', 'aurora', 'rose', 'ember', 'snow'];
const TOPPER_IDS = ['star', 'snowflake', 'heart', 'none'];
const SHAPE_IDS = ['classic', 'slim', 'wide', 'tall'];
const TREE_IDS = Object.keys(TREE_STYLES);

const DEFAULT_STYLE = { theme: 'midnight', tree: 'classic', topper: 'star', shape: 'classic', lights: true };

const STYLE_OPTIONS = {
  theme: [
    { id: 'midnight', label: 'themeMidnight', swatch: 'background:linear-gradient(135deg,#0c2f33,#07161c 55%,#3a1f2a)' },
    { id: 'aurora', label: 'themeAurora', swatch: 'background:linear-gradient(135deg,#123b52,#1b1d5c 55%,#5a2a86)' },
    { id: 'rose', label: 'themeRose', swatch: 'background:linear-gradient(135deg,#4a1f3a,#2a1424 55%,#7a3555)' },
    { id: 'ember', label: 'themeEmber', swatch: 'background:linear-gradient(135deg,#4a2412,#2a140e 55%,#8a3a1a)' },
    { id: 'snow', label: 'themeSnow', swatch: 'background:linear-gradient(135deg,#f4fafc,#c9e0ec 55%,#eef5f9)' },
  ],
  tree: [
    { id: 'classic', label: 'treeClassic' },
    { id: 'snow', label: 'treeSnow' },
    { id: 'rose', label: 'treeRose' },
    { id: 'gold', label: 'treeGold' },
    { id: 'neon', label: 'treeNeon' },
    { id: 'midnight', label: 'treeMidnight' },
  ].map((o) => ({ ...o, swatch: `background:linear-gradient(160deg,${TREE_STYLES[o.id].top},${TREE_STYLES[o.id].low})` })),
  topper: [
    { id: 'star', label: 'topperStar' },
    { id: 'snowflake', label: 'topperSnowflake' },
    { id: 'heart', label: 'topperHeart' },
    { id: 'none', label: 'topperNone' },
  ],
  shape: [
    { id: 'classic', label: 'shapeClassic' },
    { id: 'slim', label: 'shapeSlim' },
    { id: 'wide', label: 'shapeWide' },
    { id: 'tall', label: 'shapeTall' },
  ],
};

/* ---------- Textos ---------- */

const SUPPORTED = ['es', 'en', 'pt'];

let lang = 'es';
try {
  const saved = localStorage.getItem('abeto-lang');
  if (saved && SUPPORTED.includes(saved)) lang = saved;
  else {
    const nav = (navigator.language || 'es').slice(0, 2).toLowerCase();
    if (SUPPORTED.includes(nav)) lang = nav;
  }
} catch {
  // Sin almacenamiento: idioma por defecto.
}

function t(key, vars) {
  let s = (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS.es[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}

/* ---------- Utilidades ---------- */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

function loadSet(key) {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) || '[]'));
  } catch {
    return new Set();
  }
}

function saveSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // Sin almacenamiento.
  }
}

function formatOpenDate(openOn) {
  const d = new Date(`${openOn}T00:00:00`);
  if (Number.isNaN(d.getTime())) return openOn;
  return new Intl.DateTimeFormat(LOCALES[lang] || 'es-ES', { day: 'numeric', month: 'long' }).format(d);
}

function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function normalizeStyle(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    theme: THEME_IDS.includes(s.theme) ? s.theme : 'midnight',
    tree: TREE_IDS.includes(s.tree) ? s.tree : 'classic',
    topper: TOPPER_IDS.includes(s.topper) ? s.topper : 'star',
    shape: SHAPE_IDS.includes(s.shape) ? s.shape : 'classic',
    lights: s.lights !== false,
  };
}

function normalizeGift(g) {
  const color = GIFT_COLORS[g.color] ? g.color : 'red';
  return {
    id: g.id,
    sender: String(g.sender || ''),
    color,
    pattern: PATTERN_IDS.includes(g.pattern) ? g.pattern : 'plain',
    sticker: STICKER_IDS.includes(g.sticker) ? g.sticker : 'gift',
    createdAt: g.created_at || '',
  };
}

/* ---------- Llamadas a Supabase (RPC) ---------- */

async function rpc(fn, args) {
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args || {}),
    });
  } catch {
    const e = new Error('network');
    e.code = 'network';
    throw e;
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const e = new Error((data && (data.error || data.message)) || `http_${res.status}`);
    e.code = (data && (data.error || data.message)) || `http_${res.status}`;
    throw e;
  }
  if (data && data.ok === false) {
    const e = new Error(data.error || 'error');
    e.code = data.error || 'error';
    e.data = data;
    throw e;
  }
  return data;
}

/* ---------- Estado y escena ---------- */

const app = document.getElementById('app');
let activeTimer = null;
let countdownReloadedFor = null;
let currentView = null;
let lastCreated = null;
let scene = null;
let styleSaveTimer = null;
let styleSaveSeq = 0;
const treeState = { data: null, code: '' };

function disposeScene() {
  if (styleSaveTimer) {
    clearTimeout(styleSaveTimer);
    styleSaveTimer = null;
  }
  if (scene) {
    try {
      scene.dispose();
    } catch {
      // Nada que limpiar.
    }
    scene = null;
  }
}

function mountScene(container, style, gifts, interactive = true) {
  disposeScene();
  if (!container) return;
  scene = createTreeScene(container, { style, gifts, interactive });
  if (!scene) {
    container.innerHTML = '<div class="stage-fallback" aria-hidden="true">🎄</div>';
  }
}

function applyTheme(theme) {
  const id = THEME_IDS.includes(theme) ? theme : 'midnight';
  document.body.dataset.theme = id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', id === 'snow' ? '#eef5f9' : '#06151a');
}

/* ---------- Avisos y modales ---------- */

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // Sin copia.
      }
      ta.remove();
    }
    toast(t('copied'));
  } catch {
    toast(t('errorGeneric'));
  }
}

function launchConfetti() {
  const colors = Object.values(GIFT_COLORS)
    .map((c) => c.hex)
    .concat(['#ffd67a', '#ffffff']);
  for (let i = 0; i < 44; i++) {
    const p = document.createElement('span');
    p.className = 'confetti';
    p.style.left = `${Math.random() * 100}vw`;
    p.style.background = colors[Math.floor(Math.random() * colors.length)];
    p.style.setProperty('--dx', `${Math.random() * 200 - 100}px`);
    p.style.setProperty('--rot', `${Math.random() * 1080 - 540}deg`);
    p.style.setProperty('--dur', `${1.8 + Math.random() * 1.6}s`);
    p.style.setProperty('--delay', `${Math.random() * 0.25}s`);
    p.style.width = `${6 + Math.random() * 6}px`;
    p.style.height = `${10 + Math.random() * 8}px`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 4200);
  }
}

function showModal(inner, { confetti = false } = {}) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-card" role="dialog" aria-modal="true">
        <button type="button" class="modal-close" data-close aria-label="${esc(t('close'))}">✕</button>
        ${inner}
      </div>
    </div>`;
  document.body.classList.add('modal-open');
  const focusEl = root.querySelector('[data-autofocus], [data-close]');
  if (focusEl) focusEl.focus({ preventScroll: true });
  if (confetti) launchConfetti();
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  document.body.classList.remove('modal-open');
}

function whatsappHref(link) {
  return `https://wa.me/?text=${encodeURIComponent(`${t('shareText')} ${link}`)}`;
}

/* ---------- Vistas comunes ---------- */

function mount(html) {
  app.innerHTML = html;
}

function applyStaticI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
}

function clearTimers() {
  if (activeTimer) {
    clearInterval(activeTimer);
    activeTimer = null;
  }
}

function sceneBoxHTML(id, hint = true) {
  return `
    <div class="stage3d" id="${id}"></div>
    ${hint ? `<p class="scene-hint">✦ ${esc(t('dragHint'))}</p>` : ''}`;
}

/* ---------- Portada ---------- */

function renderLanding() {
  clearTimers();
  disposeScene();
  currentView = { type: 'landing' };
  applyTheme('midnight');
  document.title = t('pageTitle');
  const year = new Date().getFullYear();
  mount(`
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">✦ ${esc(t('heroEyebrow', { year }))}</p>
        <h1>${esc(t('heroTitleA'))} <em>${esc(t('heroTitleB'))}</em></h1>
        <p class="hero-sub">${esc(t('heroSub'))}</p>
        <div class="hero-cta">
          <a href="/crear" data-link class="btn btn-primary">${esc(t('ctaCreate'))}</a>
          <a href="/entrar" data-link class="btn btn-secondary">${esc(t('ctaEnter'))}</a>
        </div>
        <p class="hero-note">${esc(t('heroNote'))}</p>
      </div>
      <div class="hero-scene">
        ${sceneBoxHTML('scene-hero')}
      </div>
    </section>

    <section class="steps">
      <h2>${esc(t('howTitle'))}</h2>
      <div class="steps-grid">
        <article class="card step">
          <span class="step-num">1</span>
          <h3>${esc(t('step1Title'))}</h3>
          <p>${esc(t('step1Text'))}</p>
        </article>
        <article class="card step">
          <span class="step-num">2</span>
          <h3>${esc(t('step2Title'))}</h3>
          <p>${esc(t('step2Text'))}</p>
        </article>
        <article class="card step">
          <span class="step-num">3</span>
          <h3>${esc(t('step3Title'))}</h3>
          <p>${esc(t('step3Text'))}</p>
        </article>
      </div>
    </section>`);
  mountScene(document.getElementById('scene-hero'), DEFAULT_STYLE, [], true);
}

function renderNotFound() {
  clearTimers();
  disposeScene();
  currentView = { type: 'notfound' };
  applyTheme('midnight');
  document.title = `${t('notFoundTitle')} · Abeto`;
  mount(`
    <section class="page-narrow">
      <div class="card form-card center">
        <div class="success-icon">🎄</div>
        <h1 class="page-title">${esc(t('notFoundTitle'))}</h1>
        <p class="muted">${esc(t('notFoundText'))}</p>
        <div class="success-actions">
          <a href="/" data-link class="btn btn-primary btn-block">${esc(t('backHome'))}</a>
        </div>
      </div>
    </section>`);
}

/* ---------- Crear árbol ---------- */

function renderCreate() {
  clearTimers();
  disposeScene();
  currentView = { type: 'create' };
  applyTheme('midnight');
  if (lastCreated) {
    showCreated(lastCreated);
    return;
  }
  document.title = `${t('createTitle')} · Abeto`;
  mount(`
    <section class="page-narrow">
      <div class="card form-card">
        <p class="eyebrow">✦ Abeto 3D</p>
        <h1 class="page-title">${esc(t('createTitle'))}</h1>
        <p class="muted">${esc(t('createSub'))}</p>
        <form id="create-form" novalidate>
          <label class="field">
            <span>${esc(t('treeTitleLabel'))}</span>
            <input id="tree-title" name="title" type="text" maxlength="40" required autocomplete="off"
              placeholder="${esc(t('treeTitlePlaceholder'))}">
          </label>
          <button class="btn btn-primary btn-block" type="submit" id="create-btn">${esc(t('createBtn'))}</button>
          <p class="form-error" id="create-error" hidden></p>
        </form>
      </div>
    </section>`);

  const form = document.getElementById('create-form');
  const input = document.getElementById('tree-title');
  input.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('create-error');
    const btn = document.getElementById('create-btn');
    const title = input.value.replace(/\s+/g, ' ').trim();
    errEl.hidden = true;
    if (!title) {
      errEl.textContent = t('errorTitle');
      errEl.hidden = false;
      input.focus();
      return;
    }
    btn.disabled = true;
    btn.textContent = t('creating');
    try {
      const data = await rpc('abeto_create_tree', { p_title: title });
      try {
        sessionStorage.setItem(`owner:${data.slug}`, data.code);
      } catch {
        // Sin sesión: el enlace de dueño lleva el código.
      }
      lastCreated = data;
      showCreated(data);
    } catch (err) {
      errEl.textContent =
        err.code === 'rate_limited' ? t('errorRate') : err.code === 'invalid_title' ? t('errorTitle') : t('errorGeneric');
      errEl.hidden = false;
      btn.disabled = false;
      btn.textContent = t('createBtn');
    }
  });
}

function showCreated(tree) {
  document.title = `${t('createdTitle')} · Abeto`;
  const link = `${location.origin}/a/${tree.slug}`;
  const ownerLink = `${link}?codigo=${encodeURIComponent(tree.code)}`;
  mount(`
    <section class="page-narrow">
      <div class="card form-card success-card">
        <div class="success-icon">🎄</div>
        <h1 class="page-title">${esc(t('createdTitle'))}</h1>
        <p class="muted">${esc(t('createdSub'))}</p>
        <div class="result-block">
          <span class="field-label">${esc(t('yourLink'))}</span>
          <div class="copy-row">
            <input class="copy-input" id="out-link" readonly value="${esc(link)}" aria-label="${esc(t('yourLink'))}">
            <button type="button" class="btn btn-primary btn-sm" data-copy-value="${esc(link)}">${esc(t('copy'))}</button>
          </div>
        </div>
        <div class="result-block">
          <span class="field-label">${esc(t('yourCode'))}</span>
          <div class="copy-row">
            <input class="copy-input code-input" id="out-code" readonly value="${esc(tree.code)}" aria-label="${esc(t('yourCode'))}">
            <button type="button" class="btn btn-secondary btn-sm" data-copy-value="${esc(tree.code)}">${esc(t('copy'))}</button>
          </div>
        </div>
        <p class="tiny muted">${esc(t('codeNote'))}</p>
        <div class="success-actions">
          <a href="${esc(ownerLink)}" data-link class="btn btn-primary btn-block">${esc(t('goTree'))}</a>
          <a class="btn btn-secondary btn-block" target="_blank" rel="noopener" href="${esc(whatsappHref(link))}">${esc(t('shareWa'))}</a>
        </div>
      </div>
    </section>`);
}

/* ---------- Entrar con código ---------- */

function renderEnter() {
  clearTimers();
  disposeScene();
  currentView = { type: 'enter' };
  applyTheme('midnight');
  document.title = `${t('enterTitle')} · Abeto`;
  mount(`
    <section class="page-narrow">
      <div class="card form-card">
        <p class="eyebrow">✦ Abeto 3D</p>
        <h1 class="page-title">${esc(t('enterTitle'))}</h1>
        <p class="muted">${esc(t('enterSub'))}</p>
        <form id="enter-form" novalidate>
          <label class="field">
            <span>${esc(t('enterLabel'))}</span>
            <input id="code-input" name="code" class="code-entry" type="text" maxlength="8" required
              autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123">
          </label>
          <button class="btn btn-primary btn-block" type="submit" id="enter-btn">${esc(t('enterBtn'))}</button>
          <p class="form-error" id="enter-error" hidden></p>
          <p class="tiny muted center">${esc(t('enterHint'))}</p>
        </form>
      </div>
    </section>`);

  const form = document.getElementById('enter-form');
  const input = document.getElementById('code-input');
  input.addEventListener('input', () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });
  input.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('enter-error');
    const btn = document.getElementById('enter-btn');
    const code = input.value.trim().toUpperCase();
    errEl.hidden = true;
    if (!code) {
      errEl.textContent = t('enterError');
      errEl.hidden = false;
      input.focus();
      return;
    }
    btn.disabled = true;
    btn.textContent = t('entering');
    try {
      const data = await rpc('abeto_lookup', { p_code: code });
      try {
        sessionStorage.setItem(`owner:${data.slug}`, code);
      } catch {
        // Sin sesión: el código va en la URL.
      }
      navigate(`/a/${data.slug}?codigo=${encodeURIComponent(code)}`);
    } catch (err) {
      errEl.textContent = err.code === 'rate_limited' ? t('errorRate') : t('enterError');
      errEl.hidden = false;
      btn.disabled = false;
      btn.textContent = t('enterBtn');
      input.select();
    }
  });
}

/* ---------- Página del árbol ---------- */

function giftCardHTML(g, { opened, mine }) {
  const c = GIFT_COLORS[g.color] || GIFT_COLORS.red;
  const sticker = STICKER_MAP[g.sticker] || STICKER_MAP.gift;
  return `
    <button type="button" class="gift p-${esc(g.pattern)}${opened ? ' is-opened' : ''}" data-gift="${esc(g.id)}"
      style="--gift:${c.hex};--gift-dark:${c.dark};--gift-light:${c.light}"
      aria-label="${esc(t('ariaOpenGift', { name: g.sender }))}">
      <span class="gift-lid"></span>
      <span class="gift-ribbon"></span>
      <span class="gift-bow"></span>
      <span class="gift-sticker" aria-hidden="true">${sticker.emoji}</span>
      ${mine ? `<span class="gift-mine">${esc(t('yourGift'))}</span>` : ''}
      <span class="gift-tag">${esc(t('fromTag', { name: g.sender }))}</span>
      ${opened ? `<span class="gift-check" aria-hidden="true">✓</span>` : ''}
    </button>`;
}

function countdownHTML(openOn) {
  return `
    <div class="countdown-card card">
      <p class="countdown-title">${esc(t('countdownTitle'))}</p>
      <div class="countdown" id="countdown" data-open-on="${esc(openOn)}">
        <div class="cd-unit"><strong data-cd="d">0</strong><span>${esc(t('day'))}</span></div>
        <div class="cd-unit"><strong data-cd="h">00</strong><span>${esc(t('hour'))}</span></div>
        <div class="cd-unit"><strong data-cd="m">00</strong><span>${esc(t('min'))}</span></div>
        <div class="cd-unit"><strong data-cd="s">00</strong><span>${esc(t('sec'))}</span></div>
      </div>
      <p class="tiny muted center">${esc(t('openDateNote', { date: formatOpenDate(openOn) }))}</p>
    </div>`;
}

function ownerPanelHTML(data) {
  const code = data.code || treeState.code;
  const link = `${location.origin}/a/${data.slug}`;
  return `
    <section class="card owner-panel">
      <p class="muted small">${esc(t('ownerHint'))}</p>
      <div class="copy-row">
        <input class="copy-input" id="share-link" readonly value="${esc(link)}" aria-label="${esc(t('yourLink'))}">
        <button type="button" class="btn btn-primary btn-sm" data-copy-value="${esc(link)}">${esc(t('copy'))}</button>
      </div>
      <div class="owner-row">
        <div class="owner-code">
          <span class="field-label">${esc(t('secretCode'))}</span>
          <strong class="code-chip">${esc(code)}</strong>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-copy-value="${esc(code)}">${esc(t('copy'))}</button>
        <a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="${esc(whatsappHref(link))}">WhatsApp</a>
      </div>
      <p class="tiny muted">${esc(t('codeNote'))}</p>
    </section>`;
}

function giftFormHTML() {
  const colorSwatches = COLOR_IDS.map(
    (id, i) => `
      <button type="button" class="swatch${i === 0 ? ' is-active' : ''}" data-color="${id}"
        style="--sw:${GIFT_COLORS[id].hex};--sw-dark:${GIFT_COLORS[id].dark}"
        aria-label="${esc(t(GIFT_COLORS[id].label))}" title="${esc(t(GIFT_COLORS[id].label))}" aria-pressed="${i === 0 ? 'true' : 'false'}"></button>`
  ).join('');

  const patternBtns = PATTERNS.map(
    (p, i) => `
      <button type="button" class="pat-btn p-${p.id}${i === 0 ? ' is-active' : ''}" data-pattern="${p.id}"
        aria-label="${esc(t(p.label))}" title="${esc(t(p.label))}" aria-pressed="${i === 0 ? 'true' : 'false'}"></button>`
  ).join('');

  const stickerBtns = STICKERS.map(
    (s, i) => `
      <button type="button" class="sticker-opt${i === 0 ? ' is-active' : ''}" data-sticker="${s.id}"
        aria-label="${esc(t(s.label))}" title="${esc(t(s.label))}" aria-pressed="${i === 0 ? 'true' : 'false'}">${s.emoji}</button>`
  ).join('');

  return `
    <section class="card gift-form-card">
      <h2 class="card-title">${esc(t('giftFormTitle'))}</h2>
      <p class="muted small">${esc(t('giftFormSub'))}</p>
      <form id="gift-form" novalidate>
        <label class="field">
          <span>${esc(t('fromLabel'))}</span>
          <input name="from" type="text" maxlength="40" required autocomplete="name"
            placeholder="${esc(t('fromPlaceholder'))}">
        </label>
        <label class="field">
          <span>${esc(t('messageLabel'))} <em class="counter" id="msg-counter">0/500</em></span>
          <textarea name="message" rows="4" maxlength="500" required placeholder="${esc(t('messagePlaceholder'))}"></textarea>
        </label>
        <div class="field">
          <span>${esc(t('colorLabel'))}</span>
          <div class="swatches" role="group" aria-label="${esc(t('colorLabel'))}">${colorSwatches}</div>
        </div>
        <div class="field">
          <span>${esc(t('patternLabel'))}</span>
          <div class="patterns" role="group" aria-label="${esc(t('patternLabel'))}">${patternBtns}</div>
        </div>
        <div class="field">
          <span>${esc(t('stickerLabel'))}</span>
          <div class="stickers" role="group" aria-label="${esc(t('stickerLabel'))}">${stickerBtns}</div>
        </div>
        <button class="btn btn-primary btn-block" type="submit" id="gift-btn">${esc(t('sendGift'))}</button>
        <p class="form-error" id="gift-error" hidden></p>
      </form>
    </section>`;
}

function pillGroupHTML(group, options, current) {
  return options
    .map((o) => {
      const on = o.id === current;
      const sw = o.swatch ? `<span class="opt-swatch" style="${o.swatch}"></span>` : '';
      return `<button type="button" class="opt${on ? ' is-active' : ''}" data-style-group="${group}"
        data-style-value="${o.id}" aria-pressed="${on ? 'true' : 'false'}">${sw}<span>${esc(t(o.label))}</span></button>`;
    })
    .join('');
}

function customizePanelHTML(data) {
  const s = data.style;
  const lightsOn = s.lights;
  return `
    <section class="card custom-panel" id="custom-panel">
      <div class="custom-head">
        <div>
          <span class="badge">★ ${esc(t('ownerBadge'))}</span>
          <h2 class="card-title">${esc(t('customizeTitle'))}</h2>
          <p class="muted small">${esc(t('customizeSub'))}</p>
        </div>
        <span class="save-status" id="save-status" aria-live="polite"></span>
      </div>

      <div class="custom-grid">
        <div class="custom-options">
          <div class="opt-group">
            <span class="field-label">${esc(t('customizeTheme'))}</span>
            <div class="opt-row">${pillGroupHTML('theme', STYLE_OPTIONS.theme, s.theme)}</div>
          </div>
          <div class="opt-group">
            <span class="field-label">${esc(t('customizeTree'))}</span>
            <div class="opt-row">${pillGroupHTML('tree', STYLE_OPTIONS.tree, s.tree)}</div>
          </div>
          <div class="opt-group">
            <span class="field-label">${esc(t('customizeTopper'))}</span>
            <div class="opt-row">${pillGroupHTML('topper', STYLE_OPTIONS.topper, s.topper)}</div>
          </div>
          <div class="opt-group">
            <span class="field-label">${esc(t('customizeShape'))}</span>
            <div class="opt-row">${pillGroupHTML('shape', STYLE_OPTIONS.shape, s.shape)}</div>
          </div>
          <div class="opt-group">
            <span class="field-label">${esc(t('customizeLights'))}</span>
            <div class="opt-row">
              <button type="button" class="opt${lightsOn ? ' is-active' : ''}" data-style-group="lights" data-style-value="true" aria-pressed="${lightsOn ? 'true' : 'false'}"><span>${esc(t('customizeLightsOn'))}</span></button>
              <button type="button" class="opt${!lightsOn ? ' is-active' : ''}" data-style-group="lights" data-style-value="false" aria-pressed="${!lightsOn ? 'true' : 'false'}"><span>${esc(t('customizeLightsOff'))}</span></button>
            </div>
          </div>
        </div>

        <form class="custom-meta" id="meta-form" novalidate>
          <label class="field">
            <span>${esc(t('customizeTitleLabel'))}</span>
            <input id="edit-title" name="title" type="text" maxlength="40" required value="${esc(data.title)}" autocomplete="off">
          </label>
          <label class="field">
            <span>${esc(t('customizeDateLabel'))}</span>
            <input id="edit-date" name="date" type="date" value="${esc(data.openOn)}" min="${esc(todayISO())}" required>
          </label>
          <p class="tiny muted">${esc(t('customizeDateHint'))}</p>
          <button type="submit" class="btn btn-primary btn-block" id="meta-save">${esc(t('customizeSave'))}</button>
          <p class="form-error" id="meta-error" hidden></p>
        </form>
      </div>
    </section>`;
}

async function renderTree(slug) {
  clearTimers();
  disposeScene();
  currentView = { type: 'tree', slug };

  const codeFromUrl = new URLSearchParams(location.search).get('codigo') || '';
  let storedCode = '';
  try {
    storedCode = sessionStorage.getItem(`owner:${slug}`) || '';
  } catch {
    // Sin sesión.
  }
  const code = (codeFromUrl || storedCode).trim().toUpperCase();

  let raw;
  try {
    raw = await rpc('abeto_get_tree', { p_slug: slug, p_code: code || null });
  } catch (err) {
    if (currentView && currentView.type === 'tree' && currentView.slug === slug) renderNotFound();
    return;
  }
  if (!currentView || currentView.type !== 'tree' || currentView.slug !== slug) return;

  const data = {
    slug: raw.slug,
    title: raw.title,
    style: normalizeStyle(raw.style),
    openOn: raw.open_on,
    isOpen: !!raw.is_open,
    owner: !!raw.owner,
    code: raw.code || '',
    gifts: (raw.gifts || []).map(normalizeGift),
  };
  if (data.owner && code) {
    try {
      sessionStorage.setItem(`owner:${slug}`, code);
    } catch {
      // Sin sesión.
    }
  }
  treeState.data = data;
  treeState.code = data.owner ? data.code || code : '';

  applyTheme(data.style.theme);
  document.title = `${t('treeOf')} ${data.title} · Abeto`;

  const openDateLabel = formatOpenDate(data.openOn);
  const owner = data.owner;
  const shareLink = `${location.origin}/a/${data.slug}`;
  const mine = loadSet(`abeto:mine:${slug}`);
  const opened = loadSet(`abeto:opened:${slug}`);

  const giftsHTML = data.gifts.length
    ? data.gifts.map((g) => giftCardHTML(g, { opened: opened.has(g.id), mine: mine.has(g.id) })).join('')
    : `<div class="empty-state">
         <span class="empty-icon" aria-hidden="true">🎁</span>
         <p>${esc(t(owner ? 'noGiftsOwner' : 'noGiftsGuest'))}</p>
       </div>`;

  const sideHTML = owner ? ownerPanelHTML(data) : data.isOpen ? '' : giftFormHTML();

  const topSideHTML = data.isOpen
    ? owner
      ? `<div class="card open-banner">
           <strong>🎉 ${esc(t('openBannerOwner'))}</strong>
           <span class="muted small">${esc(t('openHintOwner'))}</span>
         </div>`
      : `<div class="card open-banner">
           <strong>🎉 ${esc(t('openNowTitle'))}</strong>
           <span class="muted small">${esc(t('openNowGuest'))}</span>
           <a class="btn btn-primary btn-sm" href="/entrar" data-link>${esc(t('openBannerBtn'))}</a>
         </div>`
    : countdownHTML(data.openOn);

  mount(`
    <section class="tree-head">
      <p class="eyebrow">✦ ${esc(t('openDateNote', { date: openDateLabel }))}</p>
      <h1 class="tree-title">${esc(t('treeOf'))} <em>${esc(data.title)}</em></h1>
      <div class="tree-meta">
        <span class="chip">${esc(data.gifts.length === 1 ? t('giftOne') : t('giftMany', { n: data.gifts.length }))}</span>
        ${data.isOpen
          ? `<span class="chip chip-open">${esc(t('openChip'))}</span>`
          : `<span class="chip">${esc(t('openDateNote', { date: openDateLabel }))}</span>`}
        <span class="chip chip-3d">3D</span>
      </div>
    </section>

    <div class="tree-layout">
      <div class="tree-stage">
        ${sceneBoxHTML('scene-tree')}
      </div>
      <aside class="tree-side">
        ${topSideHTML}
        ${sideHTML}
      </aside>
    </div>

    ${owner ? customizePanelHTML(data) : ''}

    <section class="gifts-section">
      <div class="section-head">
        <h2>${esc(t('giftsTitle'))} <span class="count-pill">${data.gifts.length}</span></h2>
        <div class="share-actions">
          <a class="icon-btn" target="_blank" rel="noopener" href="${esc(whatsappHref(shareLink))}">WhatsApp</a>
          <button type="button" class="icon-btn" data-copy-value="${esc(shareLink)}">${esc(t('copyLink'))}</button>
        </div>
      </div>
      <div class="gift-grid">${giftsHTML}</div>
    </section>`);

  mountScene(document.getElementById('scene-tree'), data.style, data.gifts, true);
  startCountdown(data.openOn, slug, data.isOpen);
  if (document.getElementById('gift-form')) bindGiftForm(slug);
  if (owner) bindCustomize(data);
}

function bindGiftForm(slug) {
  const form = document.getElementById('gift-form');
  if (!form) return;
  let selectedColor = COLOR_IDS[0];
  let selectedPattern = PATTERN_IDS[0];
  let selectedSticker = STICKER_IDS[0];

  const singleSelect = (selector, attr, onPick) => {
    const btns = form.querySelectorAll(selector);
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        onPick(btn.dataset[attr]);
      });
    });
  };
  singleSelect('.swatch', 'color', (v) => (selectedColor = v));
  singleSelect('.pat-btn', 'pattern', (v) => (selectedPattern = v));
  singleSelect('.sticker-opt', 'sticker', (v) => (selectedSticker = v));

  const msg = form.querySelector('textarea[name="message"]');
  const counter = document.getElementById('msg-counter');
  msg.addEventListener('input', () => {
    counter.textContent = `${msg.value.length}/500`;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('gift-error');
    const btn = document.getElementById('gift-btn');
    const fromInput = form.querySelector('input[name="from"]');
    const from = fromInput.value.replace(/\s+/g, ' ').trim();
    const message = msg.value.trim();
    errEl.hidden = true;
    if (!from || !message) {
      errEl.textContent = t('giftError');
      errEl.hidden = false;
      (!from ? fromInput : msg).focus();
      return;
    }
    btn.disabled = true;
    btn.textContent = t('sending');
    try {
      const res = await rpc('abeto_add_gift', {
        p_slug: slug,
        p_sender: from,
        p_message: message,
        p_color: selectedColor,
        p_pattern: selectedPattern,
        p_sticker: selectedSticker,
      });
      const mine = loadSet(`abeto:mine:${slug}`);
      mine.add(res.gift.id);
      saveSet(`abeto:mine:${slug}`, mine);
      await renderTree(slug);
      if (currentView && currentView.type === 'tree' && currentView.slug === slug) {
        toast(t('giftSent'));
        const grid = document.querySelector('.gift-grid');
        if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } catch (err) {
      errEl.textContent =
        err.code === 'rate_limited'
          ? t('errorRate')
          : err.code === 'tree_full'
            ? t('giftFull')
            : t('giftError');
      errEl.hidden = false;
      btn.disabled = false;
      btn.textContent = t('sendGift');
    }
  });
}

function queueStyleSave(slug, code, style) {
  const status = document.getElementById('save-status');
  if (status) {
    status.textContent = t('customizeSaving');
    status.dataset.state = 'saving';
  }
  clearTimeout(styleSaveTimer);
  styleSaveTimer = setTimeout(async () => {
    const seq = ++styleSaveSeq;
    try {
      await rpc('abeto_update_tree', { p_slug: slug, p_code: code, p_style: style });
      if (seq !== styleSaveSeq) return;
      const st = document.getElementById('save-status');
      if (st) {
        st.textContent = t('customizeSaved');
        st.dataset.state = 'saved';
      }
    } catch {
      if (seq !== styleSaveSeq) return;
      const st = document.getElementById('save-status');
      if (st) {
        st.textContent = t('customizeError');
        st.dataset.state = 'error';
      }
    }
  }, 450);
}

function bindCustomize(data) {
  const panel = document.getElementById('custom-panel');
  if (!panel) return;
  const slug = data.slug;
  const style = { ...data.style };

  panel.querySelectorAll('[data-style-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.dataset.styleGroup;
      const value = btn.dataset.styleValue;
      if (group === 'lights') style.lights = value === 'true';
      else if (group in style) style[group] = value;
      panel.querySelectorAll(`[data-style-group="${group}"]`).forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (treeState.data && treeState.data.slug === slug) treeState.data.style = style;
      applyTheme(style.theme);
      if (scene) scene.setStyle(style);
      queueStyleSave(slug, treeState.code, style);
    });
  });

  const form = document.getElementById('meta-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('meta-error');
    const btn = document.getElementById('meta-save');
    const title = document.getElementById('edit-title').value.replace(/\s+/g, ' ').trim();
    const date = document.getElementById('edit-date').value;
    errEl.hidden = true;
    if (!title) {
      errEl.textContent = t('errorTitle');
      errEl.hidden = false;
      return;
    }
    btn.disabled = true;
    btn.textContent = t('customizeSaving');
    try {
      await rpc('abeto_update_tree', {
        p_slug: slug,
        p_code: treeState.code,
        p_title: title,
        p_open_on: date || null,
        p_style: style,
      });
      toast(t('customizeSaved'));
      await renderTree(slug);
    } catch (err) {
      errEl.textContent = err.code === 'invalid_date' ? t('customizeDateError') : t('errorGeneric');
      errEl.hidden = false;
      btn.disabled = false;
      btn.textContent = t('customizeSave');
    }
  });
}

function startCountdown(openOn, slug, isOpen) {
  const el = document.getElementById('countdown');
  if (!el || isOpen) return;
  const target = new Date(`${openOn}T00:00:00`).getTime();
  if (Number.isNaN(target)) return;

  const set = (k, v) => {
    const n = el.querySelector(`[data-cd="${k}"]`);
    if (n) n.textContent = v;
  };

  const tick = () => {
    const diff = target - Date.now();
    if (diff <= 0) {
      ['d', 'h', 'm', 's'].forEach((k) => set(k, k === 'd' ? '0' : '00'));
      clearInterval(activeTimer);
      activeTimer = null;
      if (countdownReloadedFor !== slug) {
        countdownReloadedFor = slug;
        setTimeout(() => {
          if (currentView && currentView.type === 'tree' && currentView.slug === slug) renderTree(slug);
        }, 1500);
      }
      return;
    }
    const secs = Math.floor(diff / 1000);
    set('d', String(Math.floor(secs / 86400)));
    set('h', String(Math.floor((secs % 86400) / 3600)).padStart(2, '0'));
    set('m', String(Math.floor((secs % 3600) / 60)).padStart(2, '0'));
    set('s', String(secs % 60).padStart(2, '0'));
  };

  tick();
  activeTimer = setInterval(tick, 1000);
}

/* ---------- Abrir regalos ---------- */

function lockedModalHTML(title, text, withEnter) {
  return `
    <div class="modal-lock-icon" aria-hidden="true">🔒</div>
    <h2 class="modal-title">${esc(title)}</h2>
    <p class="muted center">${esc(text)}</p>
    <div class="modal-actions">
      ${withEnter ? `<a href="/entrar" data-link class="btn btn-primary">${esc(t('openBannerBtn'))}</a>` : ''}
      <button type="button" class="btn btn-secondary" data-close>${esc(t('close'))}</button>
    </div>`;
}

function showGiftModal(gift) {
  const c = GIFT_COLORS[gift.color] || GIFT_COLORS.red;
  const pattern = PATTERN_IDS.includes(gift.pattern) ? gift.pattern : 'plain';
  const sticker = STICKER_MAP[gift.sticker] || STICKER_MAP.gift;
  showModal(
    `
    <div class="gift-modal-head p-${pattern}" style="--gift:${c.hex};--gift-dark:${c.dark};--gift-light:${c.light}" aria-hidden="true">${sticker.emoji}</div>
    <p class="eyebrow center">${esc(t('giftFrom', { name: gift.sender }))}</p>
    <blockquote class="gift-message">${esc(gift.message)}</blockquote>
    <div class="modal-actions">
      <button type="button" class="btn btn-primary" data-close data-autofocus>${esc(t('close'))}</button>
    </div>`,
    { confetti: true }
  );
}

async function onGiftClick(giftId) {
  const data = treeState.data;
  if (!data) return;
  const gift = data.gifts.find((g) => g.id === giftId);
  if (!gift) return;
  const openDateLabel = formatOpenDate(data.openOn);

  if (!data.isOpen) {
    const text = data.owner ? t('lockedText', { date: openDateLabel }) : t('lockedGuest', { date: openDateLabel });
    showModal(lockedModalHTML(t('lockedTitle'), text, false));
    return;
  }

  if (!data.owner) {
    showModal(lockedModalHTML(t('openNowTitle'), t('openNowGuest'), true));
    return;
  }

  try {
    const res = await rpc('abeto_open_gift', { p_slug: data.slug, p_code: treeState.code, p_gift: giftId });
    const opened = loadSet(`abeto:opened:${data.slug}`);
    opened.add(giftId);
    saveSet(`abeto:opened:${data.slug}`, opened);
    if (treeState.data && treeState.data.slug === data.slug) {
      const card = document.querySelector(`[data-gift="${giftId}"]`);
      if (card) {
        card.classList.add('is-opened');
        if (!card.querySelector('.gift-check')) {
          const check = document.createElement('span');
          check.className = 'gift-check';
          check.setAttribute('aria-hidden', 'true');
          check.textContent = '✓';
          card.appendChild(check);
        }
      }
    }
    showGiftModal({
      id: res.gift.id,
      sender: res.gift.sender,
      message: res.gift.message,
      color: res.gift.color,
      pattern: res.gift.pattern,
      sticker: res.gift.sticker,
    });
  } catch (err) {
    if (err.code === 'locked') {
      const d = err.data && err.data.open_on ? formatOpenDate(err.data.open_on) : openDateLabel;
      showModal(lockedModalHTML(t('lockedTitle'), t('lockedText', { date: d }), false));
    } else if (err.code === 'not_owner') {
      showModal(lockedModalHTML(t('openNowTitle'), t('openNowGuest'), true));
    } else {
      toast(t('giftOpenError'));
    }
  }
}

/* ---------- Navegación ---------- */

function renderRoute() {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/') renderLanding();
  else if (path === '/crear') renderCreate();
  else if (path === '/entrar') renderEnter();
  else {
    const m = path.match(/^\/a\/([a-zA-Z0-9]{4,20})$/);
    if (m) renderTree(m[1].toLowerCase());
    else renderNotFound();
  }
}

function navigate(path) {
  closeModal();
  if (path.split('?')[0] !== '/crear') lastCreated = null;
  history.pushState({}, '', path);
  renderRoute();
  window.scrollTo(0, 0);
}

function setLang(next) {
  if (!SUPPORTED.includes(next) || next === lang) return;
  lang = next;
  try {
    localStorage.setItem('abeto-lang', lang);
  } catch {
    // Sin almacenamiento.
  }
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-lang]').forEach((b) => {
    const on = b.dataset.lang === lang;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  applyStaticI18n();
  closeModal();
  renderRoute();
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-link]');
  if (link) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(link.getAttribute('href'));
    return;
  }

  const langBtn = e.target.closest('[data-lang]');
  if (langBtn) {
    setLang(langBtn.dataset.lang);
    return;
  }

  const copyBtn = e.target.closest('[data-copy-value]');
  if (copyBtn) {
    copyText(copyBtn.dataset.copyValue);
    return;
  }

  if (e.target.classList.contains('modal-overlay') || e.target.closest('[data-close]')) {
    closeModal();
    return;
  }

  const giftEl = e.target.closest('[data-gift]');
  if (giftEl) onGiftClick(giftEl.dataset.gift);
});

window.addEventListener('popstate', () => {
  closeModal();
  renderRoute();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

/* ---------- Inicio ---------- */

document.documentElement.lang = lang;
document.querySelectorAll('[data-lang]').forEach((b) => {
  const on = b.dataset.lang === lang;
  b.classList.toggle('is-active', on);
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
});
applyStaticI18n();
renderRoute();
