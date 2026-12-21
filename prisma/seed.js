// Creates the first admin account and the waste price list from CLAUDE.md.
// Safe to run again: existing prices and the existing admin are left untouched.
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const WASTE_TYPES = [
  ["Botol", 2500, "kg"],
  ["Kardus", 1200, "kg"],
  ["Bak", 1500, "kg"],
  ["Tutup Botol", 2500, "kg"],
  ["Gelas Plastik", 2000, "kg"],
  ["Aluminium", 10000, "kg"],
  ["Kaleng", 1000, "kg"],
  ["Duplek", 400, "kg"],
  ["Besi", 2000, "kg"],
  ["Buku", 1000, "kg"],
  ["Galon Le Minerale", 500, "bj"],
  ["Galon Aqua/Club (tebal, model lama)", 2000, "bj"],
  ["Plastik Bersih", 200, "kg"],
];

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@banksampah.local").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (password.length < 8) {
    throw new Error("Set ADMIN_PASSWORD (at least 8 characters) in your .env file first.");
  }

  await prisma.admin.upsert({
    where: { email },
    update: {},
    create: {
      name: process.env.ADMIN_NAME || "Admin",
      email,
      passwordHash: await bcrypt.hash(password, 12),
    },
  });

  for (const [name, pricePerUnit, unit] of WASTE_TYPES) {
    await prisma.wasteType.upsert({ where: { name }, update: {}, create: { name, pricePerUnit, unit } });
  }
  console.log(`Done. Admin: ${email} | waste types: ${WASTE_TYPES.length}`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
