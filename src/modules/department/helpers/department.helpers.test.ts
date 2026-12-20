import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEPARTMENT_CODES,
  MUNICIPALITY_CODES,
  findDepartmentCode,
  findMunicipalityByCode,
  findMunicipalityCode,
  geometryContains,
} from './department.helpers';

const CAPITAL = '90084';
const CRUZ_ALTA = '90014';
const TAFI_VIEJO = '90105';
const YERBA_BUENA = '90119';

describe('findDepartmentCode: departamento de Tucumán según las coordenadas', () => {
  it('hay 17 departamentos', () => {
    assert.equal(DEPARTMENT_CODES.length, 17);
  });

  it('ubica puntos conocidos en su departamento', () => {
    assert.equal(findDepartmentCode(-26.8303, -65.2038), CAPITAL); // Plaza Independencia
    assert.equal(findDepartmentCode(-26.7319, -65.2593), TAFI_VIEJO); // Tafí Viejo
    assert.equal(findDepartmentCode(-26.77, -65.205), TAFI_VIEJO); // Las Talitas
    assert.equal(findDepartmentCode(-26.884, -65.096), CRUZ_ALTA); // Colombres
    assert.equal(findDepartmentCode(-26.85, -65.16), CRUZ_ALTA); // Lastenia
    assert.equal(findDepartmentCode(-26.816, -65.316), YERBA_BUENA);
  });

  it('devuelve null fuera de Tucumán o sin coordenadas', () => {
    assert.equal(findDepartmentCode(-34.6037, -58.3816), null); // Buenos Aires
    assert.equal(findDepartmentCode(undefined, -65.2), null);
    assert.equal(findDepartmentCode(null, null), null);
  });
});

describe('geometryContains', () => {
  const square = { type: 'Polygon' as const, coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]] };
  const withHole = {
    type: 'Polygon' as const,
    coordinates: [square.coordinates[0], [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]]],
  };

  it('distingue dentro y fuera de un polígono', () => {
    assert.equal(geometryContains(square, 5, 5), true);
    assert.equal(geometryContains(square, 15, 5), false);
  });

  it('un punto dentro de un hueco queda fuera', () => {
    assert.equal(geometryContains(withHole, 5, 5), false);
    assert.equal(geometryContains(withHole, 2, 2), true);
  });
});

describe('findMunicipalityCode: municipio o comuna según las coordenadas', () => {
  it('hay 112 municipios y comunas, cada uno con su departamento', () => {
    assert.equal(MUNICIPALITY_CODES.length, 112);
    for (const code of MUNICIPALITY_CODES) {
      assert.ok(DEPARTMENT_CODES.includes(findMunicipalityByCode(code)!.department));
    }
  });

  it('ubica puntos conocidos', () => {
    const name = (lat: number, lng: number) =>
      findMunicipalityByCode(findMunicipalityCode(lat, lng))?.name;
    assert.equal(name(-26.8303, -65.2038), 'San Miguel de Tucumán');
    assert.equal(name(-26.7319, -65.2593), 'Tafí Viejo');
    assert.equal(name(-26.77, -65.205), 'Las Talitas');
    assert.equal(name(-26.884, -65.096), 'Colombres');
    assert.equal(name(-26.85, -65.16), 'Banda del Río Salí'); // Lastenia
  });

  it('devuelve null fuera de Tucumán', () => {
    assert.equal(findMunicipalityCode(-34.6037, -58.3816), null);
  });
});
