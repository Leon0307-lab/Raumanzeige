import { configured, login, register, logout, watchAuth, watchRoom, updateRoom, pushTermin } from './db.js';
import { MAIN, SUB, COLORS, DEFAULT_STATUS } from './status-data.js';
import { barcodeSvg } from './code128.js';
import { qrSvg } from './qr.js';
import { unlock, announce } from './sound.js';
import { icon, hydrateIcons } from './icons.js';
import { geocode, DEFAULT_ORT } from './weather.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
let room = {};
let unsubRoom = null;

/* ---------- Hilfen ---------- */
function say(el, text, kind) { el.textContent = text || ''; el.classList.remove('ok', 'err'); if (kind) el.classList.add(kind); }
function fill(el, value) { if (document.activeElement !== el) el.value = value || ''; }
const errText = e => {
  const c = (e && e.code) || '';
  if (/PERMISSION_DENIED|permission/i.test(c + (e.message || ''))) return 'Keine Berechtigung – Datenbank-Regeln und Konto prüfen (siehe README).';
  return 'Fehler: ' + (e && e.message ? e.message : e);
};
async function safe(msgEl, fn, okText) {
  try { await fn(); if (okText) { say(msgEl, okText, 'ok'); setTimeout(() => say(msgEl, ''), 2500); } }
  catch (e) { say(msgEl, errText(e), 'err'); }
}
const p2 = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };

/* ---------- Anmeldung ---------- */
if (!configured) $('notConfigured').hidden = false;
if (params.has('setup')) $('registerBtn').hidden = false;

const authMsg = e => {
  switch (e && e.code) {
    case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found': case 'auth/invalid-login-credentials':
      return 'Name oder PIN ist falsch.';
    case 'auth/too-many-requests': return 'Zu viele Versuche. Bitte kurz warten.';
    case 'auth/network-request-failed': return 'Keine Internetverbindung.';
    case 'auth/email-already-in-use': return 'Dieses Konto gibt es schon – bitte anmelden.';
    case 'auth/operation-not-allowed': return 'In Firebase ist „E-Mail/Passwort“ noch nicht aktiviert.';
    case 'auth/weak-password': return 'PIN zu schwach – Firebase verlangt mindestens 6 Zeichen.';
    default: return 'Fehler: ' + (e && e.message ? e.message : e);
  }
};
function creds() {
  const vor = $('vor').value.trim(), nach = $('nach').value.trim(), pin = $('pin').value.trim();
  if (!vor || !nach) throw { code: 'x', message: 'Bitte Vor- und Nachname eingeben.' };
  if (!/^\d{6}$/.test(pin)) throw { code: 'x', message: 'Die PIN muss genau 6 Ziffern haben.' };
  return [vor, nach, pin];
}
async function doAuth(fn, btn) {
  const msg = $('loginMsg');
  say(msg, '');
  btn.disabled = true;
  try { await fn(...creds()); $('pin').value = ''; }
  catch (e) { say(msg, authMsg(e), 'err'); }
  btn.disabled = false;
}
$('loginForm').addEventListener('submit', e => { e.preventDefault(); doAuth(login, $('loginBtn')); });
$('registerBtn').addEventListener('click', () => doAuth(register, $('registerBtn')));
$('logoutBtn').addEventListener('click', () => logout());

if (configured) {
  watchAuth(user => {
    if (user) {
      $('loginView').hidden = true; $('appView').hidden = false;
      const n = (user.email || '').split('@')[0].split('.').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      $('whoName').textContent = n || 'Angemeldet';
      if (!unsubRoom) watchRoom(r => { room = r; renderAll(); }).then(u => { unsubRoom = u; });
    } else {
      if (unsubRoom) { unsubRoom(); unsubRoom = null; }
      $('appView').hidden = true; $('loginView').hidden = false;
    }
  });
} else {
  $('loginView').hidden = false;
}

/* ---------- Status ---------- */
const colorOf = k => (COLORS[k] || COLORS.black).hex;
const inkOf = k => (COLORS[k] || COLORS.black).ink;
async function setStatus(s) {
  await safe($('statusMsg'), () => updateRoom({
    status: { id: s.id, icon: s.icon, label: s.label, color: s.color, since: Date.now() }
  }));
}
function tile(s, cls, big) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.style.setProperty('--bg-c', colorOf(s.color));
  b.style.setProperty('--ink-c', inkOf(s.color));
  b.dataset.id = s.id;
  const badge = document.createElement('span');
  badge.className = big ? 'tbadge' : 'cbadge';
  badge.innerHTML = icon(s.icon);
  const label = document.createElement('span');
  label.className = big ? 'tl' : 'cl';
  label.textContent = s.label;
  b.append(badge, label);
  b.addEventListener('click', () => setStatus(s));
  return b;
}
function buildStatusUi() {
  const mg = $('mainGrid');
  MAIN.forEach(s => mg.append(tile(s, 'tile', true)));
  const sg = $('subGroups');
  SUB.forEach(g => {
    const d = document.createElement('details');
    d.className = 'sub-group';
    const sm = document.createElement('summary');
    const gi = document.createElement('span'); gi.className = 'ico'; gi.innerHTML = icon(g.icon);
    const gt = document.createElement('span'); gt.textContent = g.title;
    sm.append(gi, gt);
    const chips = document.createElement('div'); chips.className = 'chips';
    g.items.forEach(s => chips.append(tile(s, 'chip', false)));
    d.append(sm, chips);
    sg.append(d);
  });
  $('filter').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    sg.querySelectorAll('.sub-group').forEach(d => {
      let any = false;
      d.querySelectorAll('.chip').forEach(c => {
        const hit = !q || c.textContent.toLowerCase().includes(q);
        c.hidden = !hit; any = any || hit;
      });
      d.hidden = !any;
      if (q) d.open = true;
    });
  });
}
hydrateIcons();
buildStatusUi();

/* ---------- Aufruf ---------- */
function ansage() {
  return { text: $('ansageText').value.trim() || 'Bitte kommen Sie herein.', lautstaerke: Number($('ansageVol').value) };
}
$('ansageText').addEventListener('change', () => safe($('statusMsg'), () => updateRoom({ ansage: ansage() })));
$('ansageVol').addEventListener('change', () => safe($('statusMsg'), () => updateRoom({ ansage: ansage() })));
$('callBtn').addEventListener('click', () => {
  const a = ansage();
  safe($('statusMsg'), () => updateRoom({ ansage: a, call: { n: Date.now(), text: a.text } }));
  $('callLbl').textContent = 'Aufruf gesendet';
  setTimeout(() => { $('callLbl').textContent = 'Aufrufen (Signalton + Sprachansage)'; }, 2000);
});
$('callTestBtn').addEventListener('click', async () => { await unlock(); const a = ansage(); announce(a.text, a.lautstaerke); });

/* ---------- Bemerkung ---------- */
$('noteSave').addEventListener('click', () => safe($('statusMsg'), () => updateRoom({ bemerkung: $('bemerkung').value.trim() || null })));
$('noteClear').addEventListener('click', () => { $('bemerkung').value = ''; return safe($('statusMsg'), () => updateRoom({ bemerkung: null })); });
$('bemerkung').addEventListener('keydown', e => { if (e.key === 'Enter') $('noteSave').click(); });

/* ---------- Termine ---------- */
$('tDatum').value = todayStr();
$('terminForm').addEventListener('submit', async e => {
  e.preventDefault();
  const t = { datum: $('tDatum').value, von: $('tVon').value, bis: $('tBis').value, titel: $('tTitel').value.trim() };
  const m = $('terminMsg');
  if (!t.datum || !t.von || !t.bis) return say(m, 'Bitte Datum, Von und Bis angeben.', 'err');
  if (t.bis <= t.von) return say(m, '„Bis“ muss nach „Von“ liegen.', 'err');
  if (!t.titel) delete t.titel;
  await safe(m, () => pushTermin(t), 'Gespräch eingetragen.');
  $('tTitel').value = '';
});
const terminEnd = t => new Date(`${t.datum}T${t.bis}:00`);
function renderTermine() {
  const ul = $('terminList');
  ul.textContent = '';
  const entries = Object.entries(room.termine || {}).filter(([, t]) => t && t.datum)
    .sort((a, b) => (a[1].datum + a[1].von).localeCompare(b[1].datum + b[1].von));
  if (!entries.length) { const li = document.createElement('li'); li.textContent = 'Keine Gespräche eingetragen.'; ul.append(li); return; }
  const now = new Date();
  entries.forEach(([key, t]) => {
    const li = document.createElement('li');
    if (terminEnd(t) < now) li.className = 'past';
    const d = new Date(t.datum + 'T00:00:00');
    const span = document.createElement('span');
    span.textContent = `${d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}  ${t.von}–${t.bis} Uhr${t.titel ? ' · ' + t.titel : ''}`;
    const del = document.createElement('button'); del.type = 'button'; del.className = 'btn'; del.textContent = 'Löschen';
    del.addEventListener('click', () => safe($('terminMsg'), () => updateRoom({ ['termine/' + key]: null })));
    li.append(span, del);
    ul.append(li);
  });
}
$('terminCleanup').addEventListener('click', () => {
  const now = new Date(), upd = {};
  Object.entries(room.termine || {}).forEach(([k, t]) => { if (!t || !t.datum || terminEnd(t) < now) upd['termine/' + k] = null; });
  if (Object.keys(upd).length) safe($('terminMsg'), () => updateRoom(upd), 'Vergangene Gespräche gelöscht.');
});

/* ---------- Raum & Kontakt ---------- */
function previews() {
  const bar = $('iBar').value.trim(), link = $('iLink').value.trim();
  try { $('barPrev').innerHTML = bar ? barcodeSvg(bar, 70) : ''; } catch (e) { $('barPrev').textContent = e.message; }
  try { $('qrPrev').innerHTML = link ? qrSvg(link) : ''; } catch (e) { $('qrPrev').textContent = e.message; }
}
['iBar', 'iLink'].forEach(id => $(id).addEventListener('input', previews));
$('infoForm').addEventListener('submit', e => {
  e.preventDefault();
  const m = $('infoMsg');
  const info = {
    raumnummer: $('iRaum').value.trim(), name: $('iName').value.trim(), email: $('iMail').value.trim(),
    telefon: $('iTel').value.trim(), barcode: $('iBar').value.trim(), buchungslink: $('iLink').value.trim()
  };
  if (info.buchungslink && !/^https?:\/\//i.test(info.buchungslink)) return say(m, 'Der Link muss mit https:// beginnen.', 'err');
  try { if (info.barcode) barcodeSvg(info.barcode); if (info.buchungslink) qrSvg(info.buchungslink); }
  catch (err) { return say(m, err.message, 'err'); }
  Object.keys(info).forEach(k => { if (!info[k]) info[k] = null; });
  safe(m, () => updateRoom({ info }), 'Gespeichert.');
});

/* ---------- Logo ---------- */
function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
    fr.onload = () => {
      if (file.type === 'image/svg+xml') {
        return fr.result.length < 250000 ? resolve(fr.result) : reject(new Error('SVG zu groß (max. 250 KB).'));
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Bild konnte nicht geladen werden.'));
      img.onload = () => {
        const max = 600, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/png'));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
$('logoFile').addEventListener('change', async e => {
  const f = e.target.files[0];
  if (!f) return;
  const m = $('logoMsg');
  try {
    const url = await toDataUrl(f);
    await safe(m, () => updateRoom({ logo: url }), 'Logo geändert.');
  } catch (err) { say(m, err.message, 'err'); }
  e.target.value = '';
});
$('logoReset').addEventListener('click', () => safe($('logoMsg'), () => updateRoom({ logo: null }), 'Standard-Logo aktiv.'));


/* ---------- Darstellung & Widgets ---------- */
$('sTheme').addEventListener('change', () => safe($('wOrtMsg'), () => updateRoom({ theme: $('sTheme').value }), 'Design geändert.'));
[['sWetter', 'wetter'], ['sNetz', 'netzwerk'], ['sServer', 'server']].forEach(([id, key]) =>
  $(id).addEventListener('change', () => safe($('wOrtMsg'), () => updateRoom({ ['anzeige/' + key]: $(id).checked }))));
$('wOrtBtn').addEventListener('click', async () => {
  const name = $('wOrtIn').value.trim(), m = $('wOrtMsg');
  if (!name) return say(m, 'Bitte einen Ort eingeben.', 'err');
  say(m, 'Suche …');
  try {
    const o = await geocode(name);
    await updateRoom({ wetter: o });
    say(m, `Ort gespeichert: ${o.ort}`, 'ok');
  } catch (e) { say(m, e.message === 'Ort nicht gefunden' ? 'Ort nicht gefunden.' : errText(e), 'err'); }
});
function sysInfo() {
  const sys = room.system, el = $('sysInfo');
  if (!sys || !sys.ts) { el.textContent = 'Serverdaten: noch keine empfangen. Netzwerk und CPU-Temperatur kommen vom Hilfsprogramm im Ordner agent/ (siehe README).'; return; }
  const min = Math.max(0, Math.round((Date.now() - sys.ts) / 60000));
  el.textContent = `Serverdaten${sys.host ? ' von ' + sys.host : ''}: zuletzt vor ${min} Min.${min >= 5 ? ' (zu alt, wird auf der Anzeige ausgeblendet)' : ''}`;
}

/* ---------- Anzeige der Daten ---------- */
function renderAll() {
  const s = room.status || DEFAULT_STATUS;
  document.documentElement.style.setProperty('--c', colorOf(s.color));
  $('curIcon').innerHTML = icon(s.icon);
  document.documentElement.style.setProperty('--ink-on', inkOf(s.color));
  $('curLabel').textContent = s.label;
  $('curNote').textContent = room.bemerkung ? '„' + room.bemerkung + '“' : '';
  document.querySelectorAll('.tile, .chip').forEach(b => b.classList.toggle('active', b.dataset.id === s.id));
  $('callBox').hidden = s.id !== 'reinkommen';

  fill($('bemerkung'), room.bemerkung);
  const i = room.info || {};
  fill($('iRaum'), i.raumnummer); fill($('iName'), i.name); fill($('iMail'), i.email);
  fill($('iTel'), i.telefon); fill($('iBar'), i.barcode); fill($('iLink'), i.buchungslink);
  const a = room.ansage || {};
  if (a.text) fill($('ansageText'), a.text);
  if (a.lautstaerke != null && document.activeElement !== $('ansageVol')) $('ansageVol').value = a.lautstaerke;
  $('logoPrev').src = room.logo || 'assets/logo.png';
  if (document.activeElement !== $('sTheme')) $('sTheme').value = room.theme === 'dunkel' ? 'dunkel' : 'hell';
  const an = room.anzeige || {};
  $('sWetter').checked = an.wetter !== false; $('sNetz').checked = an.netzwerk !== false; $('sServer').checked = an.server !== false;
  fill($('wOrtIn'), (room.wetter && room.wetter.ort) || DEFAULT_ORT.ort);
  sysInfo();
  previews();
  renderTermine();
}
