const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("====================================================");
  console.log("      PharmaFlow OS Database Diagnostics");
  console.log("====================================================");
  console.log();
  console.log("[1/2] Testing connection to MongoDB Atlas...");
  
  try {
    // Force Prisma to connect by performing a count query
    const userCount = await prisma.user.count();
    console.log("      >>> [SUCCESS] Connection established successfully!");
    console.log(`      >>> [INFO] Found ${userCount} user(s) in the User collection.`);
    console.log();
    
    console.log("[2/2] Checking registered user accounts...");
    if (userCount > 0) {
      const users = await prisma.user.findMany({
        select: { email: true, role: true }
      });
      users.forEach((user, index) => {
        console.log(`      ${index + 1}. Email: "${user.email}" | Role: "${user.role}"`);
      });
      console.log();
      console.log("You can log in with any of the accounts listed above.");
    } else {
      console.log("      >>> [WARNING] The database is connected, but the User table is EMPTY.");
      console.log("      Please run the seed script to create the login accounts.");
    }
  } catch (error) {
    console.log("      >>> [ERROR] Failed to connect to the database!");
    console.log();
    console.log("--- Error Details ---");
    console.error(error);
    console.log("---------------------");
    console.log();
    console.log("Suggestions:");
    console.log("1. Check if your computer has active internet access.");
    console.log("2. Check if your current IP address is whitelisted in MongoDB Atlas under Network Access.");
    console.log("3. Verify that your password in the .env file matches the Atlas database user password.");
  } finally {
    await prisma.$disconnect();
  }
}

main();
