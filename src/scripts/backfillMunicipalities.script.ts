/**
 * Pasa los clientes cargados antes de usar municipios al nuevo esquema: a cada cliente con
 * ubicación le asigna el municipio del punto, su departamento y la configuración de reparto
 * del municipio. Por defecto solo muestra lo que cambiaría:
 *
 *   pnpm municipalities:backfill            # vista previa, no escribe nada
 *   pnpm municipalities:backfill --apply    # guarda los cambios
 *
 * Los días de reparto de las zonas viejas no se copian: hay que cargarlos por municipio.
 * Con --apply también se borran las zonas viejas (sin municipio) que quedan sin clientes.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDb } from '../config/connectDb.config';
import { Client } from '../modules/client/models/client.model';
import { Zone } from '../modules/client/models/zone.model';
import { zoneService } from '../modules/client/services/zone.service';
import {
  findDepartmentCode,
  findMunicipalityByCode,
  findMunicipalityCode,
} from '../modules/department/helpers/department.helpers';

const apply = process.argv.includes('--apply');

async function backfill() {
  await connectDb();

  const clients = await Client.find({ municipality: null, lat: { $ne: null }, lng: { $ne: null } });
  let moved = 0;
  for (const client of clients) {
    const municipality = findMunicipalityByCode(findMunicipalityCode(client.lat, client.lng));
    console.log(`Cliente "${client.name}": ${municipality?.name ?? 'sin municipio'}`);
    moved++;
    if (!apply) continue;
    const zone = municipality ? await zoneService.saveForMunicipality(municipality) : null;
    await Client.updateOne(
      { _id: client._id },
      {
        municipality: municipality?.code ?? null,
        department: municipality?.department ?? findDepartmentCode(client.lat, client.lng),
        zone: zone?._id ?? null,
      },
    );
  }

  const without = await Client.countDocuments({ municipality: null, $or: [{ lat: null }, { lng: null }] });

  const oldZones = await Zone.find({ municipality: null });
  for (const zone of oldZones) {
    const count = await Client.countDocuments({ zone: zone._id });
    const days = zone.deliveryDays.join(', ') || 'sin días';
    if (count > 0) {
      console.log(`Zona vieja "${zone.name}" (${days}): ${count} cliente(s) sin ubicación, se mantiene`);
    } else {
      console.log(`Zona vieja "${zone.name}" (${days}): sin clientes, ${apply ? 'borrada' : 'se borraría'}`);
      if (apply) await Zone.deleteOne({ _id: zone._id });
    }
  }

  await mongoose.disconnect();
  console.log(`${moved} cliente(s) ${apply ? 'actualizados' : 'por actualizar'}.`);
  if (without > 0) {
    console.log(`${without} cliente(s) sin ubicación: elegí su municipio a mano editándolos.`);
  }
  if (!apply && moved + oldZones.length > 0) {
    console.log('Vista previa: corré el comando con --apply para guardar.');
  }
}

backfill().catch(async (error) => {
  console.error('Error al pasar clientes a municipios:', error);
  await mongoose.disconnect();
  process.exit(1);
});
