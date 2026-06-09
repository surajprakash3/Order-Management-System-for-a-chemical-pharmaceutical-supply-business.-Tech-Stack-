import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";

export interface DevUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  password: string;
  plainPassword: string; // kept so we can hash lazily
}

// Passwords in plaintext — hashed lazily on first access to avoid blocking
// the module loader / SWC worker during compilation.
const USERS_PLAIN: Omit<DevUser, "password">[] = [
  {
    id: "dev-admin",
    name: "Admin",
    email: "admin@company.com",
    role: "ADMIN",
    plainPassword: "AdminPass123!",
  },
  {
    id: "dev-seller",
    name: "Seller",
    email: "seller@company.com",
    role: "USER",
    plainPassword: "SellerPass123!",
  },
  {
    id: "dev-suraj",
    name: "Suraj Prakash",
    email: "surajprak101@gmail.com",
    role: "ADMIN",
    plainPassword: "suraj@123",
  },
];

// Lazily-populated cache of hashed passwords
let _hashed: DevUser[] | null = null;

export function getDevUsers(): DevUser[] {
  if (!_hashed) {
    _hashed = USERS_PLAIN.map((u) => ({
      ...u,
      password: bcrypt.hashSync(u.plainPassword, 10),
    }));
  }
  return _hashed;
}

// Legacy export — resolves lazily
export const DEV_USERS: DevUser[] = new Proxy([] as DevUser[], {
  get(_, prop) {
    const users = getDevUsers();
    return (users as any)[prop];
  },
});

export default DEV_USERS;
