// Firebase-Anbindung (Realtime Database + Auth), lädt das SDK erst bei Bedarf.
import { firebaseConfig, MAIL_DOMAIN } from './firebase-config.js';

const V = '10.12.2';
export const configured = !String(firebaseConfig.apiKey).startsWith('DEIN');

let fb = null;
async function load() {
  if (fb) return fb;
  const base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [app, auth, db] = await Promise.all([
    import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-database.js')
  ]);
  const a = app.initializeApp(firebaseConfig);
  fb = { auth: auth.getAuth(a), db: db.getDatabase(a), A: auth, D: db };
  return fb;
}

export const normalize = s => String(s).trim().toLowerCase().replace(/ß/g, 'ss').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const emailFor = (vor, nach) => `${normalize(vor)}.${normalize(nach)}@${MAIL_DOMAIN}`;

export async function login(vor, nach, pin) {
  const { auth, A } = await load();
  return A.signInWithEmailAndPassword(auth, emailFor(vor, nach), pin);
}
export async function register(vor, nach, pin) {
  const { auth, A } = await load();
  return A.createUserWithEmailAndPassword(auth, emailFor(vor, nach), pin);
}
export async function logout() { const { auth, A } = await load(); return A.signOut(auth); }
export async function watchAuth(cb) { const { auth, A } = await load(); return A.onAuthStateChanged(auth, cb); }

export async function watchRoom(cb, onError) {
  const { db, D } = await load();
  return D.onValue(D.ref(db, 'room'), s => cb(s.val() || {}), onError);
}
export async function watchConnection(cb) {
  const { db, D } = await load();
  return D.onValue(D.ref(db, '.info/connected'), s => cb(!!s.val()));
}
// Mehrere Pfade unterhalb von /room auf einmal schreiben: update({ 'status': {...}, 'info/name': 'x' })
export async function updateRoom(values) {
  const { db, D } = await load();
  return D.update(D.ref(db, 'room'), values);
}
export async function pushTermin(t) {
  const { db, D } = await load();
  return D.push(D.ref(db, 'room/termine'), t);
}
