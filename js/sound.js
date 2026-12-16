// Signalton (Web Audio) + Sprachausgabe (SpeechSynthesis)
let ctx = null;
let voices = [];

function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch { voices = []; } }
try { loadVoices(); speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch { /* kein TTS */ }

// Muss durch eine Berührung/Klick ausgelöst werden (Browser-Vorgabe, v. a. iPad/Safari)
export async function unlock() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    await ctx.resume();
    // iOS: erst ein (stummer) Ton innerhalb der Berührung schaltet die Wiedergabe frei
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  } catch { /* ignorieren */ }
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  } catch { /* kein TTS */ }
  return isUnlocked();
}
export const isUnlocked = () => !!ctx && ctx.state === 'running';

// Professioneller Zwei-Ton-Gong (E5 -> C5), weicher Ausklang
export function chime(volume = 0.8) {
  if (!ctx) return 0;
  if (ctx.state !== 'running') ctx.resume();
  const t0 = ctx.currentTime + 0.05;
  const notes = [[659.25, 0], [523.25, 0.5]];
  notes.forEach(([f, dt]) => {
    [[1, 0.55], [2, 0.22], [3, 0.08]].forEach(([mult, amp]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * mult;
      const t = t0 + dt;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * amp), t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 1.7);
    });
  });
  return 1700;
}

export function speak(text, volume = 0.8) {
  return new Promise(resolve => {
    try {
      if (!text) return resolve();
      loadVoices();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE';
      const v = voices.find(x => x.lang === 'de-DE') || voices.find(x => x.lang && x.lang.toLowerCase().startsWith('de'));
      if (v) u.voice = v;
      u.rate = 0.95; u.pitch = 1; u.volume = volume;
      u.onend = u.onerror = () => resolve();
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch { resolve(); }
  });
}

// Aufruf: erst Signalton, dann Ansage
export async function announce(text, volume = 0.8) {
  const wait = chime(volume);
  await new Promise(r => setTimeout(r, wait ? 1300 : 0));
  await speak(text, volume);
}
