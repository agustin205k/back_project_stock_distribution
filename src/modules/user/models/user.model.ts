
import { model, Schema, type HydratedDocument } from "mongoose";

type Role = "admin" | "employee";

interface User {
  name: string;
  email: string;
  password: string;
  role: Role;
  active: boolean;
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
  },
  { timestamps: true },
);

type UserDocument = HydratedDocument<User>;

const UserModel = model<User>("User", userSchema);

export type { User, UserDocument, Role };
export { UserModel };
