import { employeeEmail } from "../helpers/account.helpers";
import { UserModel, type UserDocument } from "../models/user.model";

const EMPLOYEE_WITH_ACCESS = {
  role: "employee",
  username: { $type: "string" },
} as const;

const usersServices = {
  findAccountByEmail: async (email: string): Promise<UserDocument | null> => {
    return await UserModel.findOne({
      email: email.trim().toLowerCase(),
      role: "admin",
    }).select("+password");
  },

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

  findEmployeeByUsername: async (
    username: string,
  ): Promise<UserDocument | null> => {
    return await UserModel.findOne({
      username: username.trim().toLowerCase(),
      role: "employee",
      active: true,
    }).select("+password");
  },

  isActiveEmployee: async (id: string): Promise<boolean> => {
    const employee = await UserModel.exists({
      _id: id,
      ...EMPLOYEE_WITH_ACCESS,
      active: true,
    });

    return employee !== null;
  },

  listEmployees: async (): Promise<UserDocument[]> => {
    return await UserModel.find(EMPLOYEE_WITH_ACCESS).sort({ name: 1 });
  },

  createEmployee: async (data: {
    name: string;
    username: string;
    password: string;
  }): Promise<UserDocument> => {
    return await UserModel.create({
      ...data,
      email: employeeEmail(data.username),
      role: "employee",
      active: true,
    });
  },

  updateEmployee: async (
    id: string,
    changes: { password?: string; active?: boolean },
  ): Promise<UserDocument | null> => {
    return await UserModel.findOneAndUpdate(
      { _id: id, ...EMPLOYEE_WITH_ACCESS },
      { $set: changes },
      { returnDocument: "after", runValidators: true },
    );
  },

  findAccountById: async (id: string): Promise<UserDocument | null> => {
    return await UserModel.findOne({
      _id: id,
      role: "admin",
      active: true,
    }).select("+password");
  },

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
