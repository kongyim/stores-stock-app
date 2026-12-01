import { expect, it } from "vitest";
import { parseStockFilters } from "@/lib/stock-filters";

it("defaults to active stock and omits blank fields", () => {
  expect(parseStockFilters({ price: "", quantity: " " }).result).toMatchObject({
    success: true,
    data: { is_active: "true", price: undefined, quantity: undefined },
  });
});
it("combines dates, numeric tuples, name and zero bounds", () => {
  const query = {
    name: " e8 ",
    status: "both",
    price: "0, 3.95",
    quantity: "0",
    created_at: "2025-01-01,2025-12-31",
    updated_at: "2025-01-01T00:00:00Z",
  };
  const { result, values } = parseStockFilters(query);
  expect(result).toEqual({
    success: true,
    data: {
      name: "e8",
      is_active: "both",
      price: [0, 3.95],
      quantity: 0,
      created_at: query.created_at,
      updated_at: query.updated_at,
    },
  });
  expect(values.price).toBe("0, 3.95");
  expect(query.name).toBe(" e8 ");
});
it.each([
  { price: "oops" },
  { price: "1," },
  { price: "3,1" },
  { quantity: "0,1.5" },
  { quantity: "-1" },
  { price: "1,2,3" },
  { created_at: "2025-02-30" },
  { updated_at: "2025-12-31,2025-01-01" },
  { price: ["1", "2"] },
])("rejects invalid filters %j", (query) => {
  expect(parseStockFilters(query).result.success).toBe(false);
});
