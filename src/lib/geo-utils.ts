export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface OfficeSettings {
  slug?: string;
  name?: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export function findMatchingOffice(
  latitude: number,
  longitude: number,
  offices: OfficeSettings[]
): OfficeSettings | null {
  for (const office of offices) {
    const distance = haversineMeters(
      latitude,
      longitude,
      office.latitude,
      office.longitude
    );
    if (distance <= office.radiusMeters) return office;
  }
  return null;
}

export function nearestOfficeDistance(
  latitude: number,
  longitude: number,
  offices: OfficeSettings[]
): { office: OfficeSettings; distance: number } | null {
  if (offices.length === 0) return null;
  let nearest = offices[0];
  let minDist = haversineMeters(
    latitude,
    longitude,
    nearest.latitude,
    nearest.longitude
  );
  for (let i = 1; i < offices.length; i++) {
    const d = haversineMeters(
      latitude,
      longitude,
      offices[i].latitude,
      offices[i].longitude
    );
    if (d < minDist) {
      minDist = d;
      nearest = offices[i];
    }
  }
  return { office: nearest, distance: minDist };
}

/** Detect potential mock GPS / fake location */
export interface MockGpsResult {
  isMock: boolean;
  reasons: string[];
  riskScore: number; // 0-100
}

export function detectMockGps(data: {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number | null;
  speed?: number | null;
  heading?: number | null;
  timestamp?: number;
  previousLocation?: { latitude: number; longitude: number; timestamp: number } | null;
}): MockGpsResult {
  const reasons: string[] = [];
  let riskScore = 0;

  // Check 1: Suspiciously perfect accuracy (common in mock GPS)
  if (accuracy < 3) {
    reasons.push("Akurasi GPS terlalu sempurna (< 3m), kemungkinan mock location");
    riskScore += 25;
  }

  // Check 2: Speed too high (teleportation)
  if (data.previousLocation && data.speed !== null && data.speed !== undefined) {
    const timeDiff = (data.timestamp ?? Date.now()) - data.previousLocation.timestamp;
    if (timeDiff > 0) {
      const distance = haversineMeters(
        data.latitude,
        data.longitude,
        data.previousLocation.latitude,
        data.previousLocation.longitude
      );
      const calculatedSpeed = distance / (timeDiff / 1000); // m/s
      if (calculatedSpeed > 50) { // > 180 km/h
        reasons.push(`Kecepatan tidak wajar: ${Math.round(calculatedSpeed * 3.6)} km/jam`);
        riskScore += 30;
      }
    }
  }

  // Check 3: Missing altitude (common in some mock GPS)
  if (data.altitude === null || data.altitude === undefined) {
    reasons.push("Data ketinggian (altitude) tidak tersedia");
    riskScore += 10;
  }

  // Check 4: Coordinates at exactly 0,0 or known fake locations
  if (data.latitude === 0 && data.longitude === 0) {
    reasons.push("Koordinat berada di (0,0) - lokasi default palsu");
    riskScore += 50;
  }

  // Check 5: Known mock GPS coordinates (common testing locations)
  const knownFakeLocations = [
    { lat: 37.4219999, lon: -122.0840575 }, // Google HQ (common mock)
    { lat: 37.7749, lon: -122.4194 }, // San Francisco
    { lat: -6.2088, lon: 106.8456 }, // Jakarta center
  ];
  for (const fake of knownFakeLocations) {
    const dist = haversineMeters(data.latitude, data.longitude, fake.lat, fake.lon);
    if (dist < 100) {
      reasons.push(`Lokasi dekat koordinat mock GPS umum (${Math.round(dist)}m)`);
      riskScore += 20;
    }
  }

  // Check 6: Stationary but speed reported (or vice versa)
  if (data.previousLocation) {
    const dist = haversineMeters(
      data.latitude,
      data.longitude,
      data.previousLocation.latitude,
      data.previousLocation.longitude
    );
    const timeDiff = (data.timestamp ?? Date.now()) - data.previousLocation.timestamp;
    if (dist < 5 && timeDiff > 60000 && (data.speed ?? 0) > 1) {
      reasons.push("Lokasi diam tapi melaporkan kecepatan > 0");
      riskScore += 15;
    }
  }

  return {
    isMock: riskScore >= 40,
    reasons,
    riskScore: Math.min(100, riskScore),
  };
}
