import {
  UserModel,
  type User,
  type UserDocument,
} from "../models/user.model";

const usersServices = {
  create: async (user: User): Promise<UserDocument> => {
    return await UserModel.create(user);
  },

  findByEmail: async (email: string): Promise<UserDocument | null> => {
    return await UserModel.findOne({
      email: email.toLowerCase(),
    }).select("+password");
  },

  findById: async (id: string): Promise<UserDocument | null> => {
    return await UserModel.findById(id);
  },

  findAdmins: async (): Promise<UserDocument[]> => {
    return await UserModel.find({
      role: "admin",
    });
  },
  findEmpleados: async (): Promise<UserDocument[]> => {
    return await UserModel.find({
      role: "employee",
    });
  },

  updateAdmin: async (
    id: string,
    data: Partial<Pick<User, "name" | "email">>,
  ): Promise<UserDocument | null> => {
    return await UserModel.findOneAndUpdate(
      {
        _id: id,
        role: "admin",
      },
      data,
      {
        new: true,
        runValidators: true,
      },
    );
  },
  updateEmployee: async (
    id: string,
    data: Partial<Pick<User, "name" | "email">>,
  ): Promise<UserDocument | null> => {
    return await UserModel.findOneAndUpdate(
      {
        _id: id,
        role: "employee",
      },
      data,
      {
        new: true,
        runValidators: true,
      },
    );
  },

  changeAdminStatus: async (
    id: string,
    active: boolean,
  ): Promise<UserDocument | null> => {
    return await UserModel.findOneAndUpdate(
      {
        _id: id,
        role: "admin",
      },
      {
        active,
      },
      {
        new: true,
        runValidators: true,
      },
    );
  },
  changeEmployeeStatus: async (
    id: string,
    active: boolean,
  ): Promise<UserDocument | null> => {
    return await UserModel.findOneAndUpdate(
      {
        _id: id,
        role: "employee",
      },
      {
        active,
      },
      {
        new: true,
        runValidators: true,
      },
    );
  },
};

export { usersServices };
