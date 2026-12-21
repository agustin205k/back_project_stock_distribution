import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import {
  type User,
  type UserDocument,
} from "../models/user.model";

import { usersServices } from "../services/user.service";

const userUseCases = {
  registerEmployee: async (
    data: Pick<User, "name" | "email" | "password">,
  ): Promise<UserDocument> => {
    const existingUser = await usersServices.findByEmail(data.email);

    if (existingUser) {
      throw new Error("EMAIL-ALREADY-EXISTS");
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    return await usersServices.create({
      ...data,
      email: data.email.toLowerCase(),
      password: passwordHash,
      role: "employee",
      active: true,
    });
  },

  registerAdmin: async (
    data: Pick<User, "name" | "email" | "password">,
  ): Promise<UserDocument> => {
    const existingUser = await usersServices.findByEmail(data.email);

    if (existingUser) {
      throw new Error("EMAIL-ALREADY-EXISTS");
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    return await usersServices.create({
      ...data,
      email: data.email.toLowerCase(),
      password: passwordHash,
      role: "admin",
      active: true,
    });
  },

  listAdmins: async (): Promise<UserDocument[]> => {
    return await usersServices.findAdmins();
  },
  listEmployees: async (): Promise<UserDocument[]> => {
    return await usersServices.findEmpleados();
  },

  updateEmployee: async (
    id: string,
    data: Partial<Pick<User, "name" | "email">>,
  ): Promise<UserDocument | null> => {
    const existingEmployee = await usersServices.findById(id);

    if (!existingEmployee || existingEmployee.role !== "employee") {
      throw new Error("EMPLOYEE-NOT-FOUND");
    }

    // Solamente permitimos modificar nombre y email.
    const updateData: Partial<Pick<User, "name" | "email">> = {};

    if (typeof data.name === "string") {
      updateData.name = data.name;
    }

    if (typeof data.email === "string") {
      updateData.email = data.email.toLowerCase();
    }

    if (Object.keys(updateData).length === 0) {
      throw new Error("NO-UPDATE-DATA");
    }

    // Comprobamos que el correo no pertenezca a otro usuario.
    if (updateData.email) {
      const existingEmail = await usersServices.findByEmail(
        updateData.email,
      );

      if (existingEmail && existingEmail._id.toString() !== id) {
        throw new Error("EMAIL-ALREADY-EXISTS");
      }
    }

    return await usersServices.updateEmployee(id, updateData);
  },
  changeAdminStatus: async (
    id: string,
    active: boolean,
  ): Promise<UserDocument> => {
    const existingUser = await usersServices.findById(id);

    if (!existingUser || existingUser.role !== "admin") {
      throw new Error("ADMIN-NOT-FOUND");
    }

    const updatedUser = await usersServices.changeAdminStatus(
      id,
      active,
    );

    if (!updatedUser) {
      throw new Error("ADMIN-NOT-FOUND");
    }

    return updatedUser;
  },
  changeEmployeeStatus: async (
    id: string,
    active: boolean,
  ): Promise<UserDocument> => {
    const existingEmployee = await usersServices.findById(id);

    if (!existingEmployee || existingEmployee.role !== "employee") {
      throw new Error("EMPLOYEE-NOT-FOUND");
    }

    const updatedEmployee = await usersServices.changeEmployeeStatus(
      id,
      active,
    );

    if (!updatedEmployee) {
      throw new Error("EMPLOYEE-NOT-FOUND");
    }

    return updatedEmployee;
  },

  updateAdmin: async (
    id: string,
    data: Partial<Pick<User, "name" | "email">>,
  ): Promise<UserDocument | null> => {
    const existingUser = await usersServices.findById(id);

    if (!existingUser || existingUser.role !== "admin") {
      throw new Error("ADMIN-NOT-FOUND");
    }

    const updateData: Partial<Pick<User, "name" | "email">> = {};

    if (typeof data.name === "string") {
      updateData.name = data.name;
    }

    if (typeof data.email === "string") {
      updateData.email = data.email.toLowerCase();
    }

    if (Object.keys(updateData).length === 0) {
      throw new Error("NO-UPDATE-DATA");
    }

    if (updateData.email) {
      const existingEmail = await usersServices.findByEmail(
        updateData.email,
      );

      if (existingEmail && existingEmail._id.toString() !== id) {
        throw new Error("EMAIL-ALREADY-EXISTS");
      }
    }

    return await usersServices.updateAdmin(id, updateData);
  },

  login: async (
    email: string,
    password: string,
  ): Promise<{ token: string; user: object }> => {
    const user = await usersServices.findByEmail(email);

    if (!user || user.active === false) {
      throw new Error("INVALID-CREDENTIALS");
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      throw new Error("INVALID-CREDENTIALS");
    }

    const jwtKey = process.env.JWT_KEY;

    if (!jwtKey) {
      throw new Error("Falta configurar JWT_KEY en el archivo .env");
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        role: user.role,
      },
      jwtKey,
      {
        expiresIn: "8h",
      },
    );

    return {
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  },
};

export { userUseCases };
