import { z } from "zod";

export const productIdSchema = z.number().int().positive();

const nameSchema = z.string().trim().min(1);
const priceSchema = z.number().finite().nonnegative();
const quantitySchema = z.number().int().nonnegative();
const imageUrlsSchema = z.array(z.url({ protocol: /^https?$/ }));

export const createProductSchema = z.strictObject({
  name: nameSchema,
  price: priceSchema,
  quantity: quantitySchema.optional(),
  image_urls: imageUrlsSchema.optional(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .extend({ is_active: z.boolean().optional() })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Provide at least one editable field",
  });

const priceRangeSchema = z
  .tuple([priceSchema, priceSchema])
  .refine(([min, max]) => min <= max, "Minimum must not exceed maximum");
const quantityRangeSchema = z
  .tuple([quantitySchema, quantitySchema])
  .refine(([min, max]) => min <= max, "Minimum must not exceed maximum");

const dateValueSchema = z.union([
  z.iso.date(),
  z.iso.datetime({ offset: true }),
]);
const dateFilterSchema = z.string().refine((value) => {
  const bounds = value.split(",");
  if (
    bounds.length > 2 ||
    !bounds.every(
      (bound) =>
        dateValueSchema.safeParse(bound).success &&
        Number.isFinite(Date.parse(bound)),
    )
  ) {
    return false;
  }
  if (bounds.length === 1) return true;
  const difference = Date.parse(bounds[0]) - Date.parse(bounds[1]);
  if (difference !== 0) return difference < 0;
  // Date.parse truncates sub-millisecond precision; the API examples use microseconds.
  const minFraction = bounds[0].match(/\.(\d+)/)?.[1] ?? "";
  const maxFraction = bounds[1].match(/\.(\d+)/)?.[1] ?? "";
  const precision = Math.max(minFraction.length, maxFraction.length);
  return (
    minFraction.padEnd(precision, "0") <= maxFraction.padEnd(precision, "0")
  );
}, "Use a valid date or timezone-qualified ISO datetime, or an ordered pair separated by a comma");

export const productFiltersSchema = z.strictObject({
  id: productIdSchema.optional(),
  name: nameSchema.optional(),
  price: z.union([priceSchema, priceRangeSchema]).optional(),
  quantity: z.union([quantitySchema, quantityRangeSchema]).optional(),
  created_at: dateFilterSchema.optional(),
  updated_at: dateFilterSchema.optional(),
  is_active: z.enum(["true", "false", "both"]).optional(),
});
