import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { clientService } from '../services/client.service';
import { zoneService } from '../services/zone.service';
import { zoneUseCases } from './zone.useCases';

const ZONE = '64b000000000000000000001';

describe('zoneUseCases.remove', () => {
  it('no borra una zona que tiene clientes', async (t) => {
    t.mock.method(clientService, 'countByZone', async () => 3 as never);
    const remove = t.mock.method(zoneService, 'remove', async () => ({ _id: ZONE }) as never);

    await assert.rejects(zoneUseCases.remove(ZONE), ConflictError);
    assert.equal(remove.mock.callCount(), 0);
  });

  it('borra una zona sin clientes', async (t) => {
    t.mock.method(clientService, 'countByZone', async () => 0 as never);
    const remove = t.mock.method(zoneService, 'remove', async () => ({ _id: ZONE }) as never);

    await zoneUseCases.remove(ZONE);
    assert.equal(remove.mock.callCount(), 1);
  });
});

describe('zoneUseCases.saveForMunicipality', () => {
  it('guarda los días del municipio con sus datos oficiales', async (t) => {
    const save = t.mock.method(zoneService, 'saveForMunicipality', async () => ({}) as never);

    await zoneUseCases.saveForMunicipality('900119', { deliveryDays: [] });

    const [municipality, settings] = save.mock.calls[0].arguments;
    assert.equal(municipality.name, 'Tafí Viejo');
    assert.deepEqual(settings, { deliveryDays: [] });
  });

  it('rechaza un municipio que no existe', async () => {
    await assert.rejects(zoneUseCases.saveForMunicipality('000000', {}), NotFoundError);
  });
});
