import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDb } from '../config/connectDb.config';
import { User } from '../modules/user/models/user.model';
import { UserRole } from '../shared/enums/role.enum';

/** Deja una sola cuenta activa. Las demás se desactivan, no se borran: el historial las usa. */
async function seed() {
  const email = process.env.APP_EMAIL?.trim().toLowerCase();
  const password = process.env.APP_PASSWORD;
  if (!email || !password || password.length < 6) {
    throw new Error('Definí APP_EMAIL y APP_PASSWORD (mínimo 6 caracteres) en el .env');
  }

  await connectDb();

  const passwordHash = await bcrypt.hash(password, 10);
  await User.findOneAndUpdate(
    { email },
    // Rol de reparto: administración se abre con ADMIN_CODE.
    { name: 'Azahares', email, passwordHash, role: UserRole.REPARTIDOR, active: true },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
  console.log(`Usuario listo: ${email}`);

  const { modifiedCount } = await User.updateMany(
    { email: { $ne: email }, active: true },
    { active: false },
  );
  console.log(`Otras cuentas desactivadas: ${modifiedCount}`);

  await mongoose.disconnect();
  console.log('Seed completado');
}

seed().catch(async (error) => {
  console.error('Error en el seed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
