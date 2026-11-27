const mongoose = require("mongoose");
const env = require("./env");

async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error("Falta configurar MONGODB_URI en backend/.env");
  }

  await mongoose.connect(env.mongodbUri);
  return mongoose.connection;
}

module.exports = connectDB;
