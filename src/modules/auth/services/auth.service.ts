import { UnauthorizedError } from '../../../shared/errors/app.error';
import { userService } from '../../user/services/user.service';
import { signToken } from '../helpers/auth.helpers';

export const authService = {
  async login(email: string, password: string) {
    const user = await userService.findByEmailWithPassword(email);

    if (!user || !user.active) {
      throw new UnauthorizedError('Email o contraseña incorrectos');
    }

    const matches = await user.comparePassword(password);
    if (!matches) {
      throw new UnauthorizedError('Email o contraseña incorrectos');
    }

    const token = signToken({ sub: user.id, email: user.email, role: user.role });

    return { token, user: user.toJSON() };
  },
};
