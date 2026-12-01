"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import ProductService from "@/services/ProductService";
import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
} from "@/schemas/product.schema";

export type ProductActionState = {
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

function numberField(value: FormDataEntryValue | null): number {
  return typeof value === "string" && /^\d+(?:\.\d+)?$/.test(value.trim())
    ? Number(value.trim())
    : NaN;
}

export async function saveProduct(
  id: number | null,
  _previous: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  if (id !== null && !productIdSchema.safeParse(id).success) {
    return { message: "Invalid product ID." };
  }
  const imageInput = formData.get("image_urls");
  const quantityInput = formData.get("quantity");
  const input = {
    name: formData.get("name"),
    price: numberField(formData.get("price")),
    quantity:
      quantityInput === "" || quantityInput === null
        ? undefined
        : numberField(quantityInput),
    image_urls:
      typeof imageInput === "string"
        ? imageInput
            .split(/\r?\n/)
            .map((url) => url.trim())
            .filter(Boolean)
        : imageInput === null
          ? undefined
          : imageInput,
  };
  const parsed = (
    id === null ? createProductSchema : updateProductSchema
  ).safeParse(input);
  if (!parsed.success) {
    return {
      message: "Check the highlighted fields.",
      errors: z.flattenError<z.infer<typeof updateProductSchema>>(parsed.error)
        .fieldErrors,
    };
  }

  let savedId: number;
  try {
    const products =
      id === null
        ? await ProductService.create(createProductSchema.parse(parsed.data))
        : await ProductService.update(id, parsed.data);
    if (
      !Array.isArray(products) ||
      products.length !== 1 ||
      !productIdSchema.safeParse(products[0]?.id).success ||
      (id !== null && products[0].id !== id)
    ) {
      return {
        message:
          "The save could not be confirmed. Check the product list before trying again.",
      };
    }
    savedId = products[0].id;
  } catch {
    return {
      message:
        "The save could not be confirmed. Check the product list before trying again.",
    };
  }
  revalidatePath("/");
  revalidatePath(`/products/${savedId}`);
  redirect(`/products/${savedId}?saved=1`);
}

export async function changeProductStatus(
  id: number,
  active: boolean,
  _previous: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  if (!productIdSchema.safeParse(id).success || typeof active !== "boolean") {
    return { message: "Invalid product selection." };
  }
  if (!active && formData.get("confirm") !== "yes") {
    return { message: "Confirm that you want to deactivate this product." };
  }
  try {
    const products = active
      ? await ProductService.reactivate(id)
      : await ProductService.softDelete(id);
    if (
      !Array.isArray(products) ||
      products.length !== 1 ||
      products[0]?.id !== id ||
      products[0]?.is_active !== active
    ) {
      return {
        message:
          "The change could not be confirmed. Refresh to check the current status.",
      };
    }
  } catch {
    return {
      message:
        "The change could not be confirmed. Refresh to check the current status.",
    };
  }
  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  redirect(active ? `/products/${id}?saved=1` : "/?status=false");
}
