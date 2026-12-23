
import { model, Schema, type HydratedDocument } from "mongoose";

type Role = "admin" | "employee";

interface User {
  name: string;
  email: string;
  username?: string;
  password: string;
  role: Role;
  active: boolean;
  adminCodeHash?: string;
  credentialsSetAt?: Date | null;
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
    username: { type: String, trim: true, lowercase: true },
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
