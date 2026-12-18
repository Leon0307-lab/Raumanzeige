// Status-Definitionen: Farbe = Rahmenfarbe der Anzeige
export const COLORS = {
  green: { hex: '#00c853', ink: '#0b1f12', text: '#1e8e3e', name: 'Grün' },
  yellow: { hex: '#ffd600', ink: '#241c00', text: '#a67c00', name: 'Gelb' },
  orange: { hex: '#ff9100', ink: '#2a1500', text: '#c25e00', name: 'Orange' },
  red: { hex: '#ff1744', ink: '#ffffff', text: '#d0102f', name: 'Rot' },
  black: { hex: '#9e9e9e', ink: '#111111', text: '#4b5563', name: 'Grau' } // "Schwarz" wäre auf dem dunklen Hintergrund unsichtbar
};

// Die 6 wichtigsten Status (groß im Interface)
export const MAIN = [
  { id: 'verfuegbar', icon: 'check-circle', label: 'Verfügbar', color: 'green' },
  { id: 'reinkommen', icon: 'door-open', label: 'Bitte reinkommen', color: 'green' },
  { id: 'warten', icon: 'hourglass', label: 'Bitte kurz warten', color: 'yellow' },
  { id: 'meeting', icon: 'headset', label: 'Im Meeting', color: 'red' },
  { id: 'nichtstoeren', icon: 'no-entry', label: 'Bitte nicht stören', color: 'red' },
  { id: 'ausser-haus', icon: 'log-out', label: 'Außer Haus', color: 'black' }
];

// Untermenü: [Icon, Text, Farbe]
const G = (id, title, icon, items) => ({ id, title, icon, items });
export const GROUPS = [
  G('arbeit', 'Arbeit & Verfügbarkeit', 'clipboard', [
    ['globe', 'Online', 'green'], ['laptop', 'Arbeitsbereit', 'green'], ['message', 'Ansprechbar', 'green'],
    ['home', 'Im Homeoffice', 'green'], ['monitor', 'Am Arbeitsplatz', 'green'], ['clipboard', 'Bereit für Aufgaben', 'green'],
    ['help-circle', 'Offen für Fragen', 'green'], ['timer', 'Kurz beschäftigt', 'yellow'], ['refresh', 'Gerade ausgelastet', 'yellow'],
    ['target', 'Konzentration erforderlich', 'yellow'], ['alert-triangle', 'Eingeschränkt erreichbar', 'orange'],
    ['ban', 'Nicht verfügbar', 'red'], ['power', 'Offline', 'red'], ['moon', 'Feierabend', 'black']
  ]),
  G('meetings', 'Meetings & Telefonate', 'video', [
    ['video', 'In einer Videokonferenz', 'red'], ['phone', 'Telefongespräch', 'red'], ['phone-call', 'Telefonkonferenz', 'red'],
    ['users', 'Kundengespräch', 'red'], ['users', 'Teammeeting', 'red'], ['presentation', 'Besprechung', 'red'],
    ['calendar', 'Termin', 'orange'], ['file-text', 'Meeting-Vorbereitung', 'yellow'], ['hourglass', 'Warte auf Meeting', 'yellow'],
    ['mic', 'Mikrofon aktiv', 'red'], ['camera', 'Kamera aktiv', 'red'], ['phone-off', 'Bitte nicht anrufen', 'red'],
    ['message', 'Nur per Chat erreichbar', 'orange']
  ]),
  G('fokus', 'Konzentration & Produktivität', 'brain', [
    ['brain', 'Deep Work', 'red'], ['target', 'Fokuszeit', 'orange'], ['book-open', 'Lerne gerade', 'orange'],
    ['pencil', 'In Bearbeitung', 'orange'], ['puzzle', 'Problemlösung', 'orange'], ['search', 'Recherche', 'orange'],
    ['bar-chart', 'Analyse', 'orange'], ['file-text', 'Dokumentation', 'orange'], ['code', 'Programmierung', 'orange'],
    ['bug', 'Fehlerbehebung', 'orange'], ['rocket', 'Projektarbeit', 'orange'], ['trending-up', 'Auswertung', 'orange'],
    ['lightbulb', 'Kreativphase', 'orange'], ['lock', 'Ungestörtes Arbeiten', 'red'], ['timer', 'Zeitkritische Aufgabe', 'red']
  ]),
  G('pause', 'Pausen & Alltag', 'coffee', [
    ['coffee', 'Kaffeepause', 'yellow'], ['coffee', 'Teepause', 'yellow'], ['utensils', 'Mittagspause', 'yellow'],
    ['utensils', 'Essen', 'yellow'], ['map-pin', 'Kurzer Spaziergang', 'yellow'], ['wind', 'Frische Luft schnappen', 'yellow'],
    ['log-out', 'Kurz weg', 'yellow'], ['droplet', 'Trinkpause', 'yellow'], ['leaf', 'Entspannungspause', 'yellow'],
    ['paw', 'Hundespaziergang', 'yellow'], ['activity', 'Bewegungspause', 'yellow'], ['cart', 'Kurz einkaufen', 'yellow'],
    ['door-open', 'Bin gleich zurück', 'yellow'], ['hourglass', 'Dauert einen Moment', 'yellow']
  ]),
  G('homeoffice', 'Homeoffice', 'home', [
    ['home', 'Im Homeoffice', 'green'], ['home', 'Arbeite von zu Hause', 'green'], ['wifi', 'Internetverbindung stabil', 'green'],
    ['signal', 'Schlechte Verbindung', 'orange'], ['plug', 'Technische Probleme', 'orange'],
    ['cpu', 'Rechner wird aktualisiert', 'orange'], ['refresh', 'Neustart läuft', 'yellow'],
    ['sliders', 'Arbeitsplatz wird eingerichtet', 'yellow'], ['battery', 'Akku wird geladen', 'yellow'],
    ['headphones', 'Headset aufgesetzt', 'red'], ['bell-off', 'Türklingel bitte ignorieren', 'orange'], ['package', 'Paketannahme', 'yellow'],
    ['paw', 'Haustier-Unterbrechung', 'yellow'], ['users', 'Private Unterbrechung', 'yellow'], ['door-open', 'Kurz an der Tür', 'yellow']
  ]),
  G('abwesend', 'Abwesenheit & Feierabend', 'sun', [
    ['sun', 'Urlaub', 'red'], ['thermometer', 'Krank', 'red'], ['heart-pulse', 'Arzttermin', 'red'], ['car', 'Unterwegs', 'orange'],
    ['train', 'Auf dem Weg', 'orange'], ['building', 'Im Büro', 'green'], ['calendar', 'Externer Termin', 'orange'],
    ['clock', 'Arbeitszeit beendet', 'black'], ['moon', 'Feierabend', 'black'], ['power', 'Arbeitstag beendet', 'black'],
    ['bed', 'Nicht im Dienst', 'black'], ['smile', 'Freier Tag', 'black'], ['calendar-check', 'Überstundenabbau', 'red'],
    ['umbrella', 'Betriebsurlaub', 'red']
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

export const DEFAULT_STATUS = { id: 'none', icon: 'info', label: 'Kein Status', color: 'black' };
