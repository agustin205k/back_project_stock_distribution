import type { Request, Response } from "express";
import { userUseCases } from "../useCases/user.useCases";

const userController = {
  register: async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await userUseCases.registerEmployee(req.body);

      res.status(201).json({
        message: "Empleado registrado correctamente",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === "EMAIL-ALREADY-EXISTS") {
        res.status(409).json({
          message: "Ya existe un usuario con ese email",
        });
        return;
      }

      res.status(500).json({
        message: "Error al registrar el empleado",
      });
    }
  },

  registerAdmin: async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await userUseCases.registerAdmin(req.body);

      res.status(201).json({
        message: "Administrador registrado correctamente",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === "EMAIL-ALREADY-EXISTS") {
        res.status(409).json({
          message: "Ya existe un usuario con ese email",
        });
        return;
      }

      res.status(500).json({
        message: "Error al registrar el administrador",
      });
    }
  },

  listAdmins: async (_req: Request, res: Response): Promise<void> => {
    try {
      const admins = await userUseCases.listAdmins();

      res.status(200).json({
        message: "Administradores obtenidos correctamente",
        administrators: admins.map((admin) => ({
          id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
          role: admin.role,
          active: admin.active,
        })),
      });
    } catch {
      res.status(500).json({
        message: "Error al obtener los administradores",
      });
    }
  },

  listEmployees: async (_req: Request, res: Response): Promise<void> => {
    try {
      const employees = await userUseCases.listEmployees();

      res.status(200).json({
        message: "Empleados obtenidos correctamente",
        employees: employees.map((employee) => ({
          id: employee._id.toString(),
          name: employee.name,
          email: employee.email,
          role: employee.role,
          active: employee.active,
        })),
      });
    } catch {
      res.status(500).json({
        message: "Error al obtener los empleados",
      });
    }
  },

  updateAdmin: async (req: Request, res: Response): Promise<void> => {
    try {
      const idParam = req.params.id;

      const id = Array.isArray(idParam) ? idParam[0] : idParam;

      if (!id) {
        res.status(400).json({
          message: "El ID del administrador es obligatorio",
        });
        return;
      }

      const user = await userUseCases.updateAdmin(id, req.body);

      res.status(200).json({
        message: "Administrador actualizado correctamente",
        user: {
          id: user?._id.toString(),
          name: user?.name,
          email: user?.email,
          role: user?.role,
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "ADMIN-NOT-FOUND") {
          res.status(404).json({
            message: "Administrador no encontrado",
          });
          return;
        }

        if (error.message === "EMAIL-ALREADY-EXISTS") {
          res.status(409).json({
            message: "Ya existe un usuario con ese email",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al actualizar el administrador",
      });
    }
  },

  updateEmployee: async (req: Request, res: Response): Promise<void> => {
    try {
      const idParam = req.params.id;

      const id = Array.isArray(idParam) ? idParam[0] : idParam;

      if (!id) {
        res.status(400).json({
          message: "El ID del empleado es obligatorio",
        });
        return;
      }

      const employee = await userUseCases.updateEmployee(id, req.body);

      res.status(200).json({
        message: "Empleado actualizado correctamente",
        employee: {
          id: employee?._id.toString(),
          name: employee?.name,
          email: employee?.email,
          role: employee?.role,
          active: employee?.active,
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "EMPLOYEE-NOT-FOUND") {
          res.status(404).json({
            message: "Empleado no encontrado",
          });
          return;
        }

        if (error.message === "EMAIL-ALREADY-EXISTS") {
          res.status(409).json({
            message: "Ya existe un usuario con ese email",
          });
          return;
        }

        if (error.message === "NO-UPDATE-DATA") {
          res.status(400).json({
            message: "Debés enviar al menos nombre o email para modificar",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al actualizar el empleado",
      });
    }
  },

  changeAdminStatus: async (req: Request, res: Response): Promise<void> => {
    try {
      const idParam = req.params.id;

      const id = Array.isArray(idParam) ? idParam[0] : idParam;

      if (!id) {
        res.status(400).json({
          message: "El ID del administrador es obligatorio",
        });
        return;
      }

      const { active } = req.body;

      if (typeof active !== "boolean") {
        res.status(400).json({
          message: "El campo activo debe ser true o false",
        });
        return;
      }

      const user = await userUseCases.changeAdminStatus(id, active);

      res.status(200).json({
        message: active
          ? "Administrador activado correctamente"
          : "Administrador desactivado correctamente",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          active: user.active,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === "ADMIN-NOT-FOUND") {
        res.status(404).json({
          message: "Administrador no encontrado",
        });
        return;
      }

      res.status(500).json({
        message: "Error al cambiar el estado del administrador",
      });
    }
  },
  changeEmployeeStatus: async (req: Request, res: Response): Promise<void> => {
    try {
      const idParam = req.params.id;

      const id = Array.isArray(idParam) ? idParam[0] : idParam;

      if (!id) {
        res.status(400).json({
          message: "El ID del empleado es obligatorio",
        });
        return;
      }

      const { active } = req.body;

      if (typeof active !== "boolean") {
        res.status(400).json({
          message: "El campo activo debe ser true o false",
        });
        return;
      }

      const employee = await userUseCases.changeEmployeeStatus(id, active);

      res.status(200).json({
        message: active
          ? "Empleado activado correctamente"
          : "Empleado desactivado correctamente",
        employee: {
          id: employee._id.toString(),
          name: employee.name,
          email: employee.email,
          role: employee.role,
          active: employee.active,
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "EMPLOYEE-NOT-FOUND") {
          res.status(404).json({
            message: "Empleado no encontrado",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al cambiar el estado del empleado",
      });
    }
  },

  login: async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;

      const result = await userUseCases.login(email, password);

      res.status(200).json({
        message: "Inicio de sesión correcto",
        ...result,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "INVALID-CREDENTIALS") {
        res.status(401).json({
          message: "Email o contraseña incorrectos",
        });
        return;
      }

      res.status(500).json({
        message: "Error al iniciar sesión",
      });
    }
  },
};

export { userController };
