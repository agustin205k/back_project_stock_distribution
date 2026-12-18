import { NotFoundError } from '../../../shared/errors/app.error';
import { clientService } from '../services/client.service';
import { clientMovementService, type ClientMovementData } from '../services/clientMovement.service';

async function getClient(id: string) {
  const client = await clientService.findById(id);
  if (!client) {
    throw new NotFoundError('Cliente no encontrado');
  }
  return client;
}

export const clientAccountUseCases = {
  /** Anota un pago o un cargo suelto en la cuenta del cliente. */
  async registerMovement(data: ClientMovementData) {
    await getClient(data.client);
    return clientMovementService.create(data);
  },
};
