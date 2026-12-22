import type { UserRole } from '../../../shared/enums/role.enum';
import { User } from '../models/user.model';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  role?: UserRole;
  active?: boolean;
}

export const userService = {
  create: (data: CreateUserData) => User.create(data),
  findByEmail: (email: string) => User.findOne({ email: email.toLowerCase() }),
  findByEmailWithPassword: (email: string) =>
    User.findOne({ email: email.toLowerCase() }).select('+passwordHash'),
  findById: (id: string) => User.findById(id),
  /** Otro usuario activo, sin contar `exceptId`. */
  findActive: (exceptId?: string) =>
    User.findOne({ active: true, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }),
  list: () => User.find().sort({ createdAt: -1 }),
  update: (id: string, data: UpdateUserData) =>
    User.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }),
  updatePasswordHash: (id: string, passwordHash: string) =>
    User.findByIdAndUpdate(id, { passwordHash }, { returnDocument: 'after' }),
  deactivate: (id: string) =>
    User.findByIdAndUpdate(id, { active: false }, { returnDocument: 'after' }),
};
