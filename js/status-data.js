// Status-Definitionen: Farbe = Rahmenfarbe der Anzeige
export const COLORS = {
  green: { hex: '#00c853', name: 'Grün' },
  yellow: { hex: '#ffd600', name: 'Gelb' },
  orange: { hex: '#ff9100', name: 'Orange' },
  red: { hex: '#ff1744', name: 'Rot' },
  black: { hex: '#9e9e9e', name: 'Grau' } // "Schwarz" wäre auf dem dunklen Hintergrund unsichtbar
};

// Die 6 wichtigsten Status (groß im Interface)
export const MAIN = [
  { id: 'verfuegbar', icon: '✅', label: 'Verfügbar', color: 'green' },
  { id: 'reinkommen', icon: '🚪', label: 'Bitte reinkommen', color: 'green' },
  { id: 'warten', icon: '✋', label: 'Bitte kurz warten', color: 'yellow' },
  { id: 'meeting', icon: '🎧', label: 'Im Meeting', color: 'red' },
  { id: 'nichtstoeren', icon: '⛔', label: 'Bitte nicht stören', color: 'red' },
  { id: 'ausser-haus', icon: '🚶', label: 'Außer Haus', color: 'black' }
];

// Untermenü: [Icon, Text, Farbe]
const G = (id, title, icon, items) => ({ id, title, icon, items });
export const GROUPS = [
  G('arbeit', 'Arbeit & Verfügbarkeit', '💼', [
    ['🌐', 'Online', 'green'], ['💻', 'Arbeitsbereit', 'green'], ['💬', 'Ansprechbar', 'green'],
    ['🏠', 'Im Homeoffice', 'green'], ['🖥️', 'Am Arbeitsplatz', 'green'], ['📋', 'Bereit für Aufgaben', 'green'],
    ['❓', 'Offen für Fragen', 'green'], ['⏱️', 'Kurz beschäftigt', 'yellow'], ['🔄', 'Gerade ausgelastet', 'yellow'],
    ['🎯', 'Konzentration erforderlich', 'yellow'], ['⚠️', 'Eingeschränkt erreichbar', 'orange'],
    ['🚫', 'Nicht verfügbar', 'red'], ['📴', 'Offline', 'red'], ['🌙', 'Feierabend', 'black']
  ]),
  G('meetings', 'Meetings & Telefonate', '💻', [
    ['🎧', 'In einer Videokonferenz', 'red'], ['📞', 'Telefongespräch', 'red'], ['📞', 'Telefonkonferenz', 'red'],
    ['🗣️', 'Kundengespräch', 'red'], ['👥', 'Teammeeting', 'red'], ['👨‍💻', 'Besprechung', 'red'],
    ['📅', 'Termin', 'orange'], ['📝', 'Meeting-Vorbereitung', 'yellow'], ['⏳', 'Warte auf Meeting', 'yellow'],
    ['🎙️', 'Mikrofon aktiv', 'red'], ['📹', 'Kamera aktiv', 'red'], ['🔇', 'Bitte nicht anrufen', 'red'],
    ['💬', 'Nur per Chat erreichbar', 'orange']
  ]),
  G('fokus', 'Konzentration & Produktivität', '🧠', [
    ['🧠', 'Deep Work', 'red'], ['🎯', 'Fokuszeit', 'orange'], ['📚', 'Lerne gerade', 'orange'],
    ['✍️', 'In Bearbeitung', 'orange'], ['🧩', 'Problemlösung', 'orange'], ['🔍', 'Recherche', 'orange'],
    ['📊', 'Analyse', 'orange'], ['📝', 'Dokumentation', 'orange'], ['🖥️', 'Programmierung', 'orange'],
    ['🛠️', 'Fehlerbehebung', 'orange'], ['🚀', 'Projektarbeit', 'orange'], ['📈', 'Auswertung', 'orange'],
    ['💡', 'Kreativphase', 'orange'], ['🔐', 'Ungestörtes Arbeiten', 'red'], ['⏱️', 'Zeitkritische Aufgabe', 'red']
  ]),
  G('pause', 'Pausen & Alltag', '☕', [
    ['☕', 'Kaffeepause', 'yellow'], ['🍵', 'Teepause', 'yellow'], ['🍽️', 'Mittagspause', 'yellow'],
    ['🥪', 'Essen', 'yellow'], ['🚶', 'Kurzer Spaziergang', 'yellow'], ['🌬️', 'Frische Luft schnappen', 'yellow'],
    ['🚻', 'Kurz weg', 'yellow'], ['💧', 'Trinkpause', 'yellow'], ['🧘', 'Entspannungspause', 'yellow'],
    ['🐕', 'Hundespaziergang', 'yellow'], ['🏃', 'Bewegungspause', 'yellow'], ['🛒', 'Kurz einkaufen', 'yellow'],
    ['🚪', 'Bin gleich zurück', 'yellow'], ['⏳', 'Dauert einen Moment', 'yellow']
  ]),
  G('homeoffice', 'Homeoffice', '🏠', [
    ['🏠', 'Im Homeoffice', 'green'], ['🏡', 'Arbeite von zu Hause', 'green'], ['🛜', 'Internetverbindung stabil', 'green'],
    ['📶', 'Schlechte Verbindung', 'orange'], ['🔌', 'Technische Probleme', 'orange'],
    ['🖥️', 'Rechner wird aktualisiert', 'orange'], ['🔄', 'Neustart läuft', 'yellow'],
    ['🛠️', 'Arbeitsplatz wird eingerichtet', 'yellow'], ['🔋', 'Akku wird geladen', 'yellow'],
    ['🎧', 'Headset aufgesetzt', 'red'], ['🔕', 'Türklingel bitte ignorieren', 'orange'], ['📦', 'Paketannahme', 'yellow'],
    ['🐈', 'Haustier-Unterbrechung', 'yellow'], ['👨‍👩‍👧', 'Private Unterbrechung', 'yellow'], ['🚪', 'Kurz an der Tür', 'yellow']
  ]),
  G('abwesend', 'Abwesenheit & Feierabend', '🌴', [
    ['🌴', 'Urlaub', 'red'], ['🤒', 'Krank', 'red'], ['🏥', 'Arzttermin', 'red'], ['🚗', 'Unterwegs', 'orange'],
    ['🚆', 'Auf dem Weg', 'orange'], ['🏢', 'Im Büro', 'green'], ['📅', 'Externer Termin', 'orange'],
    ['🕒', 'Arbeitszeit beendet', 'black'], ['🌙', 'Feierabend', 'black'], ['📴', 'Arbeitstag beendet', 'black'],
    ['🛌', 'Nicht im Dienst', 'black'], ['🎉', 'Freier Tag', 'black'], ['🗓️', 'Überstundenabbau', 'red'],
    ['🏖️', 'Betriebsurlaub', 'red']
  ])
];

const slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Flache Liste des Untermenüs (ohne Status, die schon groß oben stehen)
const mainLabels = new Set(MAIN.map(m => m.label));
export const SUB = GROUPS.map(g => ({
  ...g,
  items: g.items
    .filter(([, label]) => !mainLabels.has(label))
    .map(([icon, label, color]) => ({ id: `${g.id}-${slug(label)}`, icon, label, color, group: g.title }))
}));

export const DEFAULT_STATUS = { id: 'none', icon: 'ℹ️', label: 'Kein Status', color: 'black' };
