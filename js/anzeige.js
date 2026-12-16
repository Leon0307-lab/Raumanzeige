import { configured, watchRoom, watchConnection } from './db.js';
import { barcodeSvg } from './code128.js';
import { qrSvg } from './qr.js';
import { unlock, isUnlocked, announce } from './sound.js';
import { COLORS, DEFAULT_STATUS, MAIN, SUB } from './status-data.js';
import { icon, hydrateIcons } from './icons.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DEMO = params.has('demo') || !configured;

let room = {};
let lastCall = null; // erster Snapshot löst keinen Aufruf aus

/* ---------- Uhr ---------- */
function tickClock() {
  const d = new Date();
  $('time').textContent = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  $('date').textContent = d.toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
}

/* ---------- Gespräch / Termin: aktuell oder nächster ---------- */
const toDate = (datum, zeit) => new Date(`${datum}T${zeit}:00`);
function pickTermin(termine) {
  const now = new Date();
  const list = Object.values(termine || {})
    .filter(t => t && t.datum && t.von && t.bis)
    .map(t => ({ ...t, s: toDate(t.datum, t.von), e: toDate(t.datum, t.bis) }))
    .filter(t => !isNaN(t.s) && t.e > now)
    .sort((a, b) => a.s - b.s);
  if (!list.length) return null;
  const t = list[0];
  return { ...t, aktiv: t.s <= now };
}
function dayLabel(date) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(date); d.setHours(0, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return 'heute';
  if (diff === 1) return 'morgen';
  return d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

/* ---------- Darstellung ---------- */
function setText(id, text) { const el = $(id); el.textContent = text || ''; }

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
};

function render() {
  const s = room.status || DEFAULT_STATUS;
  const col = COLORS[s.color] || COLORS.black;
  const root = document.documentElement.style;
  root.setProperty('--c', col.hex);
  root.setProperty('--c-soft', rgba(col.hex, 0.2));
  root.setProperty('--c-glow', rgba(col.hex, 0.4));
  root.setProperty('--ink', col.ink || '#111');
  document.body.dataset.state = s.id || 'none';
  $('statusIcon').innerHTML = icon(s.icon);
  setText('statusLabel', s.label);

  $('bemerkung').hidden = !room.bemerkung;
  setText('noteText', room.bemerkung);

  const t = pickTermin(room.termine);
  $('gespraech').hidden = !t;
  if (t) {
    setText('talkTag', t.aktiv ? 'Aktuell im Gespräch' : 'Nächstes Gespräch');
    const tag = t.aktiv ? '' : dayLabel(t.s) + ', ';
    setText('talkTime', `${tag}${t.von} – ${t.bis} Uhr`);
    setText('talkTitle', t.titel || '');
  }

  const info = room.info || {};
  setText('raumnummer', info.raumnummer || '–');
  setText('name', info.name);
  setText('email', info.email);
  setText('telefon', info.telefon);
  $('nameRow').hidden = !info.name;
  $('mailRow').hidden = !info.email;
  $('telRow').hidden = !info.telefon;

  $('logo').src = room.logo || 'assets/logo.png';

  try {
    if (info.buchungslink) { $('qr').innerHTML = qrSvg(info.buchungslink); $('bookCard').hidden = false; } else $('bookCard').hidden = true;
  } catch { $('bookCard').hidden = true; }
  try {
    if (info.barcode) { $('barcode').innerHTML = barcodeSvg(info.barcode); setText('barNum', info.barcode); $('barCard').hidden = false; } else $('barCard').hidden = true;
  } catch { $('barCard').hidden = true; }
}

/* ---------- Aufruf (Signalton + Sprachausgabe) ---------- */
let bannerTimer = null;
async function handleCall(call) {
  if (lastCall === null) { lastCall = call && call.n != null ? call.n : 0; return; } // erster Snapshot: nichts abspielen
  if (!call || call.n == null || call.n === lastCall) return;
  lastCall = call.n;
  const banner = $('callBanner');
  banner.hidden = false;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { banner.hidden = true; }, 9000);
  const text = call.text || (room.ansage && room.ansage.text) || 'Bitte kommen Sie herein.';
  const vol = room.ansage && room.ansage.lautstaerke != null ? room.ansage.lautstaerke : 0.8;
  await announce(text, vol);
}

function onRoom(data) {
  room = data || {};
  render();
  if (!DEMO || params.has('call')) handleCall(room.call);
}

/* ---------- Ton freischalten (Browser verlangt eine Berührung) ---------- */
const soundBtn = $('soundBtn');
async function activateSound() {
  await unlock();
  soundBtn.hidden = isUnlocked(); // bleibt sichtbar, solange der Ton gesperrt ist
  requestWake();
}
soundBtn.addEventListener('click', activateSound);
// iOS zählt nur click/touchend als Freigabe (pointerdown/touchstart nicht)
['click', 'touchend'].forEach(ev => document.addEventListener(ev, () => { if (!isUnlocked()) activateSound(); }, { passive: true }));

let wake = null;
async function requestWake() {
  try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch { /* optional */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') requestWake(); });

/* ---------- Start ---------- */
hydrateIcons();
tickClock();
setInterval(() => { tickClock(); render(); }, 15000);
setInterval(tickClock, 1000);
render();

if (DEMO) {
  $('demoTag').hidden = false;
  const pick = params.get('status');
  const all = [...MAIN, ...SUB.flatMap(g => g.items)];
  const st = all.find(x => x.id === pick) || MAIN[1];
  const p = n => String(n).padStart(2, '0');
  const at = d => ({ datum: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, zeit: `${p(d.getHours())}:${p(d.getMinutes())}` });
  const s0 = at(new Date(Date.now() + 5 * 60000)), e0 = at(new Date(Date.now() + 35 * 60000));
  onRoom({
    status: st,
    bemerkung: params.get('note') ?? 'Bin in 10 Minuten wieder da.',
    termine: { a: { datum: s0.datum, von: s0.zeit, bis: e0.zeit, titel: 'Kundengespräch Netzwerk' } },
    info: { raumnummer: '2.14', name: 'Leon Avdija', email: 'avdijaleon06@gmail.com', telefon: '0172 7853555', barcode: '2466533208852', buchungslink: 'https://leon0307-lab.github.io/Raumanzeige/' }
  });
} else {
  watchRoom(onRoom, () => { $('conn').hidden = false; });
  watchConnection(ok => { $('conn').hidden = ok; });
}
