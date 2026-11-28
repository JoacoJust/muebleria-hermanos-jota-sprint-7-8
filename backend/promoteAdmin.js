const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");

function normalizarEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

async function promoteAdmin(email) {
  const emailNormalizado = normalizarEmail(email);
  if (!emailNormalizado) {
    const error = new Error("Ingresá un email válido");
    error.code = "INVALID_EMAIL";
    throw error;
  }

  const user = await User.findOne({ email: emailNormalizado }).select("email role").lean();

  if (!user) {
    return { status: "not_found", email: emailNormalizado };
  }

  if (user.role === "admin") {
    return { status: "already_admin", email: emailNormalizado };
  }

  await User.updateOne({ _id: user._id }, { $set: { role: "admin" } }, { runValidators: true });

  return { status: "promoted", email: emailNormalizado };
}

async function main() {
  try {
    await connectDB();
    const result = await promoteAdmin(process.argv[2]);

    if (result.status === "not_found") {
      console.error(`No existe un usuario con el email ${result.email}`);
      process.exitCode = 1;
      return;
    }

    if (result.status === "already_admin") {
      console.log(`El usuario ${result.email} ya tiene el rol admin.`);
      return;
    }

    console.log(`El usuario ${result.email} ahora tiene el rol admin.`);
  } catch (error) {
    console.error(`No se pudo promover al usuario: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main();
}

module.exports = { promoteAdmin };
