import { productFiltersSchema } from "@/schemas/product.schema";
import { RouteError } from "@/lib/product-route";

// Parse HTTP syntax only; schemas enforce product constraints afterward.
export function parseNumericQuery(value: string): number {
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) {
    throw new RouteError(400, "INVALID_INPUT", "Invalid numeric parameter.");
  }
  return Number(value);
}

export function parseProductQuery(params: URLSearchParams) {
  const filters: Record<string, unknown> = Object.create(null);
  for (const [key, value] of params) {
    if (
      !Object.hasOwn(productFiltersSchema.shape, key) ||
      Object.hasOwn(filters, key)
    ) {
      throw new RouteError(
        400,
        "INVALID_INPUT",
        "Unsupported or repeated filter.",
      );
    }
    if (key === "id") {
      filters[key] = parseNumericQuery(value);
    } else if (key === "price" || key === "quantity") {
      const bounds = value.split(",");
      if (bounds.length === 1) {
        filters[key] = parseNumericQuery(value);
      } else if (bounds.length === 2) {
        const range: [number, number] = [
          parseNumericQuery(bounds[0]),
          parseNumericQuery(bounds[1]),
        ];
        filters[key] = range;
      } else {
        throw new RouteError(
          400,
          "INVALID_INPUT",
          "A numeric range requires two bounds.",
        );
      }
    } else {
      filters[key] = value;
    }
  }
  return productFiltersSchema.parse(filters);
}
