import { NotFoundError } from '../../../shared/errors/app.error';
import { userService } from '../../user/services/user.service';
import { authService } from '../services/auth.service';

export const authUseCases = {
  login: (email: string, password: string) => authService.login(email, password),

  async profile(userId: string) {
    const user = await userService.findById(userId);
    if (!user) {
      throw new NotFoundError('Usuario no encontrado');
    }
    return user;
  },
};
