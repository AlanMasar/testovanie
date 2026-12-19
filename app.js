/* Dochádzka – jednoduchá webová aplikácia na zaznamenávanie príchodov a odchodov.
 * Všetky údaje sa ukladajú v prehliadači zariadenia (localStorage).
 */
'use strict';

// ====================== Konštanty ======================
const STORE_KEY = window.DOCHADZKA_STORE_KEY || 'dochadzka.v1';
const H = 3600000;                 // 1 hodina v ms
const MAX_SHIFT = 16 * H;          // otvorený príchod starší ako 16 h = "chýba odchod"
const RESET_AFTER = 60000;         // po 60 s nečinnosti sa výber mena zruší
const DAYS = ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota'];
const DAYS_SHORT = ['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'];
const MONTHS = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
// Dni pracovného pokoja v SR (pevné dátumy). Veľký piatok a Veľkonočný pondelok sa počítajú automaticky.
// Zoznam sa dá upraviť v Nastaveniach.
const DEFAULT_HOLIDAYS = ['01.01', '06.01', '01.05', '08.05', '05.07', '29.08', '15.09', '01.11', '24.12', '25.12', '26.12'];

const ICON = {
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  in: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></svg>',
  out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
};

// ====================== Úložisko ======================
function emptyDb() {
  return { version: 1, employees: [], records: [], absences: {}, settings: { pin: '', holidays: DEFAULT_HOLIDAYS.slice(), round: { on: true, tolIn: 5, tolOut: 5, v: 2 } } };
}
function loadDb() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY));
    if (d && Array.isArray(d.employees) && Array.isArray(d.records)) {
      return normalizeDb(d);
    }
  } catch (e) { /* poškodené alebo nedostupné úložisko */ }
  // Ukážkové údaje (len v náhľade aplikácie)
  if (window.DOCHADZKA_SEED) return normalizeDb(JSON.parse(JSON.stringify(window.DOCHADZKA_SEED)));
  return emptyDb();
}
function normalizeDb(d) {
  d.settings = Object.assign(emptyDb().settings, d.settings || {});
  const r = d.settings.round;
  // Staršie údaje mali odchod vždy nadol (tolerancia 0) – nové pravidlo je tolerancia 5 min
  if (r && !r.v) { if (!r.tolOut) r.tolOut = 5; r.v = 2; }
  d.settings.round = Object.assign(emptyDb().settings.round, r || {});
  if (!d.absences || typeof d.absences !== 'object') d.absences = {};
  return d;
}
let db = loadDb();
function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch (e) {
    if (!save.warned) toast('Údaje sa nepodarilo uložiť do telefónu!', 'err', 6000);
    save.warned = true;
  }
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ====================== Dátum a čas ======================
const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const keyOf = ms => dayKey(new Date(ms));
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const hm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const dmShort = d => `${d.getDate()}.${d.getMonth() + 1}.`;
const dmy = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
const todayKey = () => dayKey(new Date());

/** Trvanie v desatinných hodinách: 8,25 h */
function hmDur(ms) {
  const h = Math.round(ms / H * 100) / 100;
  return (h < 0 ? '−' : '') + String(Math.abs(h)).replace('.', ',') + ' h';
}
const longDur = hmDur;

// ====================== Zaokrúhľovanie na štvrťhodiny ======================
// Príchod: do tolerancie (predvolene 5 min) po celej štvrťhodine sa zaokrúhli nadol (7:02 → 7:00),
// neskôr nahor na ďalšiu štvrťhodinu (7:06 → 7:15).
// Odchod: do tolerancie (predvolene 5 min) pred celou štvrťhodinou sa zaokrúhli nahor (15:55 → 16:00),
// inak nadol na predchádzajúcu štvrťhodinu (15:54 → 15:45).
const roundCfg = () => db.settings.round || { on: true, tolIn: 5, tolOut: 5 };
function roundIn(ms) {
  const c = roundCfg();
  if (!c.on) return ms;
  const d = new Date(ms); d.setSeconds(0, 0);
  const m = d.getMinutes() % 15;
  if (!m) return d.getTime();
  return m <= c.tolIn ? d.getTime() - m * 60000 : d.getTime() + (15 - m) * 60000;
}
function roundOut(ms) {
  const c = roundCfg();
  if (!c.on) return ms;
  const d = new Date(ms); d.setSeconds(0, 0);
  const m = d.getMinutes() % 15;
  if (!m) return d.getTime();
  return 15 - m <= c.tolOut ? d.getTime() + (15 - m) * 60000 : d.getTime() - m * 60000;
}
/** Započítaný čas príchodu/odchodu ako HH:MM */
const hmIn = ms => hm(roundIn(ms));
const hmOut = ms => hm(roundOut(ms));
/** "07:15" alebo pri rozdiele aj skutočný čas */
const realNote = (raw, rounded) => (hm(raw) !== hm(rounded) ? hm(raw) : '');
const fmtNum = n => String(Math.round(n * 10) / 10).replace('.', ',');
/** 1 deň, 2 dni, 5 dní, 0,5 dňa */
function fmtDays(n) {
  if (n % 1) return fmtNum(n) + ' dňa';
  return n + (n === 1 ? ' deň' : n >= 2 && n <= 4 ? ' dni' : ' dní');
}
const fmtHours = h => (Math.round(h * 100) / 100).toString().replace('.', ',');

function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
let holidayCache = {};
function holidaysOf(y) {
  if (holidayCache[y]) return holidayCache[y];
  const set = new Map();
  for (const s of db.settings.holidays) {
    const [d, m] = s.split('.').map(Number);
    if (d && m) set.set(dayKey(new Date(y, m - 1, d)), 'Sviatok');
  }
  const e = easterSunday(y);
  set.set(dayKey(new Date(y, e.getMonth(), e.getDate() - 2)), 'Veľký piatok');
  set.set(dayKey(new Date(y, e.getMonth(), e.getDate() + 1)), 'Veľkonočný pondelok');
  return (holidayCache[y] = set);
}
const holidayName = d => holidaysOf(d.getFullYear()).get(dayKey(d));
const isWeekend = d => d.getDay() === 0 || d.getDay() === 6;
const isWorkday = d => !isWeekend(d) && !holidayName(d);
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
function workdaysInMonth(y, m, uptoDay = 99) {
  let n = 0;
  const last = Math.min(daysInMonth(y, m), uptoDay);
  for (let d = 1; d <= last; d++) if (isWorkday(new Date(y, m, d))) n++;
  return n;
}

// ====================== Logika dochádzky ======================
const empById = id => db.employees.find(e => e.id === id);
const sortedEmployees = () => db.employees.slice().sort((a, b) => a.name.localeCompare(b.name, 'sk'));
const recsOf = empId => db.records.filter(r => r.empId === empId).sort((a, b) => a.in - b.in);
const recsOfDay = (empId, key) => recsOf(empId).filter(r => keyOf(r.in) === key);

/** Posledný otvorený záznam (príchod bez odchodu), ktorý je ešte "živý" (< 16 h). */
function activeRecord(empId, now = Date.now()) {
  const open = recsOf(empId).filter(r => r.out == null);
  const last = open[open.length - 1];
  return last && now - last.in < MAX_SHIFT ? last : null;
}
/** Dni, kedy chýba odchod. */
function missingRecords(empId, now = Date.now()) {
  return recsOf(empId).filter(r => r.out == null && now - r.in >= MAX_SHIFT);
}
/** Trvanie záznamu – bežiaci záznam sa počíta do teraz. */
function recDur(r, now = Date.now()) {
  if (r.out != null) return Math.max(0, roundOut(r.out) - roundIn(r.in));
  if (now - r.in < MAX_SHIFT) return Math.max(0, roundOut(now) - roundIn(r.in));
  return 0;
}
const workedOnDay = (empId, key, now = Date.now()) => recsOfDay(empId, key).reduce((s, r) => s + recDur(r, now), 0);
function workedInMonth(empId, y, m, now = Date.now()) {
  return recsOf(empId).filter(r => { const d = new Date(r.in); return d.getFullYear() === y && d.getMonth() === m; })
    .reduce((s, r) => s + recDur(r, now), 0);
}
const hoursPerDay = emp => Number(emp.hoursPerDay) || 8;
const vacationDays = emp => (emp.vacationDays != null && emp.vacationDays !== '' ? Number(emp.vacationDays) : 25);

// Dovolenka a PN: ukladajú sa po dňoch, započítavajú sa len pracovné dni a znižujú mesačný fond.
const ABS = {
  dov: { label: 'Dovolenka', short: 'Dovolenka', days: 1, cls: 'dov' },
  dov2: { label: 'Dovolenka – pol dňa', short: '½ dovolenky', days: 0.5, cls: 'dov' },
  pn: { label: 'PN (práceneschopnosť)', short: 'PN', days: 1, cls: 'pn' },
};
const absKey = (empId, key) => empId + '|' + key;
const absOf = (empId, key) => { const t = db.absences[absKey(empId, key)]; return ABS[t] ? t : null; };
function setAbs(empId, key, type) {
  if (type && ABS[type]) db.absences[absKey(empId, key)] = type;
  else delete db.absences[absKey(empId, key)];
}
function absCount(empId, dates) {
  const r = { dov: 0, pn: 0, days: 0 };
  for (const date of dates) {
    if (!isWorkday(date)) continue;
    const t = absOf(empId, dayKey(date));
    if (!t) continue;
    if (t === 'pn') r.pn += ABS[t].days; else r.dov += ABS[t].days;
    r.days += ABS[t].days;
  }
  return r;
}
function absInMonth(empId, y, m, upto = 99) {
  const dates = [];
  for (let d = 1; d <= Math.min(daysInMonth(y, m), upto); d++) dates.push(new Date(y, m, d));
  return absCount(empId, dates);
}
function absInYear(empId, y) {
  const prefix = empId + '|' + y + '-';
  return absCount(empId, Object.keys(db.absences).filter(k => k.startsWith(prefix)).map(k => parseKey(k.slice(empId.length + 1))));
}

// ====================== Pomocné UI ======================
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function fillIcons(root = document) {
  $$('[data-icon]', root).forEach(el => { if (!el.dataset.filled) { el.insertAdjacentHTML('afterbegin', ICON[el.dataset.icon] || ''); el.dataset.filled = 1; } });
}

function toast(msg, type = '', ms = 3500) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.className = 'toast ' + type; }, ms);
}

const openSheets = [];
function sheet(html, { onClose } = {}) {
  const back = document.createElement('div');
  back.className = 'sheet-backdrop';
  back.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(back);
  fillIcons(back);
  requestAnimationFrame(() => back.classList.add('open'));
  let closed = false;
  const api = {
    el: back.firstElementChild,
    close() {
      if (closed) return; closed = true;
      openSheets.splice(openSheets.indexOf(api), 1);
      back.classList.remove('open');
      setTimeout(() => back.remove(), 220);
      if (onClose) onClose();
    },
  };
  openSheets.push(api);
  back.addEventListener('click', e => { if (e.target === back) api.close(); });
  $$('[data-close]', back).forEach(b => b.addEventListener('click', () => api.close()));
  return api;
}
const closeAllSheets = () => openSheets.slice().forEach(s => s.close());

function confirmSheet(text, { ok = 'Áno', cancel = 'Zrušiť', danger = false } = {}) {
  return new Promise(resolve => {
    let res = false;
    const s = sheet(`<p style="font-size:1.08rem">${text}</p>
      <div class="btn-row"><button class="btn" data-close>${esc(cancel)}</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(ok)}</button></div>`,
      { onClose: () => resolve(res) });
    $('[data-ok]', s.el).addEventListener('click', () => { res = true; s.close(); });
  });
}

function pickEmployee(title = 'Vyberte meno') {
  return new Promise(resolve => {
    const emps = sortedEmployees();
    let chosen = null;
    const s = sheet(`
      <div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Zavrieť" data-icon="x"></button></div>
      ${emps.length > 7 ? '<input class="search" type="search" placeholder="Hľadať meno…" autocomplete="off">' : ''}
      <ul class="emp-list">${emps.map(e => empListItem(e)).join('')}</ul>
      ${emps.length ? '' : '<div class="empty">Zatiaľ nie sú pridaní žiadni zamestnanci.<br>Pridajte ich v Nastaveniach (⚙).</div>'}`,
      { onClose: () => resolve(chosen) });
    $$('[data-id]', s.el).forEach(b => b.addEventListener('click', () => { chosen = empById(b.dataset.id); s.close(); }));
    const q = $('.search', s.el);
    if (q) q.addEventListener('input', () => filterList(s.el, q.value));
  });
}
function empListItem(e) {
  const act = activeRecord(e.id);
  const miss = missingRecords(e.id).length;
  const sub = miss ? `<span class="sub miss">chýba odchod (${miss})</span>`
    : act ? `<span class="sub">v práci od ${hmIn(act.in)}</span>` : '';
  return `<li><button data-id="${e.id}"><span class="dot ${act ? 'on' : ''}"></span>${esc(e.name)}${sub}</button></li>`;
}
function filterList(root, value) {
  const v = norm(value.trim());
  $$('.emp-list li', root).forEach(li => { li.hidden = !norm(li.textContent).includes(v); });
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ====================== Hlavná obrazovka ======================
let selected = null;   // id vybraného zamestnanca
let resetTimer = null;

function tickClock() {
  const d = new Date();
  $('#clock').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  $('#date').textContent = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(-2)}`;
  $('#dayname').textContent = DAYS[d.getDay()];
}

function setSelected(id) {
  selected = id;
  clearTimeout(resetTimer);
  if (id) resetTimer = setTimeout(() => setSelected(null), RESET_AFTER);
  renderHome();
}

function renderHome() {
  const emp = selected && empById(selected);
  if (!emp) selected = null;
  const nameEl = $('#emp-name');
  nameEl.textContent = emp ? emp.name : 'Vyberte meno';
  nameEl.className = emp ? '' : 'placeholder';
  const st = $('#emp-status');
  $('#btn-in').classList.toggle('dim', !emp);
  $('#btn-out').classList.toggle('dim', !emp);
  if (!emp) {
    st.innerHTML = db.employees.length ? '' : '<div class="line">Najprv pridajte zamestnancov v Nastaveniach (⚙ vpravo hore).</div>';
    return;
  }
  const now = Date.now();
  const act = activeRecord(emp.id, now);
  const today = recsOfDay(emp.id, todayKey());
  const miss = missingRecords(emp.id, now);
  let html = '';
  if (act) html += `<div class="line"><span class="dot on"></span>V práci od ${hmIn(act.in)}${hmIn(act.in) !== hm(act.in) ? ' (príchod ' + hm(act.in) + ')' : ''}${keyOf(act.in) !== todayKey() ? ' (' + dmShort(new Date(act.in)) + ')' : ''}</div>`;
  else if (today.length) html += `<div class="line"><span class="dot"></span>Dnes odchod o ${hmOut(today[today.length - 1].out)} · odpracované ${longDur(workedOnDay(emp.id, todayKey(), now))}</div>`;
  else if (absOf(emp.id, todayKey()) && isWorkday(new Date())) html += `<div class="line"><span class="dot"></span>Dnes: ${ABS[absOf(emp.id, todayKey())].label}</div>`;
  else html += `<div class="line"><span class="dot"></span>Dnes zatiaľ bez záznamu</div>`;
  if (miss.length) html += `<div class="line warn">⚠ Chýba odchod: ${miss.map(r => dmShort(new Date(r.in))).join(', ')} – opravte v Prehľade</div>`;
  st.innerHTML = html;
  $('#btn-in').classList.toggle('dim', !!act);
  $('#btn-out').classList.toggle('dim', !act);
}

function needEmployee() {
  const s = $('#emp-select');
  s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake');
  toast('Najprv vyberte svoje meno', 'warn');
}

function doArrival() {
  const emp = selected && empById(selected);
  if (!emp) return needEmployee();
  const now = Date.now();
  const act = activeRecord(emp.id, now);
  if (act) return toast(`${emp.name}: príchod už bol zaznamenaný o ${hm(act.in)}`, 'warn', 4500);
  db.records.push({ id: uid(), empId: emp.id, in: now, out: null });
  save();
  const miss = missingRecords(emp.id, now);
  flash('in', emp.name, 'Príchod', hmIn(now), realNote(now, roundIn(now)) ? `Skutočný čas ${hm(now)} · započítava sa od ${hmIn(now)}` : '',
    miss.length ? `⚠ Chýba odchod: ${miss.map(r => dmShort(new Date(r.in))).join(', ')} – doplňte ho v Prehľade.` : '', !!miss.length);
  setSelected(null);
}

async function doDeparture() {
  const emp = selected && empById(selected);
  if (!emp) return needEmployee();
  const now = Date.now();
  const act = activeRecord(emp.id, now);
  if (!act) {
    const ok = await confirmSheet(`<b>${esc(emp.name)}</b>, nemáte zaznamenaný príchod.<br>Chcete teraz doplniť čas príchodu ručne?`, { ok: 'Doplniť príchod', cancel: 'Nie' });
    if (ok) editDay(emp, todayKey(), { in: '', out: hm(now) }, () => setSelected(null));
    return;
  }
  act.out = now;
  save();
  const today = workedOnDay(emp.id, keyOf(act.in), now);
  flash('out', emp.name, 'Odchod', hmOut(now), realNote(now, roundOut(now)) ? `Skutočný čas ${hm(now)} · započítava sa do ${hmOut(now)}` : '',
    `Dnes odpracované: ${longDur(today)}`);
  setSelected(null);
}

function flash(kind, name, what, time, real = '', extra = '', warn = false) {
  const f = $('#flash');
  f.className = 'flash show ' + kind;
  f.innerHTML = `${ICON.check}<div class="f-name">${esc(name)}</div><div class="f-what">${what}</div>
    <div class="f-time">${time}</div>${real ? `<div class="f-real">${esc(real)}</div>` : ''}${extra ? `<div class="f-extra ${warn ? 'warn' : ''}">${esc(extra)}</div>` : ''}
    <div class="f-tap">Ťuknutím zavriete</div>`;
  clearTimeout(flash.timer);
  flash.timer = setTimeout(() => { f.className = 'flash'; }, warn ? 6000 : 3000);
}

// ====================== Prehľad – výber mena ======================
function renderPick() {
  const emps = sortedEmployees();
  $('#pick-search').value = '';
  $('#pick-search').hidden = emps.length <= 7;
  $('#pick-list').innerHTML = emps.length ? emps.map(empListItem).join('')
    : '<div class="empty">Zatiaľ nie sú pridaní žiadni zamestnanci.</div>';
}

// ====================== Prehľad zamestnanca ======================
let ovEmp = null;
let ovMonth = null; // {y, m}

function openOverview(id) {
  const emp = empById(id);
  if (!emp) { location.hash = '#prehlad'; return; }
  if (ovEmp !== id || !ovMonth) { const t = new Date(); ovMonth = { y: t.getFullYear(), m: t.getMonth() }; }
  ovEmp = id;
  renderOverview();
}

function renderOverview() {
  const emp = empById(ovEmp);
  if (!emp) return;
  const now = Date.now();
  const t = new Date(now);
  const { y, m } = ovMonth;
  const isCur = y === t.getFullYear() && m === t.getMonth();
  const isFuture = new Date(y, m, 1) > t;
  const hpd = hoursPerDay(emp);

  $('#ov-name').textContent = emp.name;
  $('#ov-month').textContent = `${MONTHS[m]} ${y}`;
  $('#ov-next').disabled = new Date(y, m + 1, 1) > new Date(t.getFullYear() + 1, t.getMonth(), 1);

  const worked = workedInMonth(emp.id, y, m, now);
  const wd = workdaysInMonth(y, m);
  const abs = absInMonth(emp.id, y, m);
  const fund = Math.max(0, wd - abs.days) * hpd * H;
  const remain = fund - worked;
  const pct = fund ? Math.min(100, worked / fund * 100) : 0;
  const yearAbs = absInYear(emp.id, y);
  const ent = vacationDays(emp);

  let html = '<div class="cards">';
  if (isCur) {
    const act = activeRecord(emp.id, now);
    const todayW = workedOnDay(emp.id, todayKey(), now);
    const todayAbs = isWorkday(t) && absOf(emp.id, todayKey());
    html += `<div class="card today full"><div class="lbl">Dnes · ${DAYS[t.getDay()]} ${dmShort(t)}</div>
      <div class="val">${longDur(todayW)}</div>
      <div class="note">${act ? 'V práci od ' + hmIn(act.in) + ' – čas sa priebežne pripočítava'
        : todayAbs ? 'Dnes: ' + ABS[todayAbs].label
        : isWorkday(t) ? 'Denný fond: ' + fmtHours(hpd) + ' h' : 'Dnes je deň voľna'}</div></div>`;
  }
  const minus = [abs.dov ? `− ${fmtDays(abs.dov)} dovolenky` : '', abs.pn ? `− ${fmtDays(abs.pn)} PN` : ''].filter(Boolean).join(' ');
  html += `<div class="card"><div class="lbl">Odpracované</div><div class="val">${hmDur(worked)}</div><div class="note">za ${MONTHS[m]}</div></div>
    <div class="card"><div class="lbl">Fond mesiaca</div><div class="val">${hmDur(fund)}</div><div class="note">${wd} prac. dní × ${fmtHours(hpd)} h${minus ? ' ' + minus : ''}</div></div>
    <div class="card full ${remain > 0 ? 'bad' : 'good'}">
      <div class="lbl">${remain > 0 ? 'Chýba do fondu' : 'Fond splnený – nadčas'}</div>
      <div class="val">${remain > 0 ? longDur(remain) : longDur(-remain)}</div>
      <div class="progress"><div style="width:${pct.toFixed(1)}%"></div></div>`;
  if (isCur) {
    const absToDate = absInMonth(emp.id, y, m, t.getDate());
    const fundToDate = Math.max(0, workdaysInMonth(y, m, t.getDate()) - absToDate.days) * hpd * H;
    const diff = worked - fundToDate;
    html += `<div class="note" style="margin-top:8px">K dnešku (vrátane) mal byť fond ${hmDur(fundToDate)} → ${diff >= 0 ? 'náskok' : 'manko'} ${longDur(Math.abs(diff))}</div>`;
  }
  html += `</div>
    <div class="card abs-card dov"><div class="lbl">Dovolenka</div><div class="val">${fmtDays(abs.dov)}</div>
      <div class="note">v roku ${y}: ${fmtNum(yearAbs.dov)} z ${fmtNum(ent)} dní · zostáva ${fmtNum(ent - yearAbs.dov)}</div></div>
    <div class="card abs-card pn"><div class="lbl">PN</div><div class="val">${fmtDays(abs.pn)}</div>
      <div class="note">v roku ${y}: ${fmtDays(yearAbs.pn)}</div></div>
  </div>
  <button class="btn block abs-btn" id="ov-abs">${ICON.sun} Zadať dovolenku / PN</button>`;

  // Chýbajúce odchody (zo všetkých mesiacov)
  const miss = missingRecords(emp.id, now);
  if (miss.length) {
    html += `<div class="alert"><div class="alert-head">${ICON.alert} Chýba odchod (${miss.length})</div><ul>
      ${miss.map(r => { const d = new Date(r.in); return `<li><button data-day="${keyOf(r.in)}">
        <span><b>${DAYS[d.getDay()]} ${dmShort(d)}${d.getFullYear() !== y ? d.getFullYear() : ''}</b> · príchod ${hm(r.in)}</span>
        <span class="fix">${ICON.edit} Doplniť</span></button></li>`; }).join('')}
      </ul></div>`;
  }

  // Zoznam dní (najnovšie hore). Budúce dni sa zobrazia, len ak majú naplánovanú dovolenku/PN.
  html += '<h3>Dni v mesiaci · ťuknutím upravíte</h3><div class="days">';
  const recs = recsOf(emp.id);
  let shown = 0;
  for (let d = daysInMonth(y, m); d >= 1; d--) {
    const date = new Date(y, m, d);
    const key = dayKey(date);
    const future = key > todayKey();
    const off = !isWorkday(date);
    const absT = off ? null : absOf(emp.id, key);
    if (future && !absT) continue;
    shown++;
    const dayRecs = recs.filter(r => keyOf(r.in) === key);
    const hol = holidayName(date);
    const missing = dayRecs.some(r => r.out == null && now - r.in >= MAX_SHIFT);
    const edited = dayRecs.some(r => r.edited);
    const sum = dayRecs.reduce((s, r) => s + recDur(r, now), 0);
    const absTag = absT ? `<span class="tag ${ABS[absT].cls}">${ABS[absT].short}</span>` : '';
    let sess = dayRecs.map(r => {
      const live = r.out == null && now - r.in < MAX_SHIFT;
      const main = `${hmIn(r.in)} – ${r.out != null ? hmOut(r.out) + (keyOf(r.out) !== key ? '<sup>+1</sup>' : '') : (live ? '<span class="tag live">teraz</span>' : '<em>chýba</em>')}`;
      const differs = hmIn(r.in) !== hm(r.in) || (r.out != null && hmOut(r.out) !== hm(r.out));
      return main + (differs ? `<small class="raw">skutočne ${hm(r.in)} – ${r.out != null ? hm(r.out) : '…'}</small>` : '');
    }).join('<br>');
    if (!dayRecs.length) {
      sess = absTag ? absTag + (future ? ' <span class="none">naplánované</span>' : '')
        : `<span class="none">${off ? (hol || 'víkend') : (key === todayKey() ? 'zatiaľ bez záznamu' : 'bez záznamu')}</span>`;
    } else if (absTag) sess += ' ' + absTag;
    const cls = ['day-row', off ? 'off' : '', absT ? 'abs ' + ABS[absT].cls : '', missing ? 'miss' : '', key === todayKey() ? 'today' : ''].join(' ');
    html += `<button class="${cls}" data-day="${key}">
      <div class="d"><b>${DAYS_SHORT[date.getDay()]}</b><span>${d}.${m + 1}.</span></div>
      <div class="sess">${sess}${edited ? ' <span class="tag edit">ručne</span>' : ''}${hol && dayRecs.length ? ` <span class="tag hol">${esc(hol)}</span>` : ''}</div>
      <div class="h">${dayRecs.length ? hmDur(sum) : ''}</div></button>`;
  }
  if (!shown) html += `<div class="empty">${isFuture ? 'V tomto mesiaci zatiaľ nie je naplánovaná dovolenka ani PN.' : 'Žiadne dni.'}</div>`;
  html += '</div>';

  const body = $('#ov-body');
  body.innerHTML = html;
  $$('[data-day]', body).forEach(b => b.addEventListener('click', () => editDay(emp, b.dataset.day, null, renderOverview)));
  $('#ov-abs', body).addEventListener('click', () => absRange(emp, renderOverview));
}

// ====================== Dovolenka / PN na viac dní ======================
function absRange(emp, after) {
  const t = todayKey();
  const s = sheet(`
    <div class="sheet-head">
      <div><h2>Dovolenka / PN</h2><div class="sub">${esc(emp.name)}</div></div>
      <button class="icon-btn" data-close aria-label="Zavrieť" data-icon="x"></button>
    </div>
    <div class="panel">
      ${absSeg(Object.keys(ABS)[0], true)}
      <div class="inline2">
        <label class="field"><span>Od</span><input type="date" class="r-from" value="${t}"></label>
        <label class="field"><span>Do (vrátane)</span><input type="date" class="r-to" value="${t}"></label>
      </div>
      <p class="muted r-info"></p>
    </div>
    <div class="err"></div>
    <div class="btn-row"><button class="btn" data-close>Zrušiť</button><button class="btn primary" data-save>Uložiť</button></div>`);
  const getType = bindSeg(s.el);
  const from = $('.r-from', s.el), to = $('.r-to', s.el), info = $('.r-info', s.el), err = $('.err', s.el);
  const range = () => {
    let a = from.value, b = to.value;
    if (!a || !b) return null;
    if (b < a) [a, b] = [b, a];
    const days = [];
    for (const d = parseKey(a); dayKey(d) <= b && days.length <= 260; d.setDate(d.getDate() + 1)) {
      if (isWorkday(d)) days.push(dayKey(d));
    }
    return days;
  };
  const upd = () => {
    const days = range();
    info.textContent = days ? `Pracovných dní v rozsahu: ${days.length} (víkendy a sviatky sa preskočia).` : '';
  };
  from.addEventListener('change', () => { if (!to.value || to.value < from.value) to.value = from.value; upd(); });
  to.addEventListener('change', upd);
  upd();
  $('[data-save]', s.el).addEventListener('click', () => {
    const days = range();
    const type = getType();
    if (!days) { err.textContent = 'Vyberte dátumy od – do.'; return; }
    if (!days.length) { err.textContent = 'V tomto rozsahu nie je žiadny pracovný deň.'; return; }
    if (days.length > 260) { err.textContent = 'Rozsah je príliš dlhý.'; return; }
    days.forEach(k => setAbs(emp.id, k, type));
    save();
    s.close();
    toast(type ? `Zapísané: ${ABS[type].short} – ${fmtDays(days.length)}` : `Zrušené pre ${fmtDays(days.length)}`, 'ok');
    if (after) after();
  });
}

/** Prepínač typu dňa. withClear = tlačidlo "Zrušiť" (rozsah), inak "Práca" (jeden deň). */
function absSeg(current, withClear) {
  const opts = (withClear ? [] : [['', 'Práca']]).concat(Object.keys(ABS).map(k => [k, ABS[k].short]));
  if (withClear) opts.push(['', 'Zrušiť']);
  return `<div class="seg" role="radiogroup" aria-label="Typ dňa">${opts.map(([k, l]) =>
    `<button type="button" role="radio" data-type="${k}" class="${k ? ABS[k].cls : 'work'}" aria-checked="${k === (current || '')}">${l}</button>`).join('')}</div>`;
}
function bindSeg(root) {
  const btns = $$('.seg button', root);
  btns.forEach(b => b.addEventListener('click', () => btns.forEach(x => x.setAttribute('aria-checked', String(x === b)))));
  return () => { const b = btns.find(x => x.getAttribute('aria-checked') === 'true'); return b ? b.dataset.type : ''; };
}

function shiftMonth(delta) {
  const d = new Date(ovMonth.y, ovMonth.m + delta, 1);
  ovMonth = { y: d.getFullYear(), m: d.getMonth() };
  renderOverview();
  window.scrollTo(0, 0);
}

// ====================== Úprava dňa ======================
function atTime(date, hhmm, plusDay = 0) {
  const [h, mi] = hhmm.split(':').map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + plusDay, h, mi).getTime();
}
function editDay(emp, key, prefill, after) {
  const date = parseKey(key);
  const existing = recsOfDay(emp.id, key);
  const rows = existing.map(r => ({ in: hm(r.in), out: r.out != null ? hm(r.out) : '', orig: r }));
  if (prefill) rows.push(prefill);
  if (!rows.length) rows.push({ in: '', out: '' });

  const hol = holidayName(date);
  const workday = isWorkday(date);
  const s = sheet(`
    <div class="sheet-head">
      <div><h2>${DAYS[date.getDay()]} ${dmy(date)}</h2><div class="sub">${esc(emp.name)}${hol ? ' · ' + esc(hol) : ''}</div></div>
      <button class="icon-btn" data-close aria-label="Zavrieť" data-icon="x"></button>
    </div>
    ${workday ? absSeg(absOf(emp.id, key), false) : ''}
    <div class="sess-edit"></div>
    <button class="add-sess">${ICON.plus} Pridať príchod / odchod</button>
    <div class="hint">Zadajte skutočné časy – na štvrťhodiny sa zaokrúhlia automaticky. Ak je odchod skôr ako príchod, počíta sa do nasledujúceho dňa (nočná zmena). Ručne upravené dni sa v prehľade označia.</div>
    <div class="err"></div>
    <div class="btn-row"><button class="btn" data-close>Zrušiť</button><button class="btn primary" data-save>Uložiť</button></div>`);
  const list = $('.sess-edit', s.el);
  const getType = workday ? bindSeg(s.el) : () => null;

  function addRow(r) {
    const row = document.createElement('div');
    row.className = 'sess-row';
    row.innerHTML = `
      <div><label>Príchod</label><input type="time" class="t-in" value="${r.in}"></div>
      <div><label>Odchod</label><input type="time" class="t-out ${r.in && !r.out && r.orig && Date.now() - r.orig.in >= MAX_SHIFT ? 'missing' : ''}" value="${r.out}"></div>
      <button class="icon-btn del" aria-label="Odstrániť">${ICON.trash}</button>
      <div class="calc"></div>`;
    row._orig = r.orig || null;
    $('.del', row).addEventListener('click', () => row.remove());
    $('.t-out', row).addEventListener('input', e => e.target.classList.remove('missing'));
    const calc = () => {
      const vIn = $('.t-in', row).value, vOut = $('.t-out', row).value;
      if (!vIn) { $('.calc', row).textContent = ''; return; }
      const tIn = atTime(date, vIn);
      let tOut = vOut ? atTime(date, vOut) : null;
      if (tOut != null && tOut <= tIn) tOut = atTime(date, vOut, 1);
      $('.calc', row).textContent = 'Započíta sa: ' + hmIn(tIn) + ' – ' + (tOut != null ? hmOut(tOut) + ' · ' + hmDur(Math.max(0, roundOut(tOut) - roundIn(tIn))) : '…');
    };
    $('.t-in', row).addEventListener('input', calc);
    $('.t-out', row).addEventListener('input', calc);
    calc();
    list.appendChild(row);
    return row;
  }
  rows.forEach(addRow);
  $('.add-sess', s.el).addEventListener('click', () => { const r = addRow({ in: '', out: '' }); $('.t-in', r).focus(); });

  // Ak chýba odchod, rovno naň zameriame
  const firstMissing = $('.t-out.missing', s.el);
  if (firstMissing) setTimeout(() => firstMissing.focus(), 300);

  $('[data-save]', s.el).addEventListener('click', () => {
    const err = $('.err', s.el);
    const now = Date.now();
    const at = (hhmm, plusDay = 0) => { const [h, mi] = hhmm.split(':').map(Number); return new Date(date.getFullYear(), date.getMonth(), date.getDate() + plusDay, h, mi).getTime(); };
    const out = [];
    for (const row of $$('.sess-row', list)) {
      const vIn = $('.t-in', row).value, vOut = $('.t-out', row).value;
      const orig = row._orig;
      if (!vIn && !vOut) continue;
      if (!vIn) { err.textContent = 'Doplňte čas príchodu.'; $('.t-in', row).focus(); return; }
      let tIn = orig && hm(orig.in) === vIn && keyOf(orig.in) === key ? orig.in : at(vIn);
      let tOut = null;
      if (vOut) {
        tOut = orig && orig.out != null && hm(orig.out) === vOut ? orig.out : at(vOut);
        if (tOut <= tIn) tOut = at(vOut, 1);
      }
      if (tIn > now + 60000) { err.textContent = `Príchod ${vIn} je v budúcnosti.`; return; }
      if (tOut && tOut > now + 60000) { err.textContent = `Odchod ${vOut} je v budúcnosti.`; return; }
      const changed = !orig || orig.in !== tIn || orig.out !== tOut;
      out.push({ id: orig ? orig.id : uid(), empId: emp.id, in: tIn, out: tOut, edited: !!(orig && orig.edited) || changed, ...(changed ? { editedAt: now } : orig && orig.editedAt ? { editedAt: orig.editedAt } : {}) });
    }
    out.sort((a, b) => a.in - b.in);
    for (let i = 0; i < out.length - 1; i++) {
      if (out[i].out == null) { err.textContent = `Záznam s príchodom ${hm(out[i].in)} nemá odchod, hoci po ňom nasleduje ďalší príchod.`; return; }
      if (out[i].out > out[i + 1].in) { err.textContent = `Záznamy ${hm(out[i].in)} a ${hm(out[i + 1].in)} sa prekrývajú.`; return; }
    }
    // Neprekrývanie so záznamom z nasledujúceho dňa (nočné zmeny)
    const others = recsOf(emp.id).filter(r => keyOf(r.in) !== key);
    for (const r of out) {
      const rEnd = r.out != null ? r.out : r.in;
      const clash = others.find(o => r.in < (o.out != null ? o.out : o.in + 1) && o.in < rEnd);
      if (clash) { err.textContent = `Záznam sa prekrýva so záznamom z ${dmShort(new Date(clash.in))} (${hm(clash.in)}).`; return; }
    }
    db.records = db.records.filter(r => !(r.empId === emp.id && keyOf(r.in) === key)).concat(out);
    if (workday) setAbs(emp.id, key, getType());
    save();
    s.close();
    const stillMissing = out.some(r => r.out == null && now - r.in >= MAX_SHIFT);
    toast(stillMissing ? 'Uložené – odchod stále chýba' : 'Uložené', stillMissing ? 'warn' : 'ok');
    if (after) after();
  });
}

// ====================== Nastavenia ======================
let settingsUnlocked = false;

function askPin() {
  return new Promise(resolve => {
    let ok = false;
    const s = sheet(`
      <div class="sheet-head"><h2>Zadajte PIN</h2><button class="icon-btn" data-close aria-label="Zavrieť" data-icon="x"></button></div>
      <label class="field"><input type="password" inputmode="numeric" autocomplete="off" class="pin" placeholder="PIN"></label>
      <div class="err"></div>
      <div class="btn-row"><button class="btn" data-close>Zrušiť</button><button class="btn primary" data-ok>Pokračovať</button></div>`,
      { onClose: () => resolve(ok) });
    const inp = $('.pin', s.el);
    setTimeout(() => inp.focus(), 250);
    const check = () => {
      if (inp.value === db.settings.pin) { ok = true; s.close(); }
      else { $('.err', s.el).textContent = 'Nesprávny PIN'; inp.value = ''; inp.focus(); }
    };
    $('[data-ok]', s.el).addEventListener('click', check);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  });
}

async function openSettings() {
  if (db.settings.pin && !settingsUnlocked) {
    const ok = await askPin();
    if (!ok) { location.hash = ''; return; }
    settingsUnlocked = true;
  }
  renderSettings();
}

function renderSettings() {
  const emps = sortedEmployees();
  const t = new Date();
  const body = $('#settings-body');
  body.innerHTML = `
    <h3>Zamestnanci (${emps.length})</h3>
    <div class="panel">
      <ul class="set-list">${emps.map(e => `<li><span class="nm">${esc(e.name)}</span><span class="meta">${fmtHours(hoursPerDay(e))} h/deň · dov. ${fmtNum(vacationDays(e))} d</span>
        <button class="icon-btn" data-edit="${e.id}" aria-label="Upraviť">${ICON.edit}</button></li>`).join('') || '<li class="muted">Zatiaľ nikto.</li>'}</ul>
    </div>
    <div class="panel">
      <div class="inline">
        <label class="field"><span>Meno a priezvisko</span><input id="new-name" type="text" autocomplete="off" placeholder="napr. Ján Novák"></label>
        <label class="field" style="margin-top:0"><span>Hodín/deň</span><input id="new-hpd" type="number" inputmode="decimal" min="0.5" max="24" step="0.5" value="8"></label>
      </div>
      <div class="stack"><button class="btn primary" id="add-emp">${ICON.plus} Pridať zamestnanca</button></div>
      <p class="muted">Hodiny/deň určujú mesačný fond (pracovné dni × hodiny). Pri skrátenom úväzku zadajte napr. 4 alebo 6. Nárok na dovolenku (predvolene 25 dní) zmeníte cez ikonu úpravy.</p>
    </div>

    <h3>Export pre mzdy</h3>
    <div class="panel">
      <label class="field"><span>Mesiac</span><input id="exp-month" type="month" value="${t.getFullYear()}-${pad(t.getMonth() + 1)}"></label>
      <div class="stack"><button class="btn" id="exp-csv">Stiahnuť dochádzku (CSV pre Excel)</button></div>
    </div>

    <h3>Sviatky (dni pracovného pokoja)</h3>
    <div class="panel">
      <label class="field"><span>Dátumy vo formáte DD.MM, oddelené čiarkou</span><textarea id="hol">${esc(db.settings.holidays.join(', '))}</textarea></label>
      <p class="muted">Veľký piatok a Veľkonočný pondelok sa dopočítavajú automaticky. Sviatky sa nezapočítavajú do fondu.</p>
      <div class="stack"><button class="btn" id="hol-save">Uložiť sviatky</button><button class="btn small" id="hol-reset">Obnoviť predvolené</button></div>
    </div>

    <h3>Zaokrúhľovanie na štvrťhodiny</h3>
    <div class="panel">
      <label class="check"><input type="checkbox" id="rnd-on" ${roundCfg().on ? 'checked' : ''}> Zaokrúhľovať príchod a odchod na 15 minút</label>
      <div class="inline2" style="margin-top:10px">
        <label class="field"><span>Tolerancia príchodu (min)</span><input id="rnd-in" type="number" inputmode="numeric" min="0" max="14" step="1" value="${roundCfg().tolIn}"></label>
        <label class="field"><span>Tolerancia odchodu (min)</span><input id="rnd-out" type="number" inputmode="numeric" min="0" max="14" step="1" value="${roundCfg().tolOut}"></label>
      </div>
      <p class="muted rnd-ex"></p>
      <div class="stack"><button class="btn" id="rnd-save">Uložiť zaokrúhľovanie</button></div>
    </div>

    <h3>PIN k nastaveniam</h3>
    <div class="panel">
      <label class="field"><span>${db.settings.pin ? 'PIN je nastavený. Nový PIN (prázdne = zrušiť PIN)' : 'Nastaviť PIN (odporúčané)'}</span><input id="pin" type="password" inputmode="numeric" autocomplete="new-password" placeholder="napr. 4 číslice"></label>
      <div class="stack"><button class="btn" id="pin-save">Uložiť PIN</button></div>
    </div>

    <h3>Záloha údajov</h3>
    <div class="panel">
      <p class="muted" style="margin-top:0">Údaje sú uložené len v tomto telefóne (v prehliadači). Pravidelne si stiahnite zálohu – pri vymazaní údajov prehliadača by sa stratili.</p>
      <div class="stack">
        <button class="btn" id="bk-save">Stiahnuť zálohu (.json)</button>
        <button class="btn" id="bk-load">Obnoviť zo zálohy…</button>
        <input type="file" id="bk-file" accept="application/json,.json" hidden>
      </div>
    </div>
    <p class="muted" style="text-align:center;margin-top:24px">Záznamov spolu: ${db.records.length}</p>`;

  $('#add-emp').addEventListener('click', () => {
    const name = $('#new-name').value.trim().replace(/\s+/g, ' ');
    const hpd = parseFloat(String($('#new-hpd').value).replace(',', '.'));
    if (!name) { toast('Zadajte meno', 'warn'); $('#new-name').focus(); return; }
    if (db.employees.some(e => norm(e.name) === norm(name))) { toast('Zamestnanec s týmto menom už existuje', 'warn'); return; }
    if (!(hpd > 0 && hpd <= 24)) { toast('Neplatný počet hodín', 'warn'); return; }
    db.employees.push({ id: uid(), name, hoursPerDay: hpd, vacationDays: 25 });
    save();
    toast(`Pridaný: ${name}`, 'ok');
    renderSettings();
    setTimeout(() => $('#new-name').focus(), 50);
  });
  $('#new-name').addEventListener('keydown', e => { if (e.key === 'Enter') $('#add-emp').click(); });
  $$('[data-edit]', body).forEach(b => b.addEventListener('click', () => editEmployee(empById(b.dataset.edit))));

  $('#exp-csv').addEventListener('click', () => {
    const v = $('#exp-month').value;
    if (!v) return toast('Vyberte mesiac', 'warn');
    const [y, m] = v.split('-').map(Number);
    exportCsv(y, m - 1);
  });

  $('#hol-save').addEventListener('click', () => {
    const items = $('#hol').value.split(/[,;\s]+/).map(s => s.trim()).filter(Boolean);
    const bad = items.filter(s => !/^\d{1,2}\.\d{1,2}\.?$/.test(s));
    if (bad.length) return toast('Neplatný dátum: ' + bad.join(', '), 'err');
    db.settings.holidays = items.map(s => { const [d, m] = s.split('.'); return pad(+d) + '.' + pad(+m); });
    holidayCache = {}; save(); toast('Sviatky uložené', 'ok'); renderSettings();
  });
  $('#hol-reset').addEventListener('click', () => { db.settings.holidays = DEFAULT_HOLIDAYS.slice(); holidayCache = {}; save(); toast('Obnovené', 'ok'); renderSettings(); });

  const rndEx = () => {
    const ti = Math.min(14, Math.max(0, parseInt($('#rnd-in').value, 10) || 0));
    const to = Math.min(14, Math.max(0, parseInt($('#rnd-out').value, 10) || 0));
    const p2 = n => pad(n);
    $('.rnd-ex').innerHTML = $('#rnd-on').checked
      ? `Príchod: 7:${p2(ti)} → 7:00, 7:${p2(ti + 1)} → 7:15.<br>Odchod: ${to ? `15:${p2(60 - to)} → 16:00, 15:${p2(59 - to)} → 15:45` : 'vždy nadol, napr. 15:58 → 15:45, 15:44 → 15:30'}.`
      : 'Zaokrúhľovanie je vypnuté – počítajú sa presné časy.';
  };
  ['#rnd-on', '#rnd-in', '#rnd-out'].forEach(id => $(id).addEventListener('input', rndEx));
  rndEx();
  $('#rnd-save').addEventListener('click', () => {
    const ti = parseInt($('#rnd-in').value, 10), to = parseInt($('#rnd-out').value, 10);
    if (!(ti >= 0 && ti <= 14) || !(to >= 0 && to <= 14)) return toast('Tolerancia musí byť 0 – 14 minút', 'warn');
    db.settings.round = { on: $('#rnd-on').checked, tolIn: ti, tolOut: to, v: 2 };
    save(); toast('Zaokrúhľovanie uložené', 'ok'); renderSettings();
  });

  $('#pin-save').addEventListener('click', () => {
    const p = $('#pin').value.trim();
    db.settings.pin = p; save();
    toast(p ? 'PIN uložený' : 'PIN zrušený', 'ok'); renderSettings();
  });

  $('#bk-save').addEventListener('click', () => {
    download(`dochadzka-zaloha-${todayKey()}.json`, JSON.stringify(db, null, 1), 'application/json');
  });
  $('#bk-load').addEventListener('click', () => $('#bk-file').click());
  $('#bk-file').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.employees) || !Array.isArray(data.records)) throw new Error();
      const ok = await confirmSheet(`Obnoviť zálohu? Obsahuje ${data.employees.length} zamestnancov a ${data.records.length} záznamov.<br><b>Súčasné údaje v telefóne sa nahradia.</b>`, { ok: 'Obnoviť', danger: true });
      if (!ok) return;
      db = normalizeDb(data); holidayCache = {}; save();
      toast('Záloha obnovená', 'ok'); renderSettings();
    } catch (err) {
      toast('Súbor nie je platná záloha', 'err');
    }
  });
}

function editEmployee(emp) {
  if (!emp) return;
  const count = db.records.filter(r => r.empId === emp.id).length;
  const s = sheet(`
    <div class="sheet-head"><h2>Upraviť zamestnanca</h2><button class="icon-btn" data-close aria-label="Zavrieť" data-icon="x"></button></div>
    <div class="panel">
      <label class="field"><span>Meno a priezvisko</span><input class="e-name" type="text" value="${esc(emp.name)}"></label>
      <label class="field"><span>Hodín/deň (fond)</span><input class="e-hpd" type="number" inputmode="decimal" min="0.5" max="24" step="0.5" value="${hoursPerDay(emp)}"></label>
      <label class="field"><span>Nárok na dovolenku (dní/rok)</span><input class="e-vac" type="number" inputmode="decimal" min="0" max="60" step="0.5" value="${vacationDays(emp)}"></label>
    </div>
    <div class="btn-row"><button class="btn danger" data-del>${ICON.trash} Odstrániť</button><button class="btn primary" data-ok>Uložiť</button></div>`);
  $('[data-ok]', s.el).addEventListener('click', () => {
    const name = $('.e-name', s.el).value.trim().replace(/\s+/g, ' ');
    const hpd = parseFloat(String($('.e-hpd', s.el).value).replace(',', '.'));
    if (!name) return toast('Zadajte meno', 'warn');
    if (db.employees.some(e => e.id !== emp.id && norm(e.name) === norm(name))) return toast('Toto meno už existuje', 'warn');
    if (!(hpd > 0 && hpd <= 24)) return toast('Neplatný počet hodín', 'warn');
    const vac = parseFloat(String($('.e-vac', s.el).value).replace(',', '.'));
    if (!(vac >= 0 && vac <= 60)) return toast('Neplatný nárok na dovolenku', 'warn');
    emp.name = name; emp.hoursPerDay = hpd; emp.vacationDays = vac; save();
    s.close(); toast('Uložené', 'ok'); renderSettings();
  });
  $('[data-del]', s.el).addEventListener('click', async () => {
    s.close();
    const ok = await confirmSheet(`Naozaj odstrániť <b>${esc(emp.name)}</b>?${count ? `<br>Vymaže sa aj ${count} záznamov dochádzky. Odporúčame najprv stiahnuť zálohu alebo export.` : ''}`, { ok: 'Odstrániť', danger: true });
    if (!ok) return;
    db.employees = db.employees.filter(e => e.id !== emp.id);
    db.records = db.records.filter(r => r.empId !== emp.id);
    Object.keys(db.absences).filter(k => k.startsWith(emp.id + '|')).forEach(k => delete db.absences[k]);
    if (selected === emp.id) selected = null;
    save(); toast('Odstránené', 'ok'); renderSettings();
  });
}

function exportCsv(y, m) {
  const now = Date.now();
  const q = v => { const s = String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [];
  const wd = workdaysInMonth(y, m);
  lines.push(`Dochádzka ${MONTHS[m]} ${y};Pracovných dní: ${wd}`);
  lines.push('');
  lines.push(['Meno', 'Odpracované (h)', 'Fond (h)', 'Rozdiel (h)', 'Dovolenka (dni)', 'PN (dni)', 'Dni s chýbajúcim odchodom', 'Ručne upravené záznamy'].join(';'));
  const emps = sortedEmployees();
  for (const e of emps) {
    const recs = recsOf(e.id).filter(r => { const d = new Date(r.in); return d.getFullYear() === y && d.getMonth() === m; });
    const worked = recs.reduce((s, r) => s + recDur(r, now), 0) / H;
    const abs = absInMonth(e.id, y, m);
    const fund = Math.max(0, wd - abs.days) * hoursPerDay(e);
    const miss = recs.filter(r => r.out == null && now - r.in >= MAX_SHIFT).map(r => dmShort(new Date(r.in))).join(' ');
    lines.push([q(e.name), fmtHours(worked), fmtHours(fund), fmtHours(worked - fund), fmtNum(abs.dov), fmtNum(abs.pn), q(miss), recs.filter(r => r.edited).length].join(';'));
  }
  lines.push('');
  lines.push(['Meno', 'Dátum', 'Deň', 'Príchod', 'Odchod', 'Príchod skutočný', 'Odchod skutočný', 'Hodiny', 'Neprítomnosť', 'Ručne upravené'].join(';'));
  for (const e of emps) {
    const recs = recsOf(e.id);
    for (let day = 1; day <= daysInMonth(y, m); day++) {
      const d = new Date(y, m, day), key = dayKey(d);
      const absT = isWorkday(d) ? absOf(e.id, key) : null;
      const dayRecs = recs.filter(r => keyOf(r.in) === key);
      const absTxt = absT ? ABS[absT].label : '';
      if (!dayRecs.length && absT) lines.push([q(e.name), dmy(d), DAYS[d.getDay()], '', '', '', '', '', absTxt, ''].join(';'));
      dayRecs.forEach((r, i) => lines.push([q(e.name), dmy(d), DAYS[d.getDay()], hmIn(r.in), r.out != null ? hmOut(r.out) : 'CHÝBA',
        hm(r.in), r.out != null ? hm(r.out) : '', fmtHours(recDur(r, now) / H), i === 0 ? absTxt : '', r.edited ? 'áno' : ''].join(';')));
    }
  }
  download(`dochadzka-${y}-${pad(m + 1)}.csv`, '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8');
}

// ====================== Smerovanie (obrazovky) ======================
function show(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  window.scrollTo(0, 0);
}
function route() {
  closeAllSheets();
  const h = location.hash.replace(/^#\/?/, '');
  const page = h.startsWith('zamestnanec-') ? 'zamestnanec' : h;
  if (page !== 'nastavenia') settingsUnlocked = false;
  if (page === 'zamestnanec') { show('screen-overview'); openOverview(h.slice('zamestnanec-'.length)); }
  else if (page === 'prehlad') { show('screen-pick'); renderPick(); }
  else if (page === 'nastavenia') { show('screen-settings'); $('#settings-body').innerHTML = ''; openSettings(); }
  else { show('screen-home'); renderHome(); }
}

// ====================== Spustenie ======================
function init() {
  fillIcons();
  tickClock();
  setInterval(tickClock, 250);

  $('#emp-select').addEventListener('click', async () => {
    const emp = await pickEmployee();
    if (emp) setSelected(emp.id);
  });
  $('#btn-in').addEventListener('click', doArrival);
  $('#btn-out').addEventListener('click', doDeparture);
  $('#btn-overview').addEventListener('click', () => { location.hash = '#prehlad'; });
  $('#btn-settings').addEventListener('click', () => { location.hash = '#nastavenia'; });
  $('#flash').addEventListener('click', () => { $('#flash').className = 'flash'; });

  $('#pick-list').addEventListener('click', e => {
    const b = e.target.closest('[data-id]');
    if (b) location.hash = '#zamestnanec-' + b.dataset.id;
  });
  $('#pick-search').addEventListener('input', e => filterList($('#screen-pick'), e.target.value));
  $('#ov-prev').addEventListener('click', () => shiftMonth(-1));
  $('#ov-next').addEventListener('click', () => shiftMonth(1));

  // Priebežná aktualizácia (bežiaci čas v prehľade, stav na hlavnej obrazovke)
  setInterval(() => {
    if (openSheets.length) return;
    if ($('#screen-overview').classList.contains('active')) renderOverview();
    else if ($('#screen-home').classList.contains('active')) renderHome();
  }, 30000);
  // Zmeny z inej karty prehliadača
  window.addEventListener('storage', e => { if (e.key === STORE_KEY) { db = loadDb(); holidayCache = {}; route(); } });

  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* nepodporované */ }
  }
}
init();
