import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH, DELETE } from "@/app/api/products/[id]/route";
import ProductService, {
  type Product,
  type UpdateProductData,
} from "@/services/ProductService";

vi.mock("@/services/ProductService", () => ({
  default: { getById: vi.fn(), update: vi.fn(), softDelete: vi.fn() },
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
const handlers = [
  { method: "GET", handler: GET },
  { method: "PATCH", handler: PATCH },
  { method: "DELETE", handler: DELETE },
] as const;

beforeEach(() => vi.resetAllMocks());

describe("GET /api/products/[id]", () => {
  it.each([true, false])(
    "retrieves a product with is_active=%s",
    async (is_active) => {
      // Arrange
      const expected = { ...product, is_active };
      service.getById.mockResolvedValue(expected);
      // Act
      const response = await GET(
        new Request("http://localhost/api/products/42"),
        { params: Promise.resolve({ id: "42" }) },
      );
      // Assert
      expect(service.getById).toHaveBeenCalledExactlyOnceWith(42);
      expect(service.update).not.toHaveBeenCalled();
      expect(service.softDelete).not.toHaveBeenCalled();
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toContain(
        "application/json",
      );
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(await response.json()).toEqual(expected);
    },
  );

  it.each([{ ...product, id: 99 }, { id: 42 }])(
    "rejects malformed or mismatched upstream product %j",
    async (value) => {
      service.getById.mockResolvedValue(value as Product);
      const response = await GET(
        new Request("http://localhost/api/products/42"),
        { params: Promise.resolve({ id: "42" }) },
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
});

describe.each(handlers)(
  "$method /api/products/[id] boundary",
  ({ method, handler }) => {
    it.each([
      "0",
      "-1",
      "1.5",
      "abc",
      "1e2",
      "0x10",
      "",
      " ",
      "9007199254740992",
    ])("rejects invalid ID %j without service calls", async (id) => {
      const request = new Request("http://localhost/api/products/invalid", {
        method,
        ...(method === "PATCH"
          ? { body: JSON.stringify({ quantity: 0 }) }
          : {}),
      });
      const response = await handler(request, {
        params: Promise.resolve({ id }),
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: { code: "INVALID_INPUT", message: expect.any(String) },
      });
      expect(service.getById).not.toHaveBeenCalled();
      expect(service.update).not.toHaveBeenCalled();
      expect(service.softDelete).not.toHaveBeenCalled();
    });

    it("returns 404 when an existence read confirms absence", async () => {
      service.getById.mockResolvedValue(null);
      const request = new Request("http://localhost/api/products/42", {
        method,
        ...(method === "PATCH"
          ? { body: JSON.stringify({ quantity: 0 }) }
          : {}),
      });
      const response = await handler(request, {
        params: Promise.resolve({ id: "42" }),
      });
      expect(service.getById).toHaveBeenCalledExactlyOnceWith(42);
      expect(service.update).not.toHaveBeenCalled();
      expect(service.softDelete).not.toHaveBeenCalled();
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: { code: "PRODUCT_NOT_FOUND", message: "Product not found." },
      });
    });

    it.each([
      new Error("API request failed: 503"),
      new TypeError("fetch failed"),
      new Error("Internal configuration: fake-api-secret"),
    ])("sanitizes failures during lookup: %s", async (error) => {
      service.getById.mockRejectedValue(error);
      const request = new Request("http://localhost/api/products/42", {
        method,
        ...(method === "PATCH"
          ? { body: JSON.stringify({ quantity: 0 }) }
          : {}),
      });
      const response = await handler(request, {
        params: Promise.resolve({ id: "42" }),
      });
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: {
          code: "INTERNAL_ERROR",
          message: "Unable to complete the request.",
        },
      });
      expect(service.update).not.toHaveBeenCalled();
      expect(service.softDelete).not.toHaveBeenCalled();
    });
  },
);

describe("PATCH /api/products/[id]", () => {
  it.each<{ input: UpdateProductData; validated: UpdateProductData }>([
    { input: { name: "  M8 Nut  " }, validated: { name: "M8 Nut" } },
    { input: { price: 4.25 }, validated: { price: 4.25 } },
    { input: { quantity: 20 }, validated: { quantity: 20 } },
    { input: { quantity: 0 }, validated: { quantity: 0 } },
    { input: { is_active: true }, validated: { is_active: true } },
    {
      input: { image_urls: ["https://example.com/new.jpg"] },
      validated: { image_urls: ["https://example.com/new.jpg"] },
    },
    { input: { image_urls: [] }, validated: { image_urls: [] } },
  ])(
    "passes validated partial update $input and numeric ID",
    async ({ input, validated }) => {
      // Arrange
      service.getById.mockResolvedValue({ ...product, is_active: false });
      const updated = { ...product, ...validated };
      service.update.mockResolvedValue([updated]);
      const request = new Request("http://localhost/api/products/42", {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      // Act
      const response = await PATCH(request, {
        params: Promise.resolve({ id: "42" }),
      });
      // Assert
      expect(service.getById).toHaveBeenCalledExactlyOnceWith(42);
      expect(service.update).toHaveBeenCalledExactlyOnceWith(42, validated);
      expect(service.softDelete).not.toHaveBeenCalled();
      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(await response.json()).toEqual(updated);
    },
  );

  it.each([
    {},
    { name: " " },
    { price: -1 },
    { quantity: 0.5 },
    { quantity: -1 },
    { image_urls: ["invalid"] },
    { is_active: "true" },
    { id: 99, quantity: 0 },
    { unknown: true },
    null,
  ])("rejects invalid payload %j before any service call", async (input) => {
    const response = await PATCH(
      new Request("http://localhost/api/products/42", {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
      { params: Promise.resolve({ id: "42" }) },
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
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
    expect(service.getById).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
    expect(service.softDelete).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON without leaking its contents", async () => {
    const response = await PATCH(
      new Request("http://localhost/api/products/42", {
        method: "PATCH",
        body: '{"secret":"client-secret"',
      }),
      { params: Promise.resolve({ id: "42" }) },
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "INVALID_JSON",
        message: "Request body must contain valid JSON.",
      },
    });
    expect(service.getById).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
    expect(service.softDelete).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/products/[id]", () => {
  it("uses softDelete with a numeric ID and returns the inactive product", async () => {
    // Arrange
    const deleted = { ...product, is_active: false };
    service.getById.mockResolvedValue({ ...product });
    service.softDelete.mockResolvedValue([deleted]);
    // Act
    const response = await DELETE(
      new Request("http://localhost/api/products/42", { method: "DELETE" }),
      { params: Promise.resolve({ id: "42" }) },
    );
    // Assert
    expect(service.getById).toHaveBeenCalledExactlyOnceWith(42);
    expect(service.softDelete).toHaveBeenCalledExactlyOnceWith(42);
    expect(service.update).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual(deleted);
  });

  it("rejects a deletion response that still reports an active product", async () => {
    service.getById.mockResolvedValue({ ...product });
    service.softDelete.mockResolvedValue([{ ...product }]);
    const response = await DELETE(
      new Request("http://localhost/api/products/42", { method: "DELETE" }),
      { params: Promise.resolve({ id: "42" }) },
    );
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: {
        code: "UPSTREAM_RESPONSE_INVALID",
        message: "The product service returned an unexpected response.",
      },
    });
  });
});

describe.each(handlers.filter(({ method }) => method !== "GET"))(
  "$method mutation failures",
  ({ method, handler }) => {
    it.each([
      new Error("API request failed: 401"),
      new TypeError("fetch failed"),
      new Error("Internal failure: fake-api-secret", {
        cause: new Error("private details"),
      }),
    ])("sanitizes errors after the existence check: %s", async (error) => {
      service.getById.mockResolvedValue({ ...product });
      const mutation = method === "PATCH" ? service.update : service.softDelete;
      mutation.mockRejectedValue(error);
      const request = new Request("http://localhost/api/products/42", {
        method,
        ...(method === "PATCH"
          ? { body: JSON.stringify({ quantity: 0 }) }
          : {}),
      });
      const response = await handler(request, {
        params: Promise.resolve({ id: "42" }),
      });
      expect(mutation).toHaveBeenCalledTimes(1);
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: {
          code: "INTERNAL_ERROR",
          message: "Unable to complete the request.",
        },
      });
    });

    it.each([true, false])(
      "checks existence again for an empty mutation response (missing=%s)",
      async (missing) => {
        service.getById
          .mockResolvedValueOnce({ ...product })
          .mockResolvedValueOnce(missing ? null : { ...product });
        const mutation =
          method === "PATCH" ? service.update : service.softDelete;
        mutation.mockResolvedValue([]);
        const request = new Request("http://localhost/api/products/42", {
          method,
          ...(method === "PATCH"
            ? { body: JSON.stringify({ quantity: 0 }) }
            : {}),
        });
        const response = await handler(request, {
          params: Promise.resolve({ id: "42" }),
        });
        expect(service.getById).toHaveBeenCalledTimes(2);
        expect(service.getById).toHaveBeenNthCalledWith(2, 42);
        expect(mutation).toHaveBeenCalledTimes(1);
        expect(response.status).toBe(missing ? 404 : 502);
        expect(await response.json()).toEqual({
          error: missing
            ? { code: "PRODUCT_NOT_FOUND", message: "Product not found." }
            : {
                code: "UPSTREAM_RESPONSE_INVALID",
                message: "The product service returned an unexpected response.",
              },
        });
      },
    );

    it.each([null, [{ ...product, id: 99 }], [product, product]])(
      "rejects malformed or mismatched mutation response %j",
      async (result) => {
        service.getById.mockResolvedValue({ ...product });
        const mutation =
          method === "PATCH" ? service.update : service.softDelete;
        mutation.mockResolvedValue(result as unknown as Product[]);
        const request = new Request("http://localhost/api/products/42", {
          method,
          ...(method === "PATCH"
            ? { body: JSON.stringify({ quantity: 0 }) }
            : {}),
        });
        const response = await handler(request, {
          params: Promise.resolve({ id: "42" }),
        });
        expect(response.status).toBe(502);
        expect(await response.json()).toEqual({
          error: {
            code: "UPSTREAM_RESPONSE_INVALID",
            message: "The product service returned an unexpected response.",
          },
        });
      },
    );
  },
);
