const User = require("../models/User");
const { promoteAdmin } = require("../promoteAdmin");

function mockFindOne(usuario) {
  const lean = jest.fn().mockResolvedValue(usuario);
  const select = jest.fn().mockReturnValue({ lean });
  const findOne = jest.spyOn(User, "findOne").mockReturnValue({ select });
  return { findOne, select, lean };
}

describe("promoteAdmin", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("promueve a un cliente y normaliza el email", async () => {
    const { findOne, select } = mockFindOne({
      _id: "user-1",
      email: "ana@example.com",
      role: "cliente",
    });
    const updateOne = jest.spyOn(User, "updateOne").mockResolvedValue({ modifiedCount: 1 });

    const result = await promoteAdmin("  ANA@example.com ");

    expect(result).toEqual({ status: "promoted", email: "ana@example.com" });
    expect(findOne).toHaveBeenCalledWith({ email: "ana@example.com" });
    expect(select).toHaveBeenCalledWith("email role");
    expect(updateOne).toHaveBeenCalledWith(
      { _id: "user-1" },
      { $set: { role: "admin" } },
      { runValidators: true },
    );
  });

  test("no escribe nada si el usuario ya es admin", async () => {
    mockFindOne({ _id: "user-2", email: "lia@example.com", role: "admin" });
    const updateOne = jest.spyOn(User, "updateOne").mockResolvedValue({ modifiedCount: 0 });

    const result = await promoteAdmin("lia@example.com");

    expect(result).toEqual({ status: "already_admin", email: "lia@example.com" });
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("devuelve not_found si el email no existe", async () => {
    mockFindOne(null);
    const updateOne = jest.spyOn(User, "updateOne").mockResolvedValue({ modifiedCount: 0 });

    const result = await promoteAdmin("noexiste@example.com");

    expect(result).toEqual({ status: "not_found", email: "noexiste@example.com" });
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("rechaza un email vacío sin consultar MongoDB", async () => {
    const findOne = jest.spyOn(User, "findOne");

    await expect(promoteAdmin("   ")).rejects.toThrow("Ingresá un email válido");
    expect(findOne).not.toHaveBeenCalled();
  });
});
