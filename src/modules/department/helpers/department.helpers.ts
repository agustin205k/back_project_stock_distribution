import { TUCUMAN_DEPARTMENTS } from '../data/tucumanDepartments.data';
import { TUCUMAN_MUNICIPALITIES, type MunicipalityRecord } from '../data/tucumanMunicipalities.data';
import type { DepartmentGeometry } from '../models/department.types';

/** Códigos válidos de departamento, para validar lo que llega en las rutas. */
export const DEPARTMENT_CODES = TUCUMAN_DEPARTMENTS.map((department) => department.code);

/** Lista liviana (sin polígonos) para mostrar nombres. */
export const departmentSummaries = () =>
  TUCUMAN_DEPARTMENTS.map(({ code, name }) => ({ code, name }));

/** Ray casting: cuenta cuántos bordes del anillo cruza una línea horizontal desde el punto. */
function insideRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** El primer anillo es el borde exterior; los siguientes son huecos. */
function insidePolygon(lng: number, lat: number, rings: number[][][]): boolean {
  const [outer, ...holes] = rings;
  return insideRing(lng, lat, outer) && !holes.some((hole) => insideRing(lng, lat, hole));
}

export function geometryContains(geometry: DepartmentGeometry, lat: number, lng: number): boolean {
  return geometry.type === 'Polygon'
    ? insidePolygon(lng, lat, geometry.coordinates)
    : geometry.coordinates.some((polygon) => insidePolygon(lng, lat, polygon));
}

/** Código del departamento de Tucumán donde cae el punto, o null si queda fuera de la provincia. */
export function findDepartmentCode(lat?: number | null, lng?: number | null): string | null {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  const department = TUCUMAN_DEPARTMENTS.find((item) => geometryContains(item.geometry, lat, lng));
  return department?.code ?? null;
}

/** Códigos válidos de municipio o comuna. */
export const MUNICIPALITY_CODES = TUCUMAN_MUNICIPALITIES.map((municipality) => municipality.code);

export function findMunicipalityByCode(code?: string | null): MunicipalityRecord | null {
  return TUCUMAN_MUNICIPALITIES.find((municipality) => municipality.code === code) ?? null;
}

/**
 * Municipio o comuna de Tucumán donde cae el punto. Null fuera de la provincia o en zonas
 * sin gobierno local (algunas áreas de montaña).
 */
export function findMunicipalityCode(lat?: number | null, lng?: number | null): string | null {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  const municipality = TUCUMAN_MUNICIPALITIES.find((item) => geometryContains(item.geometry, lat, lng));
  return municipality?.code ?? null;
}
