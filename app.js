'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'kr-delivery-box.language';
const stateStorageKey = 'kr-delivery-box.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

let toastTimer = 0;
let undoSnapshot = null;

function hideToast() {
  clearTimeout(toastTimer);
  if (!toast) return;
  toast.classList.remove('show');
  if (toastUndo) toastUndo.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (toastUndo) {
    toastUndo.hidden = !options.onUndo;
    toastUndo.onclick = options.onUndo
      ? () => {
          const fn = options.onUndo;
          hideToast();
          fn();
        }
      : null;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

const PRESETS = {
  pouch: { width: 25, depth: 18, height: 4, weight: 350, unit: 'g' },
  box1: { width: 22, depth: 19, height: 9, weight: 800, unit: 'g' },
  box2: { width: 27, depth: 18, height: 15, weight: 1.8, unit: 'kg' },
  box3: { width: 34, depth: 25, height: 21, weight: 4, unit: 'kg' },
  box4: { width: 41, depth: 31, height: 28, weight: 8, unit: 'kg' },
  box5: { width: 48, depth: 38, height: 34, weight: 15, unit: 'kg' }
};

const DEFAULT_STATE = {
  schemaVersion: 1,
  width: 27,
  depth: 18,
  height: 15,
  weight: 1200,
  unit: 'g',
  zone: 'same'
};

function sanitizeNumber(v, fallback, min = 0, max = 50000) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return n;
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_STATE };
    return {
      schemaVersion: 1,
      width: sanitizeNumber(parsed.width, DEFAULT_STATE.width, 0, 300),
      depth: sanitizeNumber(parsed.depth, DEFAULT_STATE.depth, 0, 300),
      height: sanitizeNumber(parsed.height, DEFAULT_STATE.height, 0, 300),
      weight: sanitizeNumber(parsed.weight, DEFAULT_STATE.weight, 0, 50000),
      unit: parsed.unit === 'kg' ? 'kg' : 'g',
      zone: parsed.zone === 'jeju' ? 'jeju' : 'same'
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function readHashState() {
  const hash = typeof location !== 'undefined' ? location.hash : '';
  if (!hash || hash.length < 2) return null;
  const params = new URLSearchParams(hash.slice(1));
  if (![...params.keys()].some(k => ['w', 'd', 'h', 'wt', 'u', 'z'].includes(k))) return null;
  const base = loadSavedState();
  return {
    schemaVersion: 1,
    width: params.has('w') ? sanitizeNumber(params.get('w'), base.width, 0, 300) : base.width,
    depth: params.has('d') ? sanitizeNumber(params.get('d'), base.depth, 0, 300) : base.depth,
    height: params.has('h') ? sanitizeNumber(params.get('h'), base.height, 0, 300) : base.height,
    weight: params.has('wt') ? sanitizeNumber(params.get('wt'), base.weight, 0, 50000) : base.weight,
    unit: params.get('u') === 'kg' ? 'kg' : (params.get('u') === 'g' ? 'g' : base.unit),
    zone: params.get('z') === 'jeju' ? 'jeju' : (params.get('z') === 'same' ? 'same' : base.zone)
  };
}

let fromExternalHash = false;
let state = (() => {
  const h = readHashState();
  if (h) {
    fromExternalHash = true;
    return h;
  }
  return loadSavedState();
})();

function saveState() {
  if (fromExternalHash) return;
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {}
}

// Pure rate computation engine (2025-2026 official published rates).
const POST_TIERS = [
  { maxG: 3000, maxCm: 80, same: 4000, jeju: 6500, wLabel: '~3kg', sLabel: '~80cm' },
  { maxG: 5000, maxCm: 100, same: 4500, jeju: 7000, wLabel: '3~5kg', sLabel: '80~100cm' },
  { maxG: 7000, maxCm: 120, same: 5000, jeju: 7500, wLabel: '5~7kg', sLabel: '100~120cm' },
  { maxG: 10000, maxCm: 160, same: 6000, jeju: 8500, wLabel: '7~10kg', sLabel: '120~160cm' },
  { maxG: 15000, maxCm: 160, same: 7000, jeju: 9500, wLabel: '10~15kg', sLabel: '120~160cm' },
  { maxG: 20000, maxCm: 160, same: 8000, jeju: 10500, wLabel: '15~20kg', sLabel: '120~160cm' },
  { maxG: 25000, maxCm: 160, same: 11000, jeju: 13500, wLabel: '20~25kg', sLabel: '120~160cm' },
  { maxG: 30000, maxCm: 160, same: 13000, jeju: 15500, wLabel: '25~30kg', sLabel: '120~160cm' }
];

function computeRates({ width, depth, height, weight, unit, zone }) {
  const w = Number(width) || 0;
  const d = Number(depth) || 0;
  const h = Number(height) || 0;
  const rawWeight = Number(weight) || 0;
  const weightGrams = Math.round((unit === 'kg' ? rawWeight * 1000 : rawWeight) * 1000) / 1000;
  const sumCm = Math.round((w + d + h) * 10) / 10;
  const maxSideCm = Math.round(Math.max(w, d, h) * 10) / 10;
  const valid = w > 0 && d > 0 && h > 0 && weightGrams > 0;

  if (!valid) {
    return { valid: false, sumCm, maxSideCm, weightGrams, cu: null, gs25: null, post: null, bestKey: null };
  }

  // CU Budget Parcel: sum <= 100 cm, maxSide < 100 cm, weight <= 5000 g
  const cuReasons = [];
  if (sumCm > 100) cuReasons.push({ type: 'sum', limit: 100 });
  if (maxSideCm >= 100) cuReasons.push({ type: 'side', limit: 100 });
  if (weightGrams > 5000) cuReasons.push({ type: 'weight', limitG: 5000 });
  let cu = { eligible: cuReasons.length === 0, reasons: cuReasons, price: null, tier: '' };
  if (cu.eligible) {
    if (weightGrams <= 500) {
      cu.tier = '~500g';
      cu.price = zone === 'jeju' ? 3500 : 1800;
    } else if (weightGrams <= 1000) {
      cu.tier = '500g~1kg';
      cu.price = zone === 'jeju' ? 3800 : 2100;
    } else {
      cu.tier = '1~5kg';
      cu.price = zone === 'jeju' ? 4400 : 2700;
    }
  }

  // GS25 Half-Price: sum <= 80 cm, weight <= 5000 g
  const gsReasons = [];
  if (sumCm > 80) gsReasons.push({ type: 'sum', limit: 80 });
  if (weightGrams > 5000) gsReasons.push({ type: 'weight', limitG: 5000 });
  let gs25 = { eligible: gsReasons.length === 0, reasons: gsReasons, price: null, tier: '' };
  if (gs25.eligible) {
    if (weightGrams <= 500) {
      gs25.tier = '~500g';
      gs25.price = zone === 'jeju' ? 3600 : 1900;
    } else if (weightGrams <= 1000) {
      gs25.tier = '500g~1kg';
      gs25.price = zone === 'jeju' ? 4000 : 2300;
    } else {
      gs25.tier = '1~5kg';
      gs25.price = zone === 'jeju' ? 4400 : 2700;
    }
  }

  // Korea Post Registered Counter Parcel: sum <= 160 cm, maxSide <= 100 cm, weight <= 30000 g
  const postReasons = [];
  if (sumCm > 160) postReasons.push({ type: 'sum', limit: 160 });
  if (maxSideCm > 100) postReasons.push({ type: 'side', limit: 100 });
  if (weightGrams > 30000) postReasons.push({ type: 'weight', limitG: 30000 });
  let post = { eligible: postReasons.length === 0, reasons: postReasons, price: null, regularPrice: null, preRegPrice: null, basis: '', basisTier: '' };
  if (post.eligible) {
    const wIdx = POST_TIERS.findIndex(t => weightGrams <= t.maxG);
    let sIdx = 3;
    if (sumCm <= 80) sIdx = 0;
    else if (sumCm <= 100) sIdx = 1;
    else if (sumCm <= 120) sIdx = 2;
    const idx = Math.max(wIdx, sIdx);
    const tier = POST_TIERS[idx];
    post.regularPrice = tier.same;
    post.price = zone === 'jeju' ? tier.jeju : tier.same;
    post.preRegPrice = Math.round((post.price * 0.97) / 10) * 10;
    if (wIdx > sIdx) {
      post.basis = 'weight';
      post.basisTier = tier.wLabel;
    } else if (sIdx > wIdx) {
      post.basis = 'size';
      post.basisTier = tier.sLabel;
    } else {
      post.basis = 'both';
      post.basisTier = tier.wLabel + ' · ' + tier.sLabel;
    }
  }

  const eligible = [
    { key: 'cu', item: cu },
    { key: 'gs25', item: gs25 },
    { key: 'post', item: post }
  ].filter(x => x.item.eligible);

  let bestPrice = Infinity;
  for (const x of eligible) {
    if (x.item.price < bestPrice) bestPrice = x.item.price;
  }
  const bestKeys = eligible.filter(x => x.item.price === bestPrice).map(x => x.key);

  return { valid: true, sumCm, maxSideCm, weightGrams, cu, gs25, post, bestPrice, bestKeys };
}

function activeLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatWon(amount, lang) {
  const num = Number(amount).toLocaleString(lang === 'ko' ? 'ko-KR' : 'en-US');
  return lang === 'ko' ? `${num}원` : `₩${num}`;
}

function formatWeight(grams) {
  if (grams >= 1000) {
    const kg = Math.round((grams / 1000) * 100) / 100;
    return `${kg} kg`;
  }
  return `${Math.round(grams)} g`;
}

function formatReasons(reasons, res, t) {
  return reasons.map(r => {
    if (r.type === 'sum') return t.reasonSum.replace('{sum}', res.sumCm).replace('{limit}', r.limit);
    if (r.type === 'side') return t.reasonSide.replace('{side}', res.maxSideCm).replace('{limit}', r.limit);
    return t.reasonWeight.replace('{wt}', formatWeight(res.weightGrams)).replace('{limit}', formatWeight(r.limitG));
  }).join(' · ');
}

function render() {
  const lang = activeLang();
  const t = messages[lang];
  const res = computeRates(state);

  // Sync inputs if needed (avoid overwriting active typing cursor unless preset/reset)
  el('sumReadout').textContent = `${res.sumCm.toFixed(1)} cm`;
  el('maxSideReadout').textContent = `${res.maxSideCm.toFixed(1)} cm`;
  el('weightSummary').textContent = res.weightGrams > 0 ? formatWeight(res.weightGrams) : '0 g';

  el('unitG').setAttribute('aria-pressed', String(state.unit === 'g'));
  el('unitKg').setAttribute('aria-pressed', String(state.unit === 'kg'));
  el('zoneSame').setAttribute('aria-pressed', String(state.zone === 'same'));
  el('zoneJeju').setAttribute('aria-pressed', String(state.zone === 'jeju'));

  // Highlight matching preset chip
  for (const btn of document.querySelectorAll('#presetChips .chip')) {
    const p = PRESETS[btn.dataset.preset];
    const pGrams = p.unit === 'kg' ? p.weight * 1000 : p.weight;
    const matched = Number(state.width) === p.width &&
      Number(state.depth) === p.depth &&
      Number(state.height) === p.height &&
      Math.round(res.weightGrams) === Math.round(pGrams);
    btn.classList.toggle('is-active', matched);
  }

  // Gauge fill (up to 160 cm)
  const fill = el('gaugeFill');
  const pct = Math.min(100, (res.sumCm / 160) * 100);
  fill.style.width = `${pct}%`;
  fill.classList.toggle('is-warn', res.sumCm > 160 || res.maxSideCm > 100);

  const banner = el('bestBanner');
  banner.classList.remove('is-warn', 'is-empty');

  if (!res.valid) {
    banner.classList.add('is-empty');
    banner.textContent = t.enterPrompt;
    for (const key of ['cu', 'gs25', 'post']) {
      el(`card-${key}`).classList.remove('is-best', 'is-ineligible');
      el(`badge-${key}`).hidden = true;
      el(`price-${key}`).textContent = '—';
      el(`detail-${key}`).textContent = '';
    }
    return;
  }

  // Render each carrier card
  const renderCard = (key, data, detailText) => {
    const card = el(`card-${key}`);
    const badge = el(`badge-${key}`);
    const priceEl = el(`price-${key}`);
    const detailEl = el(`detail-${key}`);
    const isBest = data.eligible && res.bestKeys.includes(key);
    card.classList.toggle('is-best', isBest);
    card.classList.toggle('is-ineligible', !data.eligible);
    badge.hidden = !isBest;
    if (data.eligible) {
      priceEl.textContent = formatWon(data.price, lang);
      detailEl.textContent = detailText;
    } else {
      priceEl.textContent = t.ineligible;
      detailEl.textContent = formatReasons(data.reasons, res, t);
    }
  };

  const cuDetail = state.zone === 'jeju'
    ? t.cvsJejuEta.replace('{tier}', res.cu.tier)
    : t.cvsSameEta.replace('{tier}', res.cu.tier);
  renderCard('cu', res.cu, cuDetail);

  const gsDetail = state.zone === 'jeju'
    ? t.cvsJejuEta.replace('{tier}', res.gs25.tier)
    : t.gsSameEta.replace('{tier}', res.gs25.tier);
  renderCard('gs25', res.gs25, gsDetail);

  let postDetail = '';
  if (res.post.eligible) {
    const basisMap = { weight: t.basisWeight, size: t.basisSize, both: t.basisBoth };
    const basisStr = basisMap[res.post.basis].replace('{tier}', res.post.basisTier);
    postDetail = state.zone === 'jeju'
      ? t.postEtaJeju.replace('{basis}', basisStr).replace('{regular}', formatWon(res.post.regularPrice, lang))
      : t.postEtaSame.replace('{basis}', basisStr).replace('{pre}', formatWon(res.post.preRegPrice, lang));
  }
  renderCard('post', res.post, postDetail);

  if (res.bestKeys.length === 0) {
    banner.classList.add('is-warn');
    banner.textContent = t.allExceeded;
  } else {
    const nameMap = { cu: t.cuName, gs25: t.gsName, post: t.postName };
    const bestNames = res.bestKeys.map(k => nameMap[k]).join(' / ');
    let msg = t.bestSummary
      .replace('{carrier}', bestNames)
      .replace('{price}', formatWon(res.bestPrice, lang));
    if (res.post.eligible && res.bestPrice < res.post.price) {
      msg += t.saveVsPost.replace('{diff}', formatWon(res.post.price - res.bestPrice, lang));
    } else if (res.bestKeys.length === 1 && res.bestKeys[0] === 'post') {
      msg += t.postOnlyNote;
    }
    banner.textContent = msg;
  }
}

function syncInputsFromState() {
  el('width').value = state.width;
  el('depth').value = state.depth;
  el('height').value = state.height;
  el('weight').value = state.weight;
}

function buildSharePayload() {
  const lang = activeLang();
  const t = messages[lang];
  const res = computeRates(state);
  const url = location.protocol === 'file:'
    ? ''
    : (() => {
        const u = new URL(location.href);
        u.hash = new URLSearchParams({
          w: String(state.width),
          d: String(state.depth),
          h: String(state.height),
          wt: String(state.weight),
          u: state.unit,
          z: state.zone
        }).toString();
        return u.toString();
      })();

  const lines = [
    `${t.appName} (${t.zoneSame && state.zone === 'jeju' ? t.zoneJeju : t.zoneSame})`,
    `${state.width} × ${state.depth} × ${state.height} cm (${t.sumLabel} ${res.sumCm} cm) · ${formatWeight(res.weightGrams)}`,
    `- ${t.cuName}: ${res.cu?.eligible ? formatWon(res.cu.price, lang) : t.ineligible}`,
    `- ${t.gsName}: ${res.gs25?.eligible ? formatWon(res.gs25.price, lang) : t.ineligible}`,
    `- ${t.postName}: ${res.post?.eligible ? formatWon(res.post.price, lang) : t.ineligible}`
  ];
  if (url) lines.push(url);
  return { title: t.appName, text: lines.join('\n'), url };
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

// Language setup (follows webapp-kit contract)
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function translate() {
  const code = activeLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appName;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    const raw = t[key];
    if (typeof raw !== 'string') continue;
    if (raw.includes('**')) {
      const parts = raw.split(/\*\*([^*]+)\*\*/g);
      node.replaceChildren();
      parts.forEach((part, idx) => {
        if (idx % 2 === 1) {
          const strong = document.createElement('strong');
          strong.textContent = part;
          node.appendChild(strong);
        } else if (part) {
          node.appendChild(document.createTextNode(part));
        }
      });
    } else {
      node.textContent = raw;
    }
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'kr-delivery-box', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

// Wire input handlers
for (const [id, key, max] of [['width', 'width', 300], ['depth', 'depth', 300], ['height', 'height', 300], ['weight', 'weight', 50000]]) {
  el(id).addEventListener('input', e => {
    fromExternalHash = false;
    const val = e.target.value === '' ? 0 : sanitizeNumber(e.target.value, 0, 0, max);
    state[key] = val;
    saveState();
    render();
  });
}

el('unitG').onclick = () => {
  if (state.unit === 'g') return;
  fromExternalHash = false;
  state.weight = Math.round(state.weight * 1000);
  state.unit = 'g';
  el('weight').value = state.weight;
  saveState();
  render();
};

el('unitKg').onclick = () => {
  if (state.unit === 'kg') return;
  fromExternalHash = false;
  state.weight = Math.round((state.weight / 1000) * 1000) / 1000;
  state.unit = 'kg';
  el('weight').value = state.weight;
  saveState();
  render();
};

el('zoneSame').onclick = () => {
  fromExternalHash = false;
  state.zone = 'same';
  saveState();
  render();
};

el('zoneJeju').onclick = () => {
  fromExternalHash = false;
  state.zone = 'jeju';
  saveState();
  render();
};

for (const btn of document.querySelectorAll('#presetChips .chip')) {
  btn.onclick = () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    fromExternalHash = false;
    state = { ...state, ...p };
    syncInputsFromState();
    saveState();
    render();
  };
}

el('reset').onclick = () => {
  const prev = { ...state };
  fromExternalHash = false;
  undoSnapshot = prev;
  state = { ...DEFAULT_STATE };
  syncInputsFromState();
  saveState();
  render();
  showToast(messages[activeLang()].resetToast, {
    durationMs: 4000,
    onUndo: () => {
      if (!undoSnapshot) return;
      state = { ...undoSnapshot };
      undoSnapshot = null;
      syncInputsFromState();
      saveState();
      render();
    }
  });
};

el('shareResult').onclick = async () => {
  const lang = activeLang();
  const t = messages[lang];
  const payload = buildSharePayload();
  if (navigator.share) {
    try {
      await navigator.share({ title: payload.title, text: payload.text });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(payload.text);
      showToast(t.copiedToast);
      return;
    }
  } catch {}
  if (fallbackCopy(payload.text)) {
    showToast(t.copiedToast);
  } else {
    showToast(t.shareFailed, { durationMs: 2600 });
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const active = document.activeElement;
    if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

// Defensive global error escape hatch
window.addEventListener('error', () => {
  showToast(messages[activeLang()].shareFailed, { durationMs: 2600 });
});

syncInputsFromState();
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
