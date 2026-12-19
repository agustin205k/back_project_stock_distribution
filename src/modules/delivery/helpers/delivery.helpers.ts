export const haversineKm = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const computeDistanceKm = (positions: Array<{ lat: number; lng: number }>): number => {
  let total = 0;
  for (let i = 1; i < positions.length; i++) {
    total += haversineKm(positions[i - 1].lat, positions[i - 1].lng, positions[i].lat, positions[i].lng);
  }
  return Math.round(total * 1000) / 1000;
};
