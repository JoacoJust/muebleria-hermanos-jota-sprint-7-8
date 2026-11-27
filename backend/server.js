const env = require("./config/env");
const app = require("./app");
const connectDB = require("./config/db");
const seedProducts = require("./seedProducts");

async function startServer() {
  try {
    if (!env.jwtSecret) {
      throw new Error("Falta configurar JWT_SECRET en backend/.env");
    }

    await connectDB();
    await seedProducts();
    app.listen(env.port, () => {
      console.log(`API Hermanos Jota en http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error(`No se pudo iniciar la API: ${error.message}`);
    process.exit(1);
  }
}

startServer();
