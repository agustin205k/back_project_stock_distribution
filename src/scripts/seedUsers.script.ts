import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDb } from '../config/connectDb.config';
import { UserModel } from '../modules/user/models/user.model';
import { UserRole } from '../shared/enums/role.enum';

// Crea (o actualiza) la única cuenta de la app.
async function seed() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Faltan ADMIN_EMAIL y ADMIN_PASSWORD en el archivo .env');
  }

  await connectDb();

  await UserModel.findOneAndUpdate(
    { email },
    {
      name: 'Azahares del Tafí',
      email,
      password: await bcrypt.hash(password, 10),
      role: UserRole.ADMIN,
      active: true,
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
  console.log(`Cuenta lista: ${email}`);

  await mongoose.disconnect();
  console.log('Seed completado');
}

seed().catch(async (error) => {
  console.error('Error en el seed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
