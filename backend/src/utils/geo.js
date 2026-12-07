const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Compute great-circle distance in kilometers using the Haversine formula.
 */
export function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

/**
 * Free ₹0 Google Maps URLs (no paid Places/Directions API keys required).
 */
export function buildGoogleMapsLinks(destLat, destLng, originLat, originLng) {
  const destination = `${destLat},${destLng}`;
  const originParam =
    originLat !== undefined && originLng !== undefined
      ? `&origin=${originLat},${originLng}`
      : "";
  return {
    directionsUrl: `https://www.google.com/maps/dir/?api=1${originParam}&destination=${destination}&travelmode=driving`,
    embedUrl: `https://maps.google.com/maps?q=${destination}&z=15&output=embed`,
  };
}
