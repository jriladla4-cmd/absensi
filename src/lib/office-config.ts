export type OfficeLocation = {
  slug: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

/** Semua lokasi kantor — absensi valid jika dalam radius salah satu titik */
export const OFFICES: OfficeLocation[] = [
  {
    slug: "kamboja",
    name: "Neurogs Workshop (Kamboja)",
    address:
      "Jl. Kamboja No.76, RT.4/RW.7, Kota Bambu Utara, Kec. Palmerah, Jakarta, Daerah Khusus Ibukota Jakarta 11420",
    latitude: -6.1816664,
    longitude: 106.802901,
    radiusMeters: 100,
  },
  {
    slug: "neurogs-165",
    name: "Kantor Neurogs (165)",
    address: "Neurogs (PT Neurogs Inovasi Teknologi)",
    latitude: -6.2906958,
    longitude: 106.8095851,
    radiusMeters: 100,
  },
];

/** @deprecated gunakan OFFICES */
export const OFFICE_ADDRESS = OFFICES[0].address;

export const DEFAULT_OFFICE_RADIUS = 100;

/** Akurasi GPS maksimal — di dalam gedung sering 50–100m */
export const MAX_GPS_ACCURACY_METERS = 150;

export function getOfficesFromEnv(): OfficeLocation[] {
  const radius = Number(process.env.OFFICE_RADIUS_METERS ?? DEFAULT_OFFICE_RADIUS);
  return OFFICES.map((o) => ({ ...o, radiusMeters: radius }));
}

export function getMaxGpsAccuracyMeters(): number {
  return Number(process.env.OFFICE_MAX_GPS_ACCURACY ?? MAX_GPS_ACCURACY_METERS);
}
