import { LatLng } from './geo';

/** Batas wilayah Semeru; samakan dengan PUBLIC_AREA_BBOX di frontend. */
export const AREA = { west: 112.75, south: -8.4, east: 113.25, north: -7.95 };
export const inArea = ({ lat, lng }: LatLng) =>
  lat >= AREA.south && lat <= AREA.north && lng >= AREA.west && lng <= AREA.east;
export const SUMMIT: LatLng = { lat: -8.108, lng: 112.922 };

export const now = () => new Date().toISOString();

/** Buang isian kosong: frontend mengharapkan properti tidak ada, bukan null. */
export const compact = <T extends object>(row: T): T =>
  Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null && v !== undefined)) as T;
