import bcrypt from 'bcrypt';
import type { UserRole } from '../../../shared/enums/role.enum';
import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { userService, type UpdateUserData } from '../services/user.service';

const SALT_ROUNDS = 10;

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

/** La app usa una sola cuenta: no puede haber dos activas. */
async function assertSingleAccount(exceptId?: string) {
  if (await userService.findActive(exceptId)) {
    throw new ConflictError('Ya hay un usuario activo: la app usa una sola cuenta');
  }
}

export const userUseCases = {
  async create(input: CreateUserInput) {
    const existing = await userService.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('Ya existe un usuario con ese email');
    }

    await assertSingleAccount();

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    return userService.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
    });
  },

  list: () => userService.list(),

  async getById(id: string) {
    const user = await userService.findById(id);
    if (!user) {
      throw new NotFoundError('Usuario no encontrado');
    }
    return user;
  },

  async update(id: string, data: UpdateUserData & { password?: string }) {
    const user = await userService.findById(id);
    if (!user) {
      throw new NotFoundError('Usuario no encontrado');
    }

    if (data.email && data.email.toLowerCase() !== user.email) {
      const existing = await userService.findByEmail(data.email);
      if (existing) {
        throw new ConflictError('Ya existe un usuario con ese email');
      }
    }

    if (data.active === true && !user.active) {
      await assertSingleAccount(id);
    }

    const { password, ...rest } = data;
    const updated = await userService.update(id, rest);

    if (password) {
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      await userService.updatePasswordHash(id, passwordHash);
    }

    return updated;
  },

  async deactivate(id: string) {
    const user = await userService.deactivate(id);
    if (!user) {
      throw new NotFoundError('Usuario no encontrado');
    }
    return user;
  },
};
