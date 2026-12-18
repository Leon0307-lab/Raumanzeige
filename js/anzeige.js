import { configured, watchRoom, watchConnection } from './db.js';
import { barcodeSvg } from './code128.js';
import { qrSvg } from './qr.js';
import { unlock, isUnlocked, announce } from './sound.js';
import { COLORS, DEFAULT_STATUS, MAIN, SUB } from './status-data.js';
import { icon, hydrateIcons } from './icons.js';
import { DEFAULT_ORT, fetchWeather } from './weather.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DEMO = params.has('demo') || !configured;

let room = {};
let lastCall = null; // erster Snapshot: nichts abspielen
let weather = null, weatherKey = '', weatherTry = 0;

const setText = (id, text) => { $(id).textContent = text == null ? '' : String(text); };
const enabled = key => !(room.anzeige && room.anzeige[key] === false); // Widgets standardmäßig an
const p2 = n => String(n).padStart(2, '0');

/* ---------- Uhr ---------- */
function tickClock() {
  const d = new Date();
  setText('time', d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr');
  setText('date', d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }));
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
  return { ...list[0], aktiv: list[0].s <= now };
}
function dayLabel(date) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(date); d.setHours(0, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return 'heute';
  if (diff === 1) return 'morgen';
  return d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

/* ---------- Farben ---------- */
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
};

/* ---------- Widgets ---------- */
const fresh = sys => sys && sys.ts && Date.now() - sys.ts < 5 * 60000; // Serverdaten max. 5 Minuten alt
const num = v => (typeof v === 'number' && isFinite(v) ? v : null);

function row(id, text, cls = '') {
  const el = $(id);
  el.hidden = text == null || text === '';
  if (!el.hidden) {
    const v = el.querySelector('.v');
    const target = v.querySelector('span') || v;
    target.textContent = text;
    v.classList.remove('warn', 'hot');
    if (cls) v.classList.add(cls);
  }
}
function setIcon(id, name) { const el = $(id); if (el) el.innerHTML = icon(name); }

function renderWeather() {
  const ok = enabled('wetter') && weather && Date.now() - weather.ts < 90 * 60000;
  $('wWeather').hidden = !ok;
  if (!ok) return;
  const loc = (room.wetter && room.wetter.lat != null) ? room.wetter : DEFAULT_ORT;
  setText('wOrt', loc.ort);
  setIcon('wIcon', weather.icon);
  setText('wTemp', `${Math.round(weather.temp)}°C`);
  setText('wText', weather.text);
  const parts = [];
  if (num(weather.min) != null && num(weather.max) != null) parts.push(`${Math.round(weather.min)}° bis ${Math.round(weather.max)}°`);
  if (num(weather.regen) != null) parts.push(`Niederschlag ${Math.round(weather.regen)} %`);
  const tag = weather.tag && weather.tag !== weather.text ? weather.tag + ' · ' : '';
  setText('wFore', `Heute ${tag}${parts.join(' · ')}`.trim());
}

function renderNet(sys) {
  const n = sys && sys.netzwerk;
  const show = enabled('netzwerk') && fresh(sys) && n;
  $('wNet').hidden = !show;
  if (!show) return;
  const dot = $('kvInternet').querySelector('.dot');
  dot.className = 'dot ' + (n.internet ? 'ok' : 'bad');
  setText('vInternet', n.internet ? 'Online' : 'Offline');
  const conn = n.verbindung ? n.verbindung + (n.ssid ? ' · ' + n.ssid : '') : '';
  row('kvConn', conn);
  setIcon('connIcon', /wlan|wifi/i.test(n.verbindung || '') ? 'wifi' : 'ethernet');
  row('kvIp', n.ip ? n.ip + (n.oeffentliche_ip ? ' / ' + n.oeffentliche_ip : '') : '');
  const vpn = n.vpn && n.vpn.aktiv;
  row('kvVpn', n.vpn ? (vpn ? 'Aktiv' + (n.vpn.name ? ' · ' + n.vpn.name : '') : 'Nicht aktiv') : '');
  setIcon('vpnIcon', vpn ? 'shield-check' : 'shield-off');
}

function renderSrv(sys) {
  const show = enabled('server') && fresh(sys) && sys && (num(sys.cpu && sys.cpu.temp) != null || num(sys.cpu && sys.cpu.last) != null || num(sys.ram) != null);
  $('wSrv').hidden = !show;
  if (!show) return;
  setText('sHost', sys.host || '');
  const t = num(sys.cpu && sys.cpu.temp);
  row('kvTemp', t != null ? `${Math.round(t)} °C` : '', t != null && t >= 80 ? 'hot' : t != null && t >= 70 ? 'warn' : '');
  const l = num(sys.cpu && sys.cpu.last);
  row('kvLoad', l != null ? `${Math.round(l)} %` : '', l != null && l >= 90 ? 'hot' : l != null && l >= 75 ? 'warn' : '');
  const r = num(sys.ram);
  row('kvRam', r != null ? `${Math.round(r)} %` : '', r != null && r >= 90 ? 'hot' : r != null && r >= 80 ? 'warn' : '');
  const d = num(sys.disk);
  row('kvDisk', d != null ? `${Math.round(d)} %` : '', d != null && d >= 95 ? 'hot' : d != null && d >= 85 ? 'warn' : '');
}

function renderWidgets() {
  renderWeather();
  renderNet(room.system);
  renderSrv(room.system);
  $('widgets').hidden = $('wWeather').hidden && $('wNet').hidden && $('wSrv').hidden;
}

/* ---------- Wetter laden ---------- */
async function refreshWeather(force = false) {
  if (DEMO || !enabled('wetter')) return;
  const loc = (room.wetter && room.wetter.lat != null) ? room.wetter : DEFAULT_ORT;
  const key = `${loc.lat},${loc.lon}`;
  const old = weather && Date.now() - weather.ts < 15 * 60000;
  if (!force && key === weatherKey && old) return;
  if (Date.now() - weatherTry < 60000) return; // nicht öfter als 1x pro Minute versuchen
  weatherTry = Date.now();
  try {
    weather = await fetchWeather(loc);
    weatherKey = key;
    renderWidgets();
  } catch (e) { console.warn(e.message); }
}

/* ---------- Darstellung ---------- */
function render() {
  document.body.dataset.theme = room.theme === 'dunkel' ? 'dunkel' : 'hell';
  const s = room.status || DEFAULT_STATUS;
  const col = COLORS[s.color] || COLORS.black;
  const root = document.documentElement.style;
  const dark = document.body.dataset.theme === 'dunkel';
  root.setProperty('--c', col.hex);
  root.setProperty('--c-glow', rgba(col.hex, 0.4));
  root.setProperty('--c-ink', col.ink || '#111');
  root.setProperty('--c-text', dark ? col.hex : (col.text || col.hex));
  document.body.dataset.state = s.id || 'none';
  $('statusIcon').innerHTML = icon(s.icon);
  setText('statusLabel', s.label);

  const info = room.info || {};
  const rn = (info.raumnummer || '').trim();
  setText('roomTitle', rn ? (/^[\d.\-–]/.test(rn) ? 'Raum ' + rn : rn) : 'Raumanzeige');
  setText('name', info.name);
  setText('email', info.email);
  setText('telefon', info.telefon);
  $('nameRow').hidden = !info.name;
  $('mailRow').hidden = !info.email;
  $('telRow').hidden = !info.telefon;

  $('bemerkung').hidden = !room.bemerkung;
  setText('noteText', room.bemerkung);

  const t = pickTermin(room.termine);
  $('gespraech').hidden = !t;
  if (t) {
    if (t.aktiv) setText('talkMain', `Im Gespräch bis ${t.bis} Uhr`);
    else setText('talkMain', `Nächstes Gespräch ${dayLabel(t.s)}, ${t.von} – ${t.bis} Uhr`);
    setText('talkTitle', t.titel || '');
  }

  $('logo').src = room.logo || 'assets/logo.png';
  try {
    if (info.buchungslink) { $('qr').innerHTML = qrSvg(info.buchungslink); $('bookCard').hidden = false; } else $('bookCard').hidden = true;
  } catch { $('bookCard').hidden = true; }
  try {
    if (info.barcode) { $('barcode').innerHTML = barcodeSvg(info.barcode); setText('barNum', info.barcode); $('barCard').hidden = false; } else $('barCard').hidden = true;
  } catch { $('barCard').hidden = true; }

  renderWidgets();
}

/* ---------- Aufruf (Signalton + Sprachausgabe) ---------- */
let bannerTimer = null;
async function handleCall(call) {
  if (lastCall === null) { lastCall = call && call.n != null ? call.n : 0; return; } // erster Snapshot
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
  refreshWeather();
  if (!DEMO || params.has('call')) handleCall(room.call);
}

/* ---------- Ton freischalten (iOS: click/touchend) ---------- */
const soundBtn = $('soundBtn');
async function activateSound() {
  await unlock();
  soundBtn.hidden = isUnlocked();
  requestWake();
}
soundBtn.addEventListener('click', activateSound);
['click', 'touchend'].forEach(ev => document.addEventListener(ev, () => { if (!isUnlocked()) activateSound(); }, { passive: true }));

let wake = null;
async function requestWake() {
  try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch { /* optional */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') requestWake(); });

/* ---------- Start ---------- */
hydrateIcons();
tickClock();
setInterval(tickClock, 1000);
setInterval(() => { render(); refreshWeather(); }, 30000);
render();

if (DEMO) {
  $('demoTag').hidden = false;
  const pick = params.get('status');
  const all = [...MAIN, ...SUB.flatMap(g => g.items)];
  const st = all.find(x => x.id === pick) || MAIN[3];
  const at = d => ({ datum: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, zeit: `${p2(d.getHours())}:${p2(d.getMinutes())}` });
  const s0 = at(new Date(Date.now() - 20 * 60000)), e0 = at(new Date(Date.now() + 40 * 60000));
  weather = { temp: 6.4, text: 'Leichter Regen', icon: 'cloud-rain', min: 3, max: 9, regen: 70, tag: 'Regen', ts: Date.now() };
  onRoom({
    status: st,
    theme: params.get('theme') === 'dunkel' ? 'dunkel' : 'hell',
    bemerkung: params.get('note') ?? 'Bitte die Teilnahmeunterlagen vorbereiten.',
    termine: { a: { datum: s0.datum, von: s0.zeit, bis: e0.zeit, titel: 'Kundengespräch Netzwerk' } },
    info: { raumnummer: '2.14', name: 'Leon Avdija', email: 'avdijaleon06@gmail.com', telefon: '0172 7853555', barcode: '2466533208852', buchungslink: 'https://leon0307-lab.github.io/Raumanzeige/' },
    wetter: DEFAULT_ORT,
    system: {
      ts: Date.now(), host: 'srv-01',
      cpu: { temp: 54, last: 12 }, ram: 41, disk: 63,
      netzwerk: { internet: true, latenz_ms: 14, verbindung: 'LAN', ip: '192.168.1.20', vpn: { aktiv: false } }
    }
  });
} else {
  watchRoom(onRoom, () => { $('conn').hidden = false; });
  watchConnection(ok => { $('conn').hidden = ok; });
}
