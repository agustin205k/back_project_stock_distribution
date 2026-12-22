import { mailer } from '../../../config/mailer.config';
import bcrypt from 'bcrypt';
import { UserRole } from '../../../shared/enums/role.enum';
import { AppError, BadRequestError, ForbiddenError, NotFoundError, UnauthorizedError } from '../../../shared/errors/app.error';
import { parseAllowedOrigins } from '../../../shared/utils/cors.util';
import { userService } from '../../user/services/user.service';
import { ADMIN_CODE_MIN_LENGTH, matchesAdminCode } from '../helpers/adminCode.helpers';
import {
  buildResetEmail,
  buildResetLink,
  createResetToken,
  hashResetToken,
} from '../helpers/passwordReset.helpers';
import { authService } from '../services/auth.service';
import { passwordResetService } from '../services/passwordReset.service';

export const RESET_MINUTES = 30;
// Igual que al crear usuarios.
const SALT_ROUNDS = 10;

/** URL del front: FRONTEND_URL o, si no está, el primer origen de CORS. */
const frontendUrl = () => process.env.FRONTEND_URL || parseAllowedOrigins(process.env.CORS_ORIGIN)[0];

export const authUseCases = {
  login: (email: string, password: string) => authService.login(email, password),

  /** Pasa la sesión a administración si el código es el de ADMIN_CODE. */
  async unlockAdmin(userId: string, candidate: string) {
    const code = process.env.ADMIN_CODE ?? '';
    if (code.length < ADMIN_CODE_MIN_LENGTH) {
      console.error(`Falta ADMIN_CODE o tiene menos de ${ADMIN_CODE_MIN_LENGTH} caracteres`);
      throw new AppError(503, 'El código de administración no está configurado', 'ADMIN_CODE_MISSING');
    }
    // 403 y no 401: el front cierra la sesión con los 401.
    if (!matchesAdminCode(candidate, code)) {
      throw new ForbiddenError('Código incorrecto');
    }

    const user = await userService.findById(userId);
    if (!user || !user.active) {
      throw new UnauthorizedError();
    }
    return authService.openSession(user, UserRole.ADMIN);
  },

  /**
   * Manda por mail un enlace para cambiar la contraseña. Si el email no existe o el usuario está
   * inactivo no hace nada: la respuesta es la misma, así nadie averigua qué emails están registrados.
   */
  async requestPasswordReset(email: string) {
    const user = await userService.findByEmail(email);
    if (!user || !user.active) return;

    const { token, tokenHash } = createResetToken();
    await passwordResetService.replaceForUser(
      String(user._id),
      tokenHash,
      new Date(Date.now() + RESET_MINUTES * 60_000),
    );
    const link = buildResetLink(frontendUrl(), token);

    if (!mailer.isConfigured()) {
      // Sin SMTP, en desarrollo el enlace sale por consola para poder probar.
      if (process.env.NODE_ENV === 'production') {
        console.error('Falta configurar SMTP: no se mandó el mail para cambiar la contraseña');
      } else {
        console.info(`[sin SMTP] Enlace para cambiar la contraseña de ${user.email}: ${link}`);
      }
      return;
    }
    try {
      await mailer.send({ to: user.email, ...buildResetEmail(user.name, link, RESET_MINUTES) });
    } catch (error) {
      console.error('No se pudo mandar el mail para cambiar la contraseña', error);
    }
  },

  /** Cambia la contraseña con el token del mail. El enlace sirve una sola vez. */
  async resetPassword(token: string, password: string) {
    const invalid = new BadRequestError('El enlace no es válido o venció. Pedí uno nuevo.');
    const reset = await passwordResetService.consume(hashResetToken(token), new Date());
    if (!reset) throw invalid;

    const user = await userService.findById(String(reset.user));
    if (!user || !user.active) throw invalid;

    await userService.updatePasswordHash(String(reset.user), await bcrypt.hash(password, SALT_ROUNDS));
  },

  /** Datos del usuario, con el rol de la sesión y no el guardado. */
  async profile(userId: string, role: UserRole) {
    const user = await userService.findById(userId);
    if (!user) {
      throw new NotFoundError('Usuario no encontrado');
    }
    return { ...user.toJSON(), role };
  },
};
