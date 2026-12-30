import { cleanupSiteAssets } from "../src/server/site-assets";
import { prisma } from "../src/lib/prisma";

async function main() {
  try {
    const result = await cleanupSiteAssets();
    console.log("Limpieza de imágenes", result);
    if (result.failed) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
void main();
