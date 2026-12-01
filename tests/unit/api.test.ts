import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockFetch = vi.fn<typeof fetch>();

describe("apiRequest", () => {
  let apiRequest: typeof import("@/lib/api").apiRequest;

  beforeEach(async () => {
    vi.resetModules();
    mockFetch.mockReset();

    vi.stubEnv("SURELOCK_API_BASE_URL", "https://example.com/api");

    vi.stubEnv("SURELOCK_API_KEY", "test-api-key");

    vi.stubGlobal("fetch", mockFetch);

    ({ apiRequest } = await import("@/lib/api"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("should construct the correct API URL", async () => {
    // Arrange
    mockFetch.mockResolvedValue(Response.json([]));

    // Act
    await apiRequest("/products");

    // Assert
    expect(mockFetch).toHaveBeenCalledWith(
      "https://example.com/api/products",
      expect.any(Object),
    );
  });

  it("should include the Bearer token", async () => {
    // Arrange
    mockFetch.mockResolvedValue(Response.json([]));

    // Act
    await apiRequest("/products");

    // Assert
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const requestOptions = mockFetch.mock.calls[0]?.[1];
    // Read header values through the Headers API, not plain-object properties.
    const headers = new Headers(requestOptions?.headers);
    expect(headers.get("Authorization")).toBe("Bearer test-api-key");
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])(
    "should forward %s request options",
    async (method) => {
      // Arrange
      const data = {
        name: "Test Product",
        price: 12.5,
      };

      mockFetch.mockResolvedValue(Response.json([data], { status: 201 }));

      // Act
      await apiRequest("/products", {
        method,
        body: JSON.stringify(data),
      });

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        "https://example.com/api/products",
        expect.objectContaining({
          method,
          body: JSON.stringify(data),
        }),
      );
    },
  );

  it("should return the parsed JSON response", async () => {
    // Arrange
    const data = {
      name: "Test Product",
      price: 12.5,
    };

    mockFetch.mockResolvedValue(Response.json([data]));

    // Act
    const result = await apiRequest("/products");

    // Assert
    expect(result).toEqual([data]);
  });
  it.each([400, 401, 403, 404, 500, 503])(
    "should throw when the API returns %i",
    async (status) => {
      // Arrange
      mockFetch.mockResolvedValue(new Response(null, { status }));

      // Act & Assert
      await expect(apiRequest("/products")).rejects.toThrow(
        `API request failed: ${status}`,
      );
    },
  );
  it("should propagate network errors", async () => {
    // Arrange
    const networkError = new TypeError("Network error");
    mockFetch.mockRejectedValue(networkError);

    // Act & Assert
    await expect(apiRequest("/products")).rejects.toBe(networkError);
  });
  it.each([
    ["https://normalisation.example.test/v2", "products"],
    ["https://normalisation.example.test/v2/", "products"],
    ["https://normalisation.example.test/v2", "/products"],
    ["https://normalisation.example.test/v2/", "/products"],
  ])("should normalise URL: %s + %s", async (baseUrl, endpoint) => {
    // Arrange
    vi.stubEnv("SURELOCK_API_BASE_URL", baseUrl);
    // api.ts captures environment variables when the module is imported.
    vi.resetModules();
    ({ apiRequest } = await import("@/lib/api"));
    mockFetch.mockResolvedValue(Response.json([]));

    // Act
    await apiRequest(endpoint);

    // Assert
    expect(mockFetch).toHaveBeenCalledWith(
      "https://normalisation.example.test/v2/products",
      expect.any(Object),
    );
  });

  it.each(["SURELOCK_API_BASE_URL", "SURELOCK_API_KEY"])(
    "should throw when %s is missing",
    async (envKey) => {
      // Arrange
      vi.stubEnv(envKey, undefined);
      vi.resetModules();
      const { apiRequest } = await import("@/lib/api");
      mockFetch.mockResolvedValue(Response.json([]));

      // Act & Assert
      await expect(apiRequest("/products")).rejects.toThrow(
        "Missing API configuration",
      );

      // Assert fetch was not called
      expect(mockFetch).not.toHaveBeenCalled();
    },
  );

  it("should preserve custom headers", async () => {
    // Arrange
    mockFetch.mockResolvedValue(Response.json([]));

    // Act
    await apiRequest("/products", {
      headers: {
        "X-Custom-Header": "custom-value",
      },
    });

    // Assert
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const requestOptions = mockFetch.mock.calls[0]?.[1];
    const headers = new Headers(requestOptions?.headers);

    expect(headers.get("X-Custom-Header")).toBe("custom-value");
    expect(headers.get("Authorization")).toBe("Bearer test-api-key");
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("should disable response caching", async () => {
    // Arrange
    mockFetch.mockResolvedValue(Response.json([]));

    // Act
    await apiRequest("/products");

    // Assert
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const requestOptions = mockFetch.mock.calls[0]?.[1];
    expect(requestOptions?.cache).toBe("no-store");
  });

  it("should prevent callers from overriding the no-store cache policy", async () => {
    // Arrange
    mockFetch.mockResolvedValue(Response.json([]));

    // Act
    await apiRequest("/products", { cache: "force-cache" });

    // Assert
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0]?.[1]?.cache).toBe("no-store");
  });

  it("should default Content-Type to application/json without custom headers", async () => {
    // Arrange
    mockFetch.mockResolvedValue(Response.json([]));

    // Act
    await apiRequest("/products");

    // Assert
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const headers = new Headers(mockFetch.mock.calls[0]?.[1]?.headers);
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("should preserve an explicitly provided Content-Type", async () => {
    // Arrange
    mockFetch.mockResolvedValue(Response.json([]));

    // Act
    await apiRequest("/products", {
      headers: new Headers({ "content-type": "text/plain" }),
    });

    // Assert
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const headers = new Headers(mockFetch.mock.calls[0]?.[1]?.headers);
    expect(headers.get("Content-Type")).toBe("text/plain");
  });

  it.each(["Authorization", "authorization", "AUTHORIZATION"])(
    "should override a caller-supplied %s header with the configured token",
    async (headerName) => {
      // Arrange
      const suppliedHeaders = {
        [headerName]: "Bearer caller-token",
      };
      mockFetch.mockResolvedValue(Response.json([]));

      // Act
      await apiRequest("/products", { headers: suppliedHeaders });

      // Assert
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const headers = new Headers(mockFetch.mock.calls[0]?.[1]?.headers);
      expect(headers.get("Authorization")).toBe("Bearer test-api-key");
      expect(new Headers(suppliedHeaders).get("Authorization")).toBe(
        "Bearer caller-token",
      );
    },
  );

  it("should throw when the response contains invalid JSON", async () => {
    // Arrange
    mockFetch.mockResolvedValue(new Response("invalid json"));

    // Act & Assert
    await expect(apiRequest("/products")).rejects.toThrow(
      "Invalid JSON response",
    );
  });

  it("should preserve the original JSON parsing error as the cause", async () => {
    // Arrange
    const parsingError = new SyntaxError("Malformed JSON");
    const response = new Response("invalid json");
    vi.spyOn(response, "json").mockRejectedValue(parsingError);
    mockFetch.mockResolvedValue(response);

    // Act
    const error: unknown = await apiRequest("/products").catch(
      (error: unknown) => error,
    );

    // Assert
    if (!(error instanceof Error)) expect.fail("Expected a JSON parsing error");
    expect(error.message).toBe("Invalid JSON response");
    expect(error.cause).toBe(parsingError);
  });
});
