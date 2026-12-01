import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/products/route";
import ProductService, {
  type Product,
  type ProductFilters,
} from "@/services/ProductService";

vi.mock("@/services/ProductService", () => ({
  default: { getAll: vi.fn(), create: vi.fn() },
}));
const service = vi.mocked(ProductService);
const product: Product = {
  id: 42,
  name: "M6 Screw",
  price: 3.95,
  quantity: 10,
  image_urls: ["https://example.com/screw.jpg"],
  is_active: true,
  created_at: "2025-02-21T17:04:45.691809+00:00",
  updated_at: "2025-02-21T17:04:45.691809+00:00",
};

beforeEach(() => vi.resetAllMocks());

describe("GET /api/products", () => {
  it.each<{ query: string; filters: ProductFilters }>([
    { query: "", filters: {} },
    { query: "name=%20Screw%20", filters: { name: "Screw" } },
    { query: "id=42", filters: { id: 42 } },
    { query: "is_active=true", filters: { is_active: "true" } },
    { query: "is_active=false", filters: { is_active: "false" } },
    { query: "is_active=both", filters: { is_active: "both" } },
    { query: "price=3.95", filters: { price: 3.95 } },
    { query: "quantity=12", filters: { quantity: 12 } },
    { query: "price=0&quantity=0", filters: { price: 0, quantity: 0 } },
    {
      query: "price=3,5&quantity=0,20",
      filters: { price: [3, 5], quantity: [0, 20] },
    },
    {
      query: "name=Screw&price=0.25,3.95&is_active=both",
      filters: { name: "Screw", price: [0.25, 3.95], is_active: "both" },
    },
    {
      query: "created_at=2025-01-01,2025-05-31",
      filters: { created_at: "2025-01-01,2025-05-31" },
    },
    {
      query: "updated_at=2025-02-21T17%3A04%3A45.691809%2B00%3A00",
      filters: { updated_at: "2025-02-21T17:04:45.691809+00:00" },
    },
  ])(
    "parses $query and returns products without forwarding client credentials",
    async ({ query, filters }) => {
      // Arrange
      service.getAll.mockResolvedValue([{ ...product }]);
      const request = new Request(`http://localhost/api/products?${query}`, {
        headers: { Authorization: "Bearer client-secret" },
      });
      // Act
      const response = await GET(request);
      // Assert
      expect(service.getAll).toHaveBeenCalledExactlyOnceWith(filters);
      expect(service.create).not.toHaveBeenCalled();
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toContain(
        "application/json",
      );
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(await response.json()).toEqual([product]);
    },
  );

  it("returns an empty collection with 200", async () => {
    service.getAll.mockResolvedValue([]);
    const response = await GET(new Request("http://localhost/api/products"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
  });

  it.each([
    "price=",
    "quantity=",
    "id=",
    "price=%20",
    "price=abc",
    "price=0x10",
    "price=1e3",
    "quantity=1.5",
    "price=-1",
    "id=0",
    "price=1,",
    "price=,2",
    "price=1,2,3",
    "price=5,3",
    "quantity=20,0",
    "quantity=0,1.5",
    "is_active=all",
    "sort=name",
    "name=a&name=b",
    "price=1&price=2",
    "__proto__=value",
    "api_key=client-secret",
    "created_at=2025-02-30",
    "updated_at=2025-05-31,2025-01-01",
  ])("rejects invalid query %s before calling the service", async (query) => {
    const response = await GET(
      new Request(`http://localhost/api/products?${query}`),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "INVALID_INPUT", message: expect.any(String) },
    });
    expect(service.getAll).not.toHaveBeenCalled();
    expect(service.create).not.toHaveBeenCalled();
  });

  it.each([null, {}, [{ id: 42 }]])(
    "rejects malformed upstream collection %j",
    async (result) => {
      // Deliberately violate the service type to exercise the runtime HTTP boundary.
      service.getAll.mockResolvedValue(result as unknown as Product[]);
      const response = await GET(new Request("http://localhost/api/products"));
      expect(response.status).toBe(502);
      expect(await response.json()).toEqual({
        error: {
          code: "UPSTREAM_RESPONSE_INVALID",
          message: "The product service returned an unexpected response.",
        },
      });
    },
  );
});

describe("POST /api/products", () => {
  it.each([
    { name: "  M6 Screw  ", price: 3.95 },
    {
      name: "M6 Screw",
      price: 0,
      quantity: 0,
      image_urls: ["https://example.com/screw.jpg"],
    },
  ])("creates a product from %j and returns a single object", async (input) => {
    // Arrange
    const expected = { ...input, name: input.name.trim() };
    const created = { ...product, ...expected };
    service.create.mockResolvedValue([created]);
    const request = new Request("http://localhost/api/products", {
      method: "POST",
      body: JSON.stringify(input),
    });
    // Act
    const response = await POST(request);
    // Assert
    expect(service.create).toHaveBeenCalledExactlyOnceWith(expected);
    expect(service.getAll).not.toHaveBeenCalled();
    expect(response.status).toBe(201);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual(created);
  });

  it.each([
    {},
    { name: "Screw" },
    { price: 1 },
    { name: " ", price: 1 },
    { name: "Screw", price: -1 },
    { name: "Screw", price: "1" },
    { name: "Screw", price: 1, quantity: 0.5 },
    { name: "Screw", price: 1, quantity: -1 },
    { name: "Screw", price: 1, image_urls: ["ftp://example.com/image"] },
    { name: "Screw", price: 1, id: 99 },
    null,
    [],
  ])("rejects invalid JSON input %j without service calls", async (input) => {
    const response = await POST(
      new Request("http://localhost/api/products", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body).toMatchObject({
      error: {
        code: "INVALID_INPUT",
        message: "Invalid product input.",
        details: expect.arrayContaining([
          expect.objectContaining({
            path: expect.any(Array),
            code: expect.any(String),
            message: "Invalid value.",
          }),
        ]),
      },
    });
    expect(service.create).not.toHaveBeenCalled();
    expect(service.getAll).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON with a sanitized error", async () => {
    const response = await POST(
      new Request("http://localhost/api/products", {
        method: "POST",
        body: '{"secret":"client-secret"',
      }),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "INVALID_JSON",
        message: "Request body must contain valid JSON.",
      },
    });
    expect(service.create).not.toHaveBeenCalled();
    expect(service.getAll).not.toHaveBeenCalled();
  });

  it.each([[], null, {}, [{ id: 42 }], [product, product]])(
    "rejects unexpected creation response %j",
    async (result) => {
      service.create.mockResolvedValue(result as unknown as Product[]);
      const response = await POST(
        new Request("http://localhost/api/products", {
          method: "POST",
          body: JSON.stringify({ name: "Screw", price: 1 }),
        }),
      );
      expect(response.status).toBe(502);
      expect(await response.json()).toEqual({
        error: {
          code: "UPSTREAM_RESPONSE_INVALID",
          message: "The product service returned an unexpected response.",
        },
      });
    },
  );

  it("omits undocumented upstream fields from successful responses", async () => {
    service.create.mockResolvedValue([
      { ...product, internal_key: "upstream-secret" } as Product,
    ]);
    const response = await POST(
      new Request("http://localhost/api/products", {
        method: "POST",
        body: JSON.stringify({ name: "Screw", price: 1 }),
      }),
    );
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(product);
  });
});

describe.each(["GET", "POST"] as const)("%s service failures", (method) => {
  it.each([
    new Error("API request failed: 401"),
    new TypeError("fetch failed"),
    new Error("Internal configuration: fake-api-secret", {
      cause: new Error("private upstream body"),
    }),
  ])("sanitizes unclassified errors as 500: %s", async (error) => {
    // Arrange
    const mock = method === "GET" ? service.getAll : service.create;
    mock.mockRejectedValue(error);
    const request = new Request("http://localhost/api/products", {
      method,
      ...(method === "POST"
        ? { body: JSON.stringify({ name: "Screw", price: 1 }) }
        : {}),
    });
    // Act
    const response = await (method === "GET" ? GET(request) : POST(request));
    // Assert
    expect(mock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(500);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to complete the request.",
      },
    });
  });
});
