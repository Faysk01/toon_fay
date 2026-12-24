// ==============================================================================
// LOCALISATION DES LIVRAISONS (inspiré d'iRaaGa)
// Le client donne sa position GPS (ou place l'épingle sur la carte) :
// le livreur le trouve même sans adresse précise.
// ==============================================================================

export type GeoPoint = { latitude: number; longitude: number; accuracy?: number | null };

/** Villes proposées + centre de la carte quand le client place l'épingle lui-même */
export const CITY_CENTERS: Record<string, [number, number]> = {
  "Ouagadougou": [12.3714, -1.5197],
  "Bobo-Dioulasso": [11.1771, -4.2979],
  "Koudougou": [12.2526, -2.3627],
  "Ouahigouya": [13.5828, -2.4216],
  "Banfora": [10.6333, -4.7667],
  "Kaya": [13.0917, -1.0844],
  "Abidjan": [5.36, -4.0083],
  "Bamako": [12.6392, -8.0029],
  "Niamey": [13.5116, 2.1254],
  "Dakar": [14.7167, -17.4677],
  "Lomé": [6.1319, 1.2228],
  "Cotonou": [6.3703, 2.3912],
};

export const CITIES = Object.keys(CITY_CENTERS);

export function cityCenter(city?: string | null): GeoPoint {
  const key = Object.keys(CITY_CENTERS).find((c) => c.toLowerCase() === (city ?? "").trim().toLowerCase());
  const c = CITY_CENTERS[key ?? "Ouagadougou"];
  return { latitude: c[0], longitude: c[1], accuracy: null };
}

export const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

export const mapsUrl = (p: { latitude: number; longitude: number }) =>
  `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`;

export const coords = (p: { latitude: number; longitude: number }) => `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`;
