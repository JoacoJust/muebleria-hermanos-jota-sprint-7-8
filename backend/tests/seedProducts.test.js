const Product = require("../models/Product");
const seedProducts = require("../seedProducts");
const { productos } = require("../data/productos");

describe("seedProducts", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("si la colección está vacía inserta los productos iniciales", async () => {
    jest.spyOn(Product, "countDocuments").mockResolvedValue(0);
    const insertMany = jest.spyOn(Product, "insertMany").mockResolvedValue(productos);

    const result = await seedProducts();

    expect(result).toEqual({ inserted: productos.length, existing: 0 });
    expect(insertMany).toHaveBeenCalledTimes(1);
    expect(insertMany).toHaveBeenCalledWith(productos);
  });

  test("si ya hay productos no inserta ni reemplaza los existentes", async () => {
    jest.spyOn(Product, "countDocuments").mockResolvedValue(productos.length);
    const insertMany = jest.spyOn(Product, "insertMany").mockResolvedValue([]);

    const result = await seedProducts();

    expect(result).toEqual({ inserted: 0, existing: productos.length });
    expect(insertMany).not.toHaveBeenCalled();
  });
});
