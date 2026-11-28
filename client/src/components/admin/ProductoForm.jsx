import { useEffect, useState } from "react";
import { Button } from "../ui/Button";

const EMPTY_VALUES = {
  id: "",
  nombre: "",
  categoria: "",
  precio: "",
  descuento: "0",
  cantidad: "",
  imagen: "",
  descripcion: "",
  detalles: "{}",
};

function toFormValues(producto) {
  if (!producto) {
    return EMPTY_VALUES;
  }

  return {
    id: String(producto.id ?? ""),
    nombre: producto.nombre ?? "",
    categoria: producto.categoria ?? "",
    precio: String(producto.precio ?? ""),
    descuento: String(producto.descuento ?? 0),
    cantidad: String(producto.cantidad ?? ""),
    imagen: producto.imagen ?? "",
    descripcion: producto.descripcion ?? "",
    detalles: JSON.stringify(producto.detalles ?? {}),
  };
}

function parseDetalles(texto) {
  if (!texto.trim()) {
    return { value: {} };
  }

  try {
    const parsed = JSON.parse(texto);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { error: "Detalles debe ser un objeto JSON" };
    }
    return { value: parsed };
  } catch {
    return { error: "Detalles debe ser un JSON válido" };
  }
}

function validate(values) {
  const errors = {};

  if (!/^\d+$/.test(values.id) || Number(values.id) < 1) {
    errors.id = "Ingresá un ID entero positivo";
  }
  if (!values.nombre.trim()) {
    errors.nombre = "El nombre es obligatorio";
  }
  if (!values.categoria.trim()) {
    errors.categoria = "La categoría es obligatoria";
  }
  if (
    !Number.isFinite(Number(values.precio)) ||
    Number(values.precio) < 0 ||
    values.precio === ""
  ) {
    errors.precio = "El precio debe ser un número mayor o igual a cero";
  }
  const descuento = values.descuento === "" ? 0 : Number(values.descuento);
  if (!Number.isFinite(descuento) || descuento < 0 || descuento > 100) {
    errors.descuento = "El descuento debe estar entre 0 y 100";
  }
  if (!/^\d+$/.test(values.cantidad)) {
    errors.cantidad = "La cantidad debe ser un entero mayor o igual a cero";
  }
  const detalles = parseDetalles(values.detalles);
  if (detalles.error) {
    errors.detalles = detalles.error;
  }

  return errors;
}

function buildPayload(values, esEdicion) {
  const payload = {
    nombre: values.nombre.trim(),
    categoria: values.categoria.trim(),
    precio: Number(values.precio),
    descuento: values.descuento === "" ? 0 : Number(values.descuento),
    imagen: values.imagen.trim(),
    descripcion: values.descripcion.trim(),
    detalles: parseDetalles(values.detalles).value,
  };

  if (!esEdicion) {
    payload.id = Number(values.id);
    payload.cantidad = Number(values.cantidad);
  }

  return payload;
}

export function ProductoForm({ producto = null, onSubmit, onCancel }) {
  const esEdicion = Boolean(producto);
  const [values, setValues] = useState(() => toFormValues(producto));
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setValues(toFormValues(producto));
    setErrors({});
  }, [producto]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(buildPayload(values, esEdicion));
    } finally {
      setIsSubmitting(false);
    }
  }

  function field(name, label, type = "text", options = {}) {
    const inputId = `producto-${name}`;
    const errorId = `${inputId}-error`;

    return (
      <div key={name}>
        <label htmlFor={inputId} className="block text-sm font-medium">
          {label}
        </label>
        <input
          id={inputId}
          name={name}
          type={type}
          value={values[name]}
          onChange={handleChange}
          disabled={options.disabled}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? errorId : undefined}
          className="mt-1 w-full rounded-md border border-brand-borde bg-white px-3 py-2 disabled:bg-brand-borde/40"
        />
        {errors[name] ? (
          <p id={errorId} role="alert" className="mt-1 text-sm text-red-700">
            {errors[name]}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-brand-borde bg-white p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {field("id", "ID", "number", { disabled: esEdicion })}
        {field("nombre", "Nombre")}
        {field("categoria", "Categoría")}
        {field("precio", "Precio", "number")}
        {field("descuento", "Descuento", "number")}
        {field("cantidad", "Cantidad", "number", { disabled: esEdicion })}
      </div>

      <div>
        <label htmlFor="producto-imagen" className="block text-sm font-medium">
          Imagen
        </label>
        <input
          id="producto-imagen"
          name="imagen"
          value={values.imagen}
          onChange={handleChange}
          className="mt-1 w-full rounded-md border border-brand-borde px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="producto-descripcion" className="block text-sm font-medium">
          Descripción
        </label>
        <textarea
          id="producto-descripcion"
          name="descripcion"
          rows="3"
          value={values.descripcion}
          onChange={handleChange}
          className="mt-1 w-full rounded-md border border-brand-borde px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="producto-detalles" className="block text-sm font-medium">
          Detalles (JSON)
        </label>
        <textarea
          id="producto-detalles"
          name="detalles"
          rows="3"
          value={values.detalles}
          onChange={handleChange}
          aria-invalid={Boolean(errors.detalles)}
          aria-describedby={errors.detalles ? "producto-detalles-error" : undefined}
          className="mt-1 w-full rounded-md border border-brand-borde px-3 py-2 font-mono text-sm"
        />
        {errors.detalles ? (
          <p id="producto-detalles-error" role="alert" className="mt-1 text-sm text-red-700">
            {errors.detalles}
          </p>
        ) : null}
      </div>

      {esEdicion ? (
        <p className="text-sm text-brand-muted">
          El ID y la cantidad no se editan acá. Usá “Modificar stock” para cambiar la cantidad.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Guardando…" : esEdicion ? "Guardar cambios" : "Crear producto"}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
