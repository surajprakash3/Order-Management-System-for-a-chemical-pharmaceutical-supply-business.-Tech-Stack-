const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("Cleaning up database...");
  await prisma.quotationItem.deleteMany({});
  await prisma.quotation.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.inventoryTransaction.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.user.deleteMany({});

  console.log("Seeding roles and users...");
  const adminPassword = await bcrypt.hash("AdminPass123!", 10);
  const sellerPassword = await bcrypt.hash("SellerPass123!", 10);

  const admin = await prisma.user.create({
    data: {
      name: "System Admin",
      email: "admin@company.com",
      password: adminPassword,
      role: "ADMIN",
    },
  });

  const seller = await prisma.user.create({
    data: {
      name: "Lead Seller",
      email: "seller@company.com",
      password: sellerPassword,
      role: "USER",
    },
  });

  console.log(`Created Users: ${admin.email} (Admin), ${seller.email} (Seller)`);

  console.log("Seeding products...");
  const productsData = [
    {
      name: "Ethanol 99.9% (Absolute)",
      sku: "ETH-99-ABS",
      description: "ACS reagent grade absolute ethanol, suitable for synthesis and analysis.",
      category: "Solvents",
      baseUnit: "mL", // Stored in mL (milliliters)
      stockQuantity: 500000.0, // 500 Liters (500,000 mL)
      basePrice: 0.01200000, // $0.012 per mL ($12.00 per L)
    },
    {
      name: "Acetaminophen (Paracetamol) USP",
      sku: "APAP-USP-500",
      description: "Active Pharmaceutical Ingredient (API) grade paracetamol powder.",
      category: "APIs",
      baseUnit: "g", // Stored in grams (g)
      stockQuantity: 250000.0, // 250 Kilograms (250,000 g)
      basePrice: 0.07500000, // $0.075 per g ($75.00 per kg)
    },
    {
      name: "Sodium Chloride (Reagent Grade)",
      sku: "NACL-RG-1K",
      description: "Highly purified NaCl for laboratory saline solutions and buffers.",
      category: "Reagents",
      baseUnit: "g", // Stored in grams (g)
      stockQuantity: 1000000.0, // 1,000 Kilograms (1,000,000 g)
      basePrice: 0.00450000, // $0.0045 per g ($4.50 per kg)
    },
    {
      name: "Ascorbic Acid (Vitamin C) BP",
      sku: "VITC-BP-100",
      description: "Biopharma grade crystalline L-ascorbic acid powder.",
      category: "Vitamins / Additives",
      baseUnit: "g", // Stored in grams (g)
      stockQuantity: 75000.0, // 75 Kilograms (75,000 g)
      basePrice: 0.11000000, // $0.110 per g ($110.00 per kg)
    },
    {
      name: "Sterile Disposable Pipettes 10mL",
      sku: "PIP-10ML-A",
      description: "Individually wrapped sterile plastic pipettes, pack of 1.",
      category: "Lab Supplies",
      baseUnit: "item", // Stored in items
      stockQuantity: 2500.0,
      basePrice: 0.45000000, // $0.45 per pipette
    },
    {
      name: "Borosilicate Glass Vials 10mL",
      sku: "VIAL-10ML-B",
      description: "Clear borosilicate type 1 glass injection vials with rubber stoppers.",
      category: "Packaging",
      baseUnit: "item", // Stored in items
      stockQuantity: 8000.0,
      basePrice: 0.28000000, // $0.28 per vial
    },
  ];

  for (const product of productsData) {
    const createdProduct = await prisma.product.create({
      data: product,
    });
    
    // Seed initial inventory transactions
    await prisma.inventoryTransaction.create({
      data: {
        productId: createdProduct.id,
        changeQuantity: product.stockQuantity,
        type: "IN",
        notes: "Initial inventory seed",
        userId: admin.id,
      },
    });
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
