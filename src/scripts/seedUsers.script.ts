import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDb } from '../config/connectDb.config';
import { User } from '../modules/user/models/user.model';
import { UserRole } from '../shared/enums/role.enum';

interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const seedUsers: SeedUser[] = [
  {
    name: 'Administración',
    email: (process.env.ADMIN_EMAIL ?? 'admin@azahares.local').toLowerCase(),
    password: process.env.ADMIN_PASSWORD ?? 'admin123',
    role: UserRole.ADMIN,
  },
  {
    name: 'Chofer',
    email: (process.env.CHOFER_EMAIL ?? 'chofer@azahares.local').toLowerCase(),
    password: process.env.CHOFER_PASSWORD ?? 'chofer123',
    role: UserRole.REPARTIDOR,
  },
];

async function seed() {
  await connectDb();

  for (const user of seedUsers) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    await User.findOneAndUpdate(
      { email: user.email },
      {
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
        active: true,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    console.log(`Usuario listo: ${user.email} (${user.role})`);
  }

  await mongoose.disconnect();
  console.log('Seed completado');
}

seed().catch(async (error) => {
  console.error('Error en el seed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
