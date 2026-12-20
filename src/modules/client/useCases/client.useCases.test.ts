import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clientService } from '../services/client.service';
import { zoneService } from '../services/zone.service';
import { clientUseCases } from './client.useCases';

const ID = '64b000000000000000000001';
const ZONE = '64b000000000000000000009';
const TAFI_VIEJO_DEPARTMENT = '90105';
const TAFI_VIEJO_MUNICIPALITY = '900119';
const COLOMBRES = '908077';
const CRUZ_ALTA = '90014';

type MockContext = { mock: { method: typeof import('node:test').mock.method } };

function mockZone(t: MockContext) {
  return t.mock.method(zoneService, 'saveForMunicipality', async () => ({ _id: ZONE }) as never);
}

describe('clientUseCases: municipio, departamento y zona de reparto', () => {
  it('con coordenadas y sin municipio usa el municipio del punto', async (t) => {
    const zone = mockZone(t);
    const create = t.mock.method(clientService, 'create', async (data: unknown) => data as never);

    await clientUseCases.create({ name: 'Ana', lat: -26.7319, lng: -65.2593 });

    assert.deepEqual(create.mock.calls[0].arguments[0], {
      name: 'Ana',
      lat: -26.7319,
      lng: -65.2593,
      municipality: TAFI_VIEJO_MUNICIPALITY,
      department: TAFI_VIEJO_DEPARTMENT,
      zone: ZONE,
    });
    assert.equal(zone.mock.calls[0].arguments[0].code, TAFI_VIEJO_MUNICIPALITY);
  });

  it('el municipio elegido manda sobre el del punto', async (t) => {
    mockZone(t);
    const create = t.mock.method(clientService, 'create', async (data: unknown) => data as never);

    await clientUseCases.create({ name: 'Ana', lat: -26.7319, lng: -65.2593, municipality: COLOMBRES });

    const saved = create.mock.calls[0].arguments[0] as Record<string, unknown>;
    assert.equal(saved.municipality, COLOMBRES);
    assert.equal(saved.department, CRUZ_ALTA);
  });

  it('sin coordenadas ni municipio no toca la ubicación', async (t) => {
    const zone = mockZone(t);
    const create = t.mock.method(clientService, 'create', async (data: unknown) => data as never);

    await clientUseCases.create({ name: 'Ana' });

    assert.deepEqual(create.mock.calls[0].arguments[0], { name: 'Ana' });
    assert.equal(zone.mock.callCount(), 0);
  });

  it('al quitar ubicación y municipio borra todo', async (t) => {
    mockZone(t);
    const update = t.mock.method(clientService, 'update', async (_id: string, data: unknown) => data as never);

    await clientUseCases.update(ID, { lat: null, lng: null, municipality: null });

    assert.deepEqual(update.mock.calls[0].arguments[1], {
      lat: null,
      lng: null,
      municipality: null,
      department: null,
      zone: null,
    });
  });

  it('fuera de Tucumán guarda la ubicación sin municipio ni departamento', async (t) => {
    mockZone(t);
    const update = t.mock.method(clientService, 'update', async (_id: string, data: unknown) => data as never);

    await clientUseCases.update(ID, { lat: -34.6037, lng: -58.3816 });

    assert.deepEqual(update.mock.calls[0].arguments[1], {
      lat: -34.6037,
      lng: -58.3816,
      municipality: null,
      department: null,
      zone: null,
    });
  });
});
