import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductService, {
  type Product,
  type CreateProductData,
  type UpdateProductData,
  type ProductFilters,
} from "@/services/ProductService";
import { apiRequest } from "@/lib/api";

vi.mock("@/lib/api", () => ({ apiRequest: vi.fn() }));

const mockApiRequest = vi.mocked(apiRequest);

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 42,
    name: "M6 Stainless Steel Screw",
    price: 3.95,
    quantity: 100,
    image_urls: ["https://example.com/products/m6-screw.jpg"],
    is_active: true,
    created_at: "2026-11-01T09:00:00.000Z",
    updated_at: "2026-11-02T10:30:00.000Z",
    ...overrides,
  };
}

describe("ProductService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("retrieval", () => {
    it.each<{ filters: ProductFilters; query: string }>([
      { filters: { price: 3.5 }, query: "price=3.5" },
      { filters: { price: 0 }, query: "price=0" },
      { filters: { price: [5, 100] }, query: "price=5%2C100" },
      { filters: { price: [0.25, 3.95] }, query: "price=0.25%2C3.95" },
      { filters: { quantity: 12 }, query: "quantity=12" },
      { filters: { quantity: 0 }, query: "quantity=0" },
      { filters: { quantity: [0, 100] }, query: "quantity=0%2C100" },
      { filters: { created_at: "2025-01-01" }, query: "created_at=2025-01-01" },
      {
        filters: { created_at: "2025-01-01,2025-05-31" },
        query: "created_at=2025-01-01%2C2025-05-31",
      },
      {
        filters: { updated_at: "2025-02-21T17:04:45.691809+00:00" },
        query: "updated_at=2025-02-21T17%3A04%3A45.691809%2B00%3A00",
      },
      {
        filters: { updated_at: "2025-01-01,2025-05-31" },
        query: "updated_at=2025-01-01%2C2025-05-31",
      },
    ])(
      "serializes the documented filter $query",
      async ({ filters, query }) => {
        // Arrange
        const original = structuredClone(filters);
        mockApiRequest.mockResolvedValue([]);

        // Act
        await ProductService.getAll(filters);

        // Assert
        expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
          `/products?${query}`,
        );
        expect(filters).toEqual(original);
      },
    );

    it("combines filters for API-side AND matching and omits unspecified values", async () => {
      // Arrange
      const filters: ProductFilters = {
        name: "screw",
        quantity: 12,
        price: [5, 100],
        is_active: "both",
        updated_at: undefined,
      };
      const original = structuredClone(filters);
      mockApiRequest.mockResolvedValue([]);

      // Act
      await ProductService.getAll(filters);

      // Assert
      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
        "/products?name=screw&quantity=12&price=5%2C100&is_active=both",
      );
      expect(filters).toEqual(original);
    });

    it.each(["true", "false", "both"] as const)(
      "serializes numeric IDs and the %s active filter",
      async (is_active) => {
        // Arrange
        const filters: ProductFilters = { id: 42, is_active };
        mockApiRequest.mockResolvedValue([]);

        // Act
        await ProductService.getAll(filters);

        // Assert
        expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
          `/products?id=42&is_active=${is_active}`,
        );
        expect(filters).toEqual({ id: 42, is_active });
      },
    );

    it("preserves both range tuples and their references when combining filters", async () => {
      // Arrange
      const price: [number, number] = [0.25, 3.95];
      const quantity: [number, number] = [0, 100];
      const filters: ProductFilters = { price, quantity, name: "screw" };
      const original = structuredClone(filters);
      mockApiRequest.mockResolvedValue([]);

      // Act
      await ProductService.getAll(filters);

      // Assert
      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
        "/products?price=0.25%2C3.95&quantity=0%2C100&name=screw",
      );
      expect(filters).toEqual(original);
      expect(filters.price).toBe(price);
      expect(filters.quantity).toBe(quantity);
    });

    it("omits undefined optional filters", async () => {
      // Arrange
      mockApiRequest.mockResolvedValue([]);

      // Act
      await ProductService.getAll({
        id: undefined,
        name: undefined,
        is_active: undefined,
        price: undefined,
        quantity: undefined,
      });

      // Assert
      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products");
    });

    it("requests /products without a query and returns the API's array unchanged", async () => {
      // Arrange
      const response = [product(), product({ id: 43, name: "M8 Hex Nut" })];
      mockApiRequest.mockResolvedValue(response);

      // Act
      const result = await ProductService.getAll();

      // Assert
      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products");
      expect(result).toBe(response);
    });

    it("omits the question mark for an explicitly empty filter object", async () => {
      mockApiRequest.mockResolvedValue([]);

      const result = await ProductService.getAll({});

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products");
      expect(result).toEqual([]);
    });

    it("forwards filters without mutating them", async () => {
      const filters: ProductFilters = { name: "Screw", is_active: "both" };
      const original = { ...filters };
      mockApiRequest.mockResolvedValue([product()]);

      await ProductService.getAll(filters);

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
        "/products?name=Screw&is_active=both",
      );
      expect(filters).toEqual(original);
    });

    it("encodes spaces, reserved characters and Unicode as query values", async () => {
      const filters: ProductFilters = {
        name: "M6 & M8 + 50% / #?= café",
        is_active: "true",
      };
      mockApiRequest.mockResolvedValue([]);

      await ProductService.getAll(filters);

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
        "/products?name=M6+%26+M8+%2B+50%25+%2F+%23%3F%3D+caf%C3%A9&is_active=true",
      );
    });

    it.each([42, 105])(
      "retrieves ID %j including inactive products and returns the matching product",
      async (id) => {
        const response = product({ id, is_active: false });
        mockApiRequest.mockResolvedValue([response]);

        const result = await ProductService.getById(id);

        expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
          `/products?id=${id}&is_active=both`,
        );
        expect(result).toBe(response);
      },
    );

    it("returns null when the API finds no product with the requested ID", async () => {
      mockApiRequest.mockResolvedValue([]);

      const result = await ProductService.getById(999999);

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
        "/products?id=999999&is_active=both",
      );
      expect(result).toBeNull();
    });
  });

  describe("search", () => {
    it.each(["m6 screw", "M6 SCREW", "m6 ScReW"])(
      "delegates case-insensitive matching of %j to the API and requests active products",
      async (name) => {
        const response = [product()];
        mockApiRequest.mockResolvedValue(response);

        const result = await ProductService.search(name);

        expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
          `/products?name=${name.replaceAll(" ", "+")}&is_active=true`,
        );
        expect(result).toBe(response);
      },
    );

    it("encodes a search name so it cannot inject an inactive-products filter", async () => {
      mockApiRequest.mockResolvedValue([]);

      const result = await ProductService.search("M6&is_active=both");

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith(
        "/products?name=M6%26is_active%3Dboth&is_active=true",
      );
      expect(result).toEqual([]);
    });
  });

  describe("mutations", () => {
    it("creates a product with only the required name and price", async () => {
      // Arrange
      const data: CreateProductData = { name: "M8 Hex Nut", price: 0.75 };
      const response = [
        product({ name: data.name, price: data.price, image_urls: [] }),
      ];
      mockApiRequest.mockResolvedValue(response);

      // Act
      const result = await ProductService.create(data);

      // Assert
      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
        method: "POST",
        body: expect.any(String),
      });
      expect(
        JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
      ).toEqual(data);
      expect(result).toBe(response);
    });

    it.each([
      { image_urls: [] },
      { image_urls: ["https://example.com/products/m6-screw.jpg"] },
    ])(
      "creates a product with optional image URLs $image_urls",
      async ({ image_urls }) => {
        // Arrange
        const data: CreateProductData = {
          name: "M6 Screw",
          price: 3.95,
          image_urls,
        };
        const response = [product({ ...data })];
        mockApiRequest.mockResolvedValue(response);

        // Act
        const result = await ProductService.create(data);

        // Assert
        expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
          method: "POST",
          body: expect.any(String),
        });
        expect(
          JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
        ).toEqual(data);
        expect(result).toBe(response);
      },
    );

    it("allows an image-only partial update, including clearing existing images", async () => {
      // Arrange
      const data: UpdateProductData = { image_urls: [] };
      const response = [product({ image_urls: [] })];
      mockApiRequest.mockResolvedValue(response);

      // Act
      const result = await ProductService.update(42, data);

      // Assert
      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
        method: "PATCH",
        body: expect.any(String),
      });
      expect(
        JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
      ).toEqual({ id: 42, image_urls: [] });
      expect(result).toBe(response);
    });

    it("creates a product using POST and returns the API response unchanged", async () => {
      const data: CreateProductData = {
        name: "M6 Stainless Steel Screw",
        price: 3.95,
        quantity: 100,
      };
      const response = [product()];
      mockApiRequest.mockResolvedValue(response);

      const result = await ProductService.create(data);

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
        method: "POST",
        body: expect.any(String),
      });
      expect(
        JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
      ).toEqual(data);
      expect(result).toBe(response);
    });

    it("updates supplied fields using PATCH and returns the API response unchanged", async () => {
      const data: UpdateProductData = {
        name: "M6 Countersunk Screw",
        price: 4.25,
      };
      const response = [product({ name: "M6 Countersunk Screw", price: 4.25 })];
      mockApiRequest.mockResolvedValue(response);

      const result = await ProductService.update(42, data);

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
        method: "PATCH",
        body: expect.any(String),
      });
      expect(
        JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
      ).toEqual({ ...data, id: 42 });
      expect(result).toBe(response);
    });

    it("keeps the explicit product ID when update data contains another ID, without mutating data", async () => {
      // Structural typing permits extra properties on existing objects.
      const data = { id: 999, quantity: 12 };
      mockApiRequest.mockResolvedValue([product({ quantity: 12 })]);

      await ProductService.update(42, data);

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
        method: "PATCH",
        body: expect.any(String),
      });
      expect(
        JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
      ).toEqual({ id: 42, quantity: 12 });
      expect(data).toEqual({ id: 999, quantity: 12 });
    });

    it.each([25, 0])(
      "updates stock quantity to %i using PATCH",
      async (quantity) => {
        const response = [product({ quantity })];
        mockApiRequest.mockResolvedValue(response);

        const result = await ProductService.updateQuantity(42, quantity);

        expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
          method: "PATCH",
          body: expect.any(String),
        });
        expect(
          JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
        ).toEqual({ quantity, id: 42 });
        expect(result).toBe(response);
      },
    );

    it.each([42, 105])(
      "soft deletes ID %j using a DELETE ID array",
      async (id) => {
        const response = [product({ id, is_active: false })];
        mockApiRequest.mockResolvedValue(response);

        const result = await ProductService.softDelete(id);

        expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
          method: "DELETE",
          body: expect.any(String),
        });
        expect(
          JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
        ).toEqual([id]);
        expect(result).toBe(response);
      },
    );

    it("reactivates an inactive product using PATCH and returns the API response", async () => {
      const response = [product({ is_active: true })];
      mockApiRequest.mockResolvedValue(response);

      const result = await ProductService.reactivate(42);

      expect(mockApiRequest).toHaveBeenCalledExactlyOnceWith("/products", {
        method: "PATCH",
        body: expect.any(String),
      });
      expect(
        JSON.parse(String(mockApiRequest.mock.calls[0]?.[1]?.body)),
      ).toEqual({ is_active: true, id: 42 });
      expect(result).toBe(response);
    });
  });

  it.each([
    {
      operation: "getAll",
      invoke: () => ProductService.getAll(),
      error: new Error("API request failed: 401"),
    },
    {
      operation: "getById",
      invoke: () => ProductService.getById(42),
      error: new Error("API request failed: 403"),
    },
    {
      operation: "search",
      invoke: () => ProductService.search("Screw"),
      error: new TypeError("fetch failed"),
    },
    {
      operation: "create",
      invoke: () => ProductService.create({ name: "Screw", price: 3.95 }),
      error: new Error("API request failed: 500"),
    },
    {
      operation: "update",
      invoke: () => ProductService.update(42, { price: 4.25 }),
      error: new Error("API request failed: 401"),
    },
    {
      operation: "updateQuantity",
      invoke: () => ProductService.updateQuantity(42, 0),
      error: new Error("API request failed: 500"),
    },
    {
      operation: "softDelete",
      invoke: () => ProductService.softDelete(42),
      error: new Error("API request failed: 403"),
    },
    {
      operation: "reactivate",
      invoke: () => ProductService.reactivate(42),
      error: new TypeError("fetch failed"),
    },
  ])(
    "$operation propagates the original error without retrying",
    async ({ invoke, error }) => {
      // Arrange
      mockApiRequest.mockRejectedValue(error);

      // Act
      const result = invoke();

      // Assert
      await expect(result).rejects.toBe(error);
      expect(mockApiRequest).toHaveBeenCalledTimes(1);
    },
  );
});
