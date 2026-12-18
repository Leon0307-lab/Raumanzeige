// Wetter über Open-Meteo (kostenlos, ohne API-Schlüssel, direkt aus dem Browser).
export const DEFAULT_ORT = { ort: 'Oerlinghausen', lat: 51.9611, lon: 8.6619 };

// WMO-Wettercodes -> deutscher Text + Icon
export function describe(code, isDay = 1) {
  const c = Number(code);
  if (c === 0) return { text: isDay ? 'Sonnig' : 'Klar', icon: isDay ? 'sun' : 'moon' };
  if (c === 1) return { text: 'Überwiegend klar', icon: isDay ? 'cloud-sun' : 'cloud' };
  if (c === 2) return { text: 'Teils bewölkt', icon: 'cloud-sun' };
  if (c === 3) return { text: 'Bedeckt', icon: 'cloud' };
  if (c === 45 || c === 48) return { text: 'Nebel', icon: 'cloud-fog' };
  if (c >= 51 && c <= 57) return { text: 'Nieselregen', icon: 'cloud-rain' };
  if (c >= 61 && c <= 67) return { text: 'Regen', icon: 'cloud-rain' };
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { text: 'Schnee', icon: 'cloud-snow' };
  if (c >= 80 && c <= 82) return { text: 'Regenschauer', icon: 'cloud-rain' };
  if (c >= 95) return { text: 'Gewitter', icon: 'cloud-lightning' };
  return { text: 'Wechselhaft', icon: 'cloud' };
}

export async function fetchWeather({ lat, lon }) {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(lat) + '&longitude=' + encodeURIComponent(lon) +
    '&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    '&timezone=Europe%2FBerlin&forecast_days=1';
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error('Wetter HTTP ' + r.status);
  const j = await r.json();
  const cur = j.current || {}, d = j.daily || {};
  const code = cur.weather_code ?? cur.weathercode;
  const isDay = cur.is_day ?? 1;
  const dcode = (d.weather_code || d.weathercode || [])[0];
  if (cur.temperature_2m == null || code == null) throw new Error('Wetter: unerwartete Antwort');
  const now = describe(code, isDay);
  return {
    temp: cur.temperature_2m, text: now.text, icon: now.icon,
    min: (d.temperature_2m_min || [])[0], max: (d.temperature_2m_max || [])[0],
    regen: (d.precipitation_probability_max || [])[0],
    tag: dcode != null ? describe(dcode, 1).text : now.text,
    ts: Date.now()
  };
}

// Ortssuche (Name -> Koordinaten)
export async function geocode(name) {
  const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(name) + '&count=1&language=de&format=json';
  const r = await fetch(url);
  if (!r.ok) throw new Error('Ortssuche HTTP ' + r.status);
  const j = await r.json();
  const o = (j.results || [])[0];
  if (!o) throw new Error('Ort nicht gefunden');
  return { ort: o.name + (o.admin1 ? ', ' + o.admin1 : ''), lat: o.latitude, lon: o.longitude };
}
