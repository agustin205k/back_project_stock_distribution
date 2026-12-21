import { PasswordReset } from '../models/auth.model';

export const passwordResetService = {
  /** Deja un solo enlace vivo por usuario: el nuevo reemplaza a los anteriores. */
  async replaceForUser(user: string, tokenHash: string, expiresAt: Date) {
    await PasswordReset.deleteMany({ user });
    return PasswordReset.create({ user, tokenHash, expiresAt });
  },

  /** Usa el enlace una sola vez: lo borra al encontrarlo. Devuelve null si no existe o venció. */
  consume: (tokenHash: string, now: Date) =>
    PasswordReset.findOneAndDelete({ tokenHash, expiresAt: { $gt: now } }),
};
