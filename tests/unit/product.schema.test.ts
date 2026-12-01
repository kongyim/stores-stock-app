import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";
import {
  productIdSchema,
  createProductSchema,
  updateProductSchema,
  productFiltersSchema,
} from "@/schemas/product.schema";
import type {
  CreateProductData,
  UpdateProductData,
  ProductFilters,
} from "@/services/ProductService";

it("produces outputs compatible with the service types without runtime service imports", () => {
  expectTypeOf<
    z.infer<typeof createProductSchema>
  >().toEqualTypeOf<CreateProductData>();
  expectTypeOf<
    z.infer<typeof updateProductSchema>
  >().toExtend<UpdateProductData>();
  expectTypeOf<
    z.infer<typeof productFiltersSchema>
  >().toEqualTypeOf<ProductFilters>();
});

describe("productIdSchema", () => {
  it.each([1, 42, Number.MAX_SAFE_INTEGER])(
    "accepts positive integer %s",
    (input) => {
      const result = productIdSchema.safeParse(input);
      expect(result).toEqual({ success: true, data: input });
    },
  );
  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
    "42",
    null,
    undefined,
    Number.MAX_SAFE_INTEGER + 1,
  ])("rejects invalid ID %s", (input) => {
    const result = productIdSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});

describe("createProductSchema", () => {
  it("trims the required name and preserves zero without adding optional defaults", () => {
    // Arrange
    const input = { name: "  M6 Screw  ", price: 0 };
    // Act
    const result = createProductSchema.parse(input);
    // Assert
    expect(result).toEqual({ name: "M6 Screw", price: 0 });
    expect(input.name).toBe("  M6 Screw  ");
  });
  it.each(
    [[], ["http://example.com/a.jpg", "https://example.com/b.png"]].map(
      (image_urls) => ({ image_urls }),
    ),
  )(
    "accepts optional images $image_urls and zero quantity",
    ({ image_urls }) => {
      const input = { name: "Screw", price: 3.95, quantity: 0, image_urls };
      const result = createProductSchema.parse(input);
      expect(result).toEqual(input);
    },
  );
  it.each([
    { name: "" },
    { name: " \t\n " },
    { name: null },
    { price: -0.01 },
    { price: Infinity },
    { price: NaN },
    { price: "3.95" },
    { quantity: -1 },
    { quantity: 1.5 },
    { quantity: Infinity },
    { quantity: "10" },
    { image_urls: "https://example.com/a.jpg" },
    { image_urls: ["ftp://example.com/a.jpg"] },
    { image_urls: ["/relative.jpg"] },
    { image_urls: ["not a url"] },
    { image_urls: ["javascript:alert(1)"] },
    { image_urls: ["https://"] },
    { image_urls: [42] },
    { image_urls: null },
    { id: 1 },
    { is_active: true },
    { unknown: true },
  ])("rejects invalid creation fields %j", (fields) => {
    const input = { name: "Screw", price: 3.95, ...fields };
    const result = createProductSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
  it.each([{}, { name: "Screw" }, { price: 1 }])(
    "requires both name and price: %j",
    (input) => {
      const result = createProductSchema.safeParse(input);
      expect(result.success).toBe(false);
    },
  );
});

describe("updateProductSchema", () => {
  it.each([
    { name: "Screw" },
    { price: 0 },
    { price: 4.25 },
    { quantity: 0 },
    { image_urls: [] },
    { image_urls: ["https://example.com/a.jpg"] },
    { is_active: false },
    { is_active: true },
    { price: 2, quantity: 3 },
  ])("accepts editable partial payload %j", (input) => {
    const result = updateProductSchema.parse(input);
    expect(result).toEqual(input);
  });
  it("trims names in updates", () => {
    const result = updateProductSchema.parse({ name: "  Screw " });
    expect(result).toEqual({ name: "Screw" });
  });
  it.each([
    {},
    { name: undefined },
    { quantity: undefined, is_active: undefined },
    { id: 42 },
    { id: 42, quantity: 0 },
    { unknown: true, price: 1 },
    { name: " " },
    { price: -1 },
    { price: Infinity },
    { quantity: 0.5 },
    { quantity: -1 },
    { is_active: "false" },
    { is_active: null },
    { image_urls: ["data:image/png;base64,abc"] },
    { image_urls: ["invalid"] },
  ])("rejects empty, unknown or invalid updates %j", (input) => {
    const result = updateProductSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});

describe("productFiltersSchema", () => {
  it.each([
    {},
    { id: 42 },
    { name: "Screw" },
    { price: 0 },
    { price: 3.95 },
    { price: [0, 3.95] },
    { price: [3.95, 3.95] },
    { quantity: 0 },
    { quantity: [0, 20] },
    { quantity: [10, 10] },
    { quantity: 12 },
    { is_active: "true" },
    { is_active: "false" },
    { is_active: "both" },
    { price: undefined, quantity: undefined },
  ])("accepts numeric and active filters %j", (input) => {
    const result = productFiltersSchema.parse(input);
    expect(result).toEqual(input);
  });
  it("combines filters, trims names and leaves input tuples unchanged", () => {
    const input = {
      name: " Screw ",
      price: [0.25, 3.95],
      quantity: [0, 20],
      is_active: "both",
    };
    const original = structuredClone(input);
    const result = productFiltersSchema.parse(input);
    expect(result).toEqual({ ...input, name: "Screw" });
    expect(input).toEqual(original);
  });
  it.each([
    { id: 0 },
    { id: 1.5 },
    { id: "1" },
    { name: " " },
    { price: -1 },
    { price: NaN },
    { price: Infinity },
    { price: "3,5" },
    { price: [] },
    { price: [1] },
    { price: [1, 2, 3] },
    { price: [5, 3] },
    { price: [-1, 3] },
    { price: [1, Infinity] },
    { price: [1, "2"] },
    { quantity: -1 },
    { quantity: 0.5 },
    { quantity: Infinity },
    { quantity: "0,20" },
    { quantity: [] },
    { quantity: [1] },
    { quantity: [0, 1, 2] },
    { quantity: [2, 1] },
    { quantity: [0.5, 2] },
    { quantity: [0, 1.5] },
    { quantity: [-1, 2] },
    { quantity: [0, NaN] },
    { is_active: true },
    { is_active: "all" },
    { unknown: 1 },
  ])("rejects invalid filters %j", (input) => {
    const result = productFiltersSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
  describe.each(["created_at", "updated_at"])("%s dates", (field) => {
    it.each([
      "2024-02-29",
      "2025-01-01T00:00:00.000Z",
      "2025-02-21T17:04:45.691809+00:00",
      "2025-01-01,2025-05-31",
      "2025-01-01,2025-01-01",
      "2025-01-01,2025-01-01T01:00:00.000Z",
      "2025-01-01T01:00:00+02:00,2025-01-01T00:00:00Z",
      "2025-01-01T00:00:00.000001Z,2025-01-01T00:00:00.000002Z",
      "2025-01-01T00:00:00.100Z,2025-01-01T00:00:00.1Z",
      "2025-01-01,2025-01-01T00:00:00Z",
    ])("accepts valid date or ordered range %s", (value) => {
      const input = { [field]: value };
      const result = productFiltersSchema.parse(input);
      expect(result).toEqual(input);
    });
    it.each([
      "",
      "2025-02-29",
      "2025-04-31",
      "2025-13-01",
      "01/01/2025",
      "2025-1-1",
      "2025-01-01T25:00:00Z",
      "2025-01-01T00:00:00",
      "2025-01-01,",
      ",2025-01-01",
      "2025-01-01,2025-02-01,2025-03-01",
      "2025-05-31,2025-01-01",
      "2025-01-01T01:00:00Z,2025-01-01T00:00:00Z",
      "2025-01-01,invalid",
      "2025-01-01T00:00:00+25:00",
      "2025-01-01T00:00:00.000002Z,2025-01-01T00:00:00.000001Z",
      "2025-01-01, 2025-02-01",
      123,
      null,
    ])("rejects invalid date or reversed range %s", (value) => {
      const result = productFiltersSchema.safeParse({ [field]: value });
      expect(result.success).toBe(false);
    });
  });
});
