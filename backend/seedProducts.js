const Product = require("./models/Product");
const { productos } = require("./data/productos");

async function seedProducts() {
  const productCount = await Product.countDocuments();
  if (productCount > 0) {
    return { inserted: 0, existing: productCount };
  }

  await Product.insertMany(productos);
  return { inserted: productos.length, existing: 0 };
}

module.exports = seedProducts;
