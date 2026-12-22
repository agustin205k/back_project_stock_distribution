import { UserRole } from '../../../shared/enums/role.enum';
import { UnauthorizedError } from '../../../shared/errors/app.error';
import type { HydratedDocument } from 'mongoose';
import type { IUser } from '../../user/models/user.model';
import { userService } from '../../user/services/user.service';
import { signToken } from '../helpers/auth.helpers';

export const authService = {
  /** Token y datos del usuario con el rol de esta sesión. */
  openSession(user: HydratedDocument<IUser>, role: UserRole) {
    const token = signToken({ sub: user.id, email: user.email, role });
    return { token, user: { ...user.toJSON(), role } };
  },

  async login(email: string, password: string) {
    const user = await userService.findByEmailWithPassword(email);

    if (!user || !user.active) {
      throw new UnauthorizedError('Email o contraseña incorrectos');
    }

    const matches = await user.comparePassword(password);
    if (!matches) {
      throw new UnauthorizedError('Email o contraseña incorrectos');
    }

    // Se entra siempre como reparto, sea cual sea el rol guardado: administración pide el código.
    return this.openSession(user, UserRole.REPARTIDOR);
  },
};
