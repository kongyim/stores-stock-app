import ProductService from "@/services/ProductService";
import { createProductSchema } from "@/schemas/product.schema";
import { parseProductQuery } from "@/lib/product-query";
import {
  errorResponse,
  jsonResponse,
  productsResponse,
  readJson,
  singleProductResponse,
} from "@/lib/product-route";

export async function GET(request: Request): Promise<Response> {
  try {
    const filters = parseProductQuery(new URL(request.url).searchParams);
    return jsonResponse(productsResponse(await ProductService.getAll(filters)));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const data = createProductSchema.parse(await readJson(request));
    return jsonResponse(
      singleProductResponse(await ProductService.create(data)),
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
