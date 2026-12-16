// Firebase-Konfiguration des Projekts "raumanzeige".
// (Diese Werte sind bei Firebase-Web-Apps öffentlich; geschützt wird über database.rules.json.)
export const firebaseConfig = {
  apiKey: 'AIzaSyCq2IgHgaFOQQzLHQCN76uqtTx8Oo7GPts',
  authDomain: 'raumanzeige.firebaseapp.com',
  databaseURL: 'https://raumanzeige-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'raumanzeige',
  storageBucket: 'raumanzeige.firebasestorage.app',
  messagingSenderId: '587720533153',
  appId: '1:587720533153:web:1dd27726c6598be9fabce0'
};

// Interne Pseudo-Mail-Domain: aus "Vorname Nachname" wird vorname.nachname@raumanzeige.example
// (Firebase braucht eine E-Mail; es wird nie eine Mail verschickt.)
export const MAIL_DOMAIN = 'raumanzeige.example';
