// >>> HIER DIE WERTE AUS DER FIREBASE-KONSOLE EINTRAGEN <<<
// Projekteinstellungen > Allgemein > Meine Apps > Web-App > SDK-Konfiguration
// (Diese Werte sind bei Firebase-Web-Apps öffentlich; geschützt wird über database.rules.json.)
export const firebaseConfig = {
  apiKey: 'DEIN_API_KEY',
  authDomain: 'DEIN_PROJEKT.firebaseapp.com',
  databaseURL: 'https://DEIN_PROJEKT-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'DEIN_PROJEKT',
  appId: 'DEIN_APP_ID'
};

// Interne Pseudo-Mail-Domain: aus "Vorname Nachname" wird vorname.nachname@raumanzeige.example
// (Firebase braucht eine E-Mail; es wird nie eine Mail verschickt.)
export const MAIL_DOMAIN = 'raumanzeige.example';
