import ProductService from "@/services/ProductService";
import { productIdSchema, updateProductSchema } from "@/schemas/product.schema";
import { parseNumericQuery } from "@/lib/product-query";
import {
  RouteError,
  errorResponse,
  jsonResponse,
  productResponse,
  readJson,
  singleProductResponse,
  upstreamShapeError,
} from "@/lib/product-route";

type Context = { params: Promise<{ id: string }> };

async function requestId(context: Context): Promise<number> {
  const { id } = await context.params;
  if (!/^\d+$/.test(id))
    throw new RouteError(400, "INVALID_INPUT", "Invalid product ID.");
  return productIdSchema.parse(parseNumericQuery(id));
}

async function existingProduct(id: number) {
  const product = await ProductService.getById(id);
  if (product === null)
    throw new RouteError(404, "PRODUCT_NOT_FOUND", "Product not found.");
  return productResponse(product, id);
}

async function mutationProduct(result: unknown, id: number) {
  if (Array.isArray(result) && result.length === 0) {
    // An empty mutation result alone is not proof that the product is absent.
    await existingProduct(id);
    throw upstreamShapeError();
  }
  return singleProductResponse(result, id);
}

export async function GET(
  _request: Request,
  context: Context,
): Promise<Response> {
  try {
    return jsonResponse(await existingProduct(await requestId(context)));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: Context,
): Promise<Response> {
  try {
    const id = await requestId(context);
    const data = updateProductSchema.parse(await readJson(request));
    await existingProduct(id);
    return jsonResponse(
      await mutationProduct(await ProductService.update(id, data), id),
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  context: Context,
): Promise<Response> {
  try {
    const id = await requestId(context);
    await existingProduct(id);
    const product = await mutationProduct(
      await ProductService.softDelete(id),
      id,
    );
    if (product.is_active) throw upstreamShapeError();
    return jsonResponse(product);
  } catch (error) {
    return errorResponse(error);
  }
}
