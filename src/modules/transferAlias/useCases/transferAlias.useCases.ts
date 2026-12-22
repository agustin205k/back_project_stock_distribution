import { NotFoundError } from '../../../shared/errors/app.error';
import { transferAliasService, type TransferIncome } from '../services/transferAlias.service';

export const transferAliasUseCases = {
  list: () => transferAliasService.listActive(),

  create: (alias: string, holder: string | undefined, createdBy: string) =>
    transferAliasService.save(alias, holder, createdBy),

  async deactivate(id: string) {
    const alias = await transferAliasService.deactivate(id);
    if (!alias) {
      throw new NotFoundError('Alias no encontrado');
    }
    return alias;
  },

  /** Lo que entró a cada alias por día: ventas más deudas cobradas. */
  async income(from: string, to: string): Promise<TransferIncome[]> {
    const lists = await Promise.all([
      transferAliasService.salesIncome(from, to),
      transferAliasService.paymentsIncome(from, to),
    ]);
    const rows = new Map<string, TransferIncome>();
    for (const item of lists.flat()) {
      const key = `${item.date}|${item.alias ?? ''}`;
      const row = rows.get(key);
      if (row) {
        row.total += item.total;
        row.count += item.count;
      } else {
        rows.set(key, { ...item });
      }
    }
    return [...rows.values()].sort((a, b) => b.date.localeCompare(a.date));
  },
};
