import { z } from "zod";
import type { Product } from "@/services/ProductService";

export class RouteError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function errorResponse(error: unknown): Response {
  if (error instanceof z.ZodError) {
    return jsonResponse(
      {
        error: {
          code: "INVALID_INPUT",
          message: "Invalid product input.",
          details: error.issues.map((issue) => ({
            path: issue.path,
            code: issue.code,
            message: "Invalid value.",
          })),
        },
      },
      400,
    );
  }
  if (error instanceof RouteError) {
    return jsonResponse(
      { error: { code: error.code, message: error.message } },
      error.status,
    );
  }
  // The shared client has no typed upstream errors; never inspect its messages.
  return jsonResponse(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to complete the request.",
      },
    },
    500,
  );
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new RouteError(
        400,
        "INVALID_JSON",
        "Request body must contain valid JSON.",
      );
    }
    throw error;
  }
}

// Validate and project documented response fields, without applying input transforms.
const responseProductSchema: z.ZodType<Product> = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  price: z.number(),
  quantity: z.number().int(),
  image_urls: z.array(z.string()),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export function upstreamShapeError(): RouteError {
  return new RouteError(
    502,
    "UPSTREAM_RESPONSE_INVALID",
    "The product service returned an unexpected response.",
  );
}

export function productResponse(value: unknown, expectedId?: number): Product {
  const result = responseProductSchema.safeParse(value);
  if (
    !result.success ||
    (expectedId !== undefined && result.data.id !== expectedId)
  ) {
    throw upstreamShapeError();
  }
  return result.data;
}

export function productsResponse(value: unknown): Product[] {
  if (!Array.isArray(value)) throw upstreamShapeError();
  return value.map((product) => productResponse(product));
}

export function singleProductResponse(
  value: unknown,
  expectedId?: number,
): Product {
  if (!Array.isArray(value) || value.length !== 1) throw upstreamShapeError();
  return productResponse(value[0], expectedId);
}
