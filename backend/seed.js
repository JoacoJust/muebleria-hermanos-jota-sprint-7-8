const connectDB = require("./config/db");
const mongoose = require("mongoose");
const seedProducts = require("./seedProducts");

async function runSeed() {
  try {
    await connectDB();
    const result = await seedProducts();
    console.log(`Productos cargados: ${result.inserted}; productos existentes: ${result.existing}`);
  } catch (error) {
    console.error(`No se pudieron cargar los productos: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

runSeed();
