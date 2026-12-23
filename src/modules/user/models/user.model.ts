
import { model, Schema, type HydratedDocument } from "mongoose";

type Role = "admin" | "employee";

interface User {
  name: string;
  email: string;
  password: string;
  role: Role;
  active: boolean;
  // Código de administrador elegido desde la app (hash).
  adminCodeHash?: string;
  // Cuándo se eligieron el email y la contraseña desde la app.
  credentialsSetAt?: Date | null;
  // Intentos de código de administrador y hasta cuándo se cuentan.
  adminCodeAttempts: number;
  adminCodeWindowEndsAt?: Date | null;
}

const userSchema = new Schema<User>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["admin", "employee"],
      required: true,
      default: "employee",
    },
    active: {
      type: Boolean,
      required: true,
      default: true,
    },
    adminCodeHash: { type: String, select: false },
    credentialsSetAt: { type: Date, default: null },
    adminCodeAttempts: { type: Number, default: 0 },
    adminCodeWindowEndsAt: { type: Date, default: null },
  },
  { timestamps: true },
);

type UserDocument = HydratedDocument<User>;

const UserModel = model<User>("User", userSchema);

export type { User, UserDocument, Role };
export { UserModel };
