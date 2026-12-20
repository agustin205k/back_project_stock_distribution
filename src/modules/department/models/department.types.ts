/** Anillo de un polígono GeoJSON: lista de puntos [lng, lat] cerrada (el último repite el primero). */
type Ring = number[][];

export type DepartmentGeometry =
  | { type: 'Polygon'; coordinates: Ring[] }
  | { type: 'MultiPolygon'; coordinates: Ring[][] };
