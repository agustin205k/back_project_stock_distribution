import { UserModel, type UserDocument } from "../models/user.model";

const usersServices = {
  // La cuenta de la app es una sola: la que tiene rol admin. Las cuentas de
  // empleado que hayan quedado en la base conservan su historial, pero ya
  // no pueden iniciar sesión.
  findAccountByEmail: async (email: string): Promise<UserDocument | null> => {
    return await UserModel.findOne({
      email: email.trim().toLowerCase(),
      role: "admin",
    }).select("+password");
  },

  /**
   * Suma un intento de código de administrador. Devuelve null si la cuenta
   * no puede intentar: agotó los intentos o ya no está activa. El intento
   * se cuenta antes de comparar el código y en una sola operación, para que
   * no se pueda pasar el límite mandando muchos a la vez.
   */
  addAdminCodeAttempt: async (
    id: string,
    maxAttempts: number,
    windowMs: number,
  ): Promise<UserDocument | null> => {
    const now = new Date();

    await UserModel.updateOne(
      {
        _id: id,
        $or: [
          { adminCodeWindowEndsAt: null },
          { adminCodeWindowEndsAt: { $lte: now } },
        ],
      },
      {
        adminCodeAttempts: 0,
        adminCodeWindowEndsAt: new Date(now.getTime() + windowMs),
      },
    );

    return await UserModel.findOneAndUpdate(
      {
        _id: id,
        role: "admin",
        active: true,
        adminCodeAttempts: { $lt: maxAttempts },
      },
      { $inc: { adminCodeAttempts: 1 } },
      { returnDocument: "after" },
    ).select("+adminCodeHash");
  },

  /** La cuenta de la app, a cuyo nombre trabaja el reparto. */
  findAccount: async (): Promise<UserDocument | null> => {
    return await UserModel.findOne({ role: "admin", active: true });
  },

  findAccountById: async (id: string): Promise<UserDocument | null> => {
    return await UserModel.findOne({
      _id: id,
      role: "admin",
      active: true,
    }).select("+password");
  },

  /**
   * Cambia el email y la contraseña de la cuenta que ya existe (el resto
   * queda igual). Vale una sola vez: devuelve false si ya se eligieron.
   */
  createCredentials: async (
    email: string,
    password: string,
  ): Promise<boolean> => {
    const accounts = await UserModel.find({ role: "admin", active: true });

    if (accounts.length !== 1) {
      throw new Error("NOT-ONE-ACCOUNT");
    }

    const { modifiedCount } = await UserModel.updateOne(
      { _id: accounts[0]!._id, credentialsSetAt: null },
      { $set: { email, password, credentialsSetAt: new Date() } },
      { runValidators: true },
    );

    return modifiedCount === 1;
  },

  updateAccount: async (
    id: string,
    changes: { email?: string; password?: string },
  ): Promise<UserDocument | null> => {
    return await UserModel.findOneAndUpdate(
      { _id: id, role: "admin", active: true },
      { $set: { ...changes, credentialsSetAt: new Date() } },
      { returnDocument: "after", runValidators: true },
    );
  },

  /** Guarda el código nuevo y borra los intentos fallidos del anterior. */
  saveAdminCode: async (id: string, adminCodeHash: string): Promise<void> => {
    await UserModel.updateOne(
      { _id: id },
      { adminCodeHash, adminCodeAttempts: 0, adminCodeWindowEndsAt: null },
    );
  },

  clearAdminCodeAttempts: async (id: string): Promise<void> => {
    await UserModel.updateOne(
      { _id: id },
      { adminCodeAttempts: 0, adminCodeWindowEndsAt: null },
    );
  },
};

export { usersServices };
