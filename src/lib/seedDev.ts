import { db } from "./db";
import bcrypt from "bcryptjs";

export async function ensureDevSeed() {
  if (process.env.NODE_ENV === "production") return;

  try {
    const userCount = await db.user.count();
    if (userCount > 0) {
      console.log("[seedDev] Users already present, skipping dev seed.");
      return;
    }

    console.log("[seedDev] No users found — seeding dev accounts...");

    const adminPassword = await bcrypt.hash("AdminPass123!", 10);
    const sellerPassword = await bcrypt.hash("SellerPass123!", 10);
    const surajPassword = await bcrypt.hash("suraj@123", 10);

    // create admin if missing
    const admin = await db.user.findUnique({ where: { email: "admin@company.com" } });
    if (!admin) {
      await db.user.create({
        data: {
          name: "System Admin",
          email: "admin@company.com",
          password: adminPassword,
          role: "ADMIN",
        },
      });
    }

    // create seller if missing
    const seller = await db.user.findUnique({ where: { email: "seller@company.com" } });
    if (!seller) {
      await db.user.create({
        data: {
          name: "Lead Seller",
          email: "seller@company.com",
          password: sellerPassword,
          role: "USER",
        },
      });
    }

    // create requested admin (suraj) if missing
    const suraj = await db.user.findUnique({ where: { email: "surajprak101@gmail.com" } });
    if (!suraj) {
      await db.user.create({
        data: {
          name: "Suraj Prakash",
          email: "surajprak101@gmail.com",
          password: surajPassword,
          role: "ADMIN",
        },
      });
    }

    console.log("[seedDev] Dev users ensured: admin@company.com, seller@company.com, surajprak101@gmail.com");
  } catch (err) {
    console.error("[seedDev] Error ensuring dev seed:", err);
  }
}
