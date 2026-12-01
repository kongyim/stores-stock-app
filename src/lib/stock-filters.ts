import { productFiltersSchema } from "@/schemas/product.schema";

export type StockFilterValues = {
  name: string;
  status: string;
  price: string;
  quantity: string;
  created_at: string;
  updated_at: string;
};

function numericFilter(value: string) {
  if (!value) return undefined;
  const bounds = value.split(",");
  if (
    bounds.length > 2 ||
    bounds.some((bound) => !/^\d+(?:\.\d+)?$/.test(bound.trim()))
  )
    return NaN;
  const numbers = bounds.map((bound) => Number(bound.trim()));
  return numbers.length === 1 ? numbers[0] : [numbers[0], numbers[1]];
}

export function parseStockFilters(
  query: Record<string, string | string[] | undefined>,
) {
  const values: StockFilterValues = {
    name: "",
    status: "true",
    price: "",
    quantity: "",
    created_at: "",
    updated_at: "",
  };
  let repeated = false;
  for (const key of Object.keys(values) as (keyof StockFilterValues)[]) {
    const value = query[key];
    if (Array.isArray(value)) repeated = true;
    if (typeof value === "string") values[key] = value.trim();
  }
  const result = productFiltersSchema.safeParse({
    name: values.name || undefined,
    is_active: repeated ? "invalid" : values.status,
    price: numericFilter(values.price),
    quantity: numericFilter(values.quantity),
    created_at: values.created_at || undefined,
    updated_at: values.updated_at || undefined,
  });
  return { values, result };
}
