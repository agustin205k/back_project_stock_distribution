import { NotFoundError } from '../../../shared/errors/app.error';
import { saleService } from '../../sale/services/sale.service';
import { buildStatement, mergeBalances } from '../helpers/clientAccount.helpers';
import { clientService } from '../services/client.service';
import { clientMovementService, type ClientMovementData } from '../services/clientMovement.service';

async function getClient(id: string) {
  const client = await clientService.findById(id);
  if (!client) {
    throw new NotFoundError('Cliente no encontrado');
  }
  return client;
}

/** Las ventas y los movimientos sueltos, con el saldo que dejan. */
async function getStatement(id: string) {
  const [sales, movements] = await Promise.all([
    saleService.listByClient(id),
    clientMovementService.listByClient(id),
  ]);
  return buildStatement(sales, movements);
}

export const clientAccountUseCases = {
  /** Saldo de cada cliente que tuvo movimientos, primero los que más deben. */
  async listAccounts() {
    const [clients, sales, movements] = await Promise.all([
      clientService.list(),
      saleService.balancesByClient(),
      clientMovementService.balancesByClient(),
    ]);
    const balances = mergeBalances(sales, movements);
    return clients
      .filter((client) => balances.has(String(client._id)))
      .map((client) => ({
        clientId: String(client._id),
        name: client.name,
        balance: balances.get(String(client._id)) ?? 0,
      }))
      .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
  },

  /** Cuenta de un cliente con todos sus movimientos. */
  async getAccount(id: string) {
    const client = await getClient(id);
    return { clientId: String(client._id), name: client.name, ...(await getStatement(id)) };
  },

  async getBalance(id: string) {
    return (await getStatement(id)).balance;
  },

  /** Anota un pago o un cargo suelto en la cuenta del cliente. */
  async registerMovement(data: ClientMovementData) {
    await getClient(data.client);
    return clientMovementService.create(data);
  },
};
