import type { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';
import type { MunicipalityRecord } from '../../department/data/tucumanMunicipalities.data';
import { Zone } from '../models/zone.model';

export interface ZoneSettings {
  deliveryDays?: DeliveryDay[];
  color?: string;
  active?: boolean;
}

export const zoneService = {
  list: () => Zone.find().sort({ name: 1 }),
  findById: (id: string) => Zone.findById(id),

  /**
   * Devuelve la configuración del municipio, creándola si todavía no existe, y aplica
   * `settings`. Nombre, departamento y centro salen siempre de los datos oficiales.
   */
  saveForMunicipality: (municipality: MunicipalityRecord, settings: ZoneSettings = {}) =>
    Zone.findOneAndUpdate(
      { municipality: municipality.code },
      {
        $set: {
          ...settings,
          name: municipality.name,
          department: municipality.department,
          lat: municipality.center[0],
          lng: municipality.center[1],
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
    ),

  remove: (id: string) => Zone.findByIdAndDelete(id),
};
