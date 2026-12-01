import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import type {
  Product,
  CreateProductData,
  ProductFilters,
} from "@/services/ProductService";

function productId(product: Product): number {
  const id = product.id;
  if (typeof id === "number" && Number.isInteger(id)) {
    return id;
  }
  throw new Error("The test product response must contain an integer ID.");
}

it.skipIf(process.env.SURELOCK_LIVE_TESTS !== "1")(
  "creates, retrieves, searches, updates, soft deletes, filters and reactivates its own product, then cleans up",
  async () => {
    // Arrange: only the explicit integration config enables this live mutation test.
    const { default: ProductService } =
      await import("@/services/ProductService");
    const name = `Vitest-Surelock-${randomUUID()}`;
    const data: CreateProductData = {
      name,
      price: 3.95,
      quantity: 10,
    };
    const ownedIds = new Map<string, number>();
    const failures: unknown[] = [];
    let createAttempted = false;
    let createSucceeded = false;

    const findOwnProducts = async () => {
      const products = await ProductService.getAll({ name, is_active: "both" });
      // The API may return partial name matches. Never mutate those other records.
      return products.filter((product) => product.name === name);
    };
    const remember = (product: Product) => {
      if (product.name !== name) {
        throw new Error(
          "Refusing to mutate a product not owned by this test run.",
        );
      }
      const id = productId(product);
      ownedIds.set(String(id), id);
      return id;
    };

    try {
      // An unexpected name collision fails before any write is attempted.
      expect(await findOwnProducts()).toEqual([]);

      // Act and assert each lifecycle stage against the real API/client chain.
      createAttempted = true;
      const createResponse = await ProductService.create(data);
      createSucceeded = true;
      // Capture only exact-name matches before assertions or subsequent reads fail.
      for (const product of createResponse) {
        if (product.name === name) remember(product);
      }
      expect(createResponse).toHaveLength(1);
      expect(createResponse[0]).toMatchObject({ ...data, is_active: true });
      const createdId = productId(createResponse[0]!);

      const created = await findOwnProducts();
      // Remember ownership before assertions, so assertion failures still clean up.
      for (const product of created) remember(product);
      expect(created).toHaveLength(1);
      const id = remember(created[0]!);
      expect(id).toBe(createdId);

      expect(await ProductService.getById(id)).toMatchObject({
        name,
        price: 3.95,
        quantity: 10,
        is_active: true,
      });

      // Matching belongs to the API; exercise both cases without changing service code.
      for (const query of [name.toLowerCase(), name.toUpperCase()]) {
        expect(await ProductService.search(query)).toEqual(
          expect.arrayContaining([expect.objectContaining({ id, name })]),
        );
      }

      // Keep the UUID in the partial query, but omit the product-name prefix.
      const partialName = name.slice("Vitest-Surelock-".length);
      expect(await ProductService.search(partialName)).toEqual(
        expect.arrayContaining([expect.objectContaining({ id, name })]),
      );

      // These read-only checks can run together within the existing test timeout.
      // Scope by name to limit results, but identify our product by its ID.
      const numericFilters: { filters: ProductFilters; included: boolean }[] = [
        { filters: { price: 3 }, included: true },
        { filters: { price: 3.95 }, included: true },
        { filters: { price: 4 }, included: false },
        { filters: { quantity: 9 }, included: true },
        { filters: { quantity: 10 }, included: true },
        { filters: { quantity: 11 }, included: false },
        { filters: { price: [3, 5] }, included: true },
        { filters: { price: [3.95, 3.95] }, included: true },
        { filters: { price: [0, 3] }, included: false },
        { filters: { price: [4, 5] }, included: false },
        { filters: { quantity: [0, 20] }, included: true },
        { filters: { quantity: [10, 10] }, included: true },
        { filters: { quantity: [0, 9] }, included: false },
        { filters: { quantity: [11, 20] }, included: false },
      ];
      const filteredResults = await Promise.all(
        numericFilters.map(async ({ filters, included }) => ({
          filters,
          included,
          products: await ProductService.getAll({ name, ...filters }),
        })),
      );
      for (const { filters, included, products } of filteredResults) {
        expect(
          products.some((product) => product.id === id),
          `Expected product ${id} ${included ? "inside" : "outside"} filter ${JSON.stringify(filters)}`,
        ).toBe(included);
      }

      // Keep the name unchanged so response loss cannot break cleanup ownership.
      const image_urls = [
        "https://example.com/products/surelock-test-front.jpg",
        "https://example.com/products/surelock-test-back.jpg",
      ];
      await ProductService.update(id, { image_urls });
      expect(await ProductService.getById(id)).toMatchObject({
        id,
        name,
        image_urls,
      });

      await ProductService.update(id, { price: 4.25 });
      await ProductService.updateQuantity(id, 0);
      expect(await ProductService.getById(id)).toMatchObject({
        name,
        price: 4.25,
        quantity: 0,
        is_active: true,
      });

      await ProductService.softDelete(id);
      // getById must still retrieve inactive records.
      expect(await ProductService.getById(id)).toMatchObject({
        name,
        is_active: false,
      });

      const active = await ProductService.getAll({ name, is_active: "true" });
      const inactive = await ProductService.getAll({
        name,
        is_active: "false",
      });
      const both = await ProductService.getAll({ name, is_active: "both" });
      expect(active.some((product) => String(product.id) === String(id))).toBe(
        false,
      );
      expect(inactive).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id, name, is_active: false }),
        ]),
      );
      expect(both).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id, name, is_active: false }),
        ]),
      );
      expect(
        (await ProductService.search(name)).some(
          (product) => String(product.id) === String(id),
        ),
      ).toBe(false);

      await ProductService.reactivate(id);
      expect(await ProductService.getById(id)).toMatchObject({
        name,
        is_active: true,
      });
      expect(await ProductService.search(name)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id, name, is_active: true }),
        ]),
      );
      expect(
        (await ProductService.getAll({ name, is_active: "false" })).some(
          (product) => String(product.id) === String(id),
        ),
      ).toBe(false);
    } catch (error) {
      failures.push(error);
    } finally {
      if (createAttempted) {
        // Recover the ID even if POST committed but its response was lost/invalid.
        try {
          for (const product of await findOwnProducts()) remember(product);
          // A rejected POST may never have created a record. An empty recovery
          // read then needs no DELETE and must not invent a second failure.
          if (createSucceeded && ownedIds.size === 0) {
            throw new Error(
              `Cleanup could not locate test product ${name}; check this exact name manually.`,
            );
          }
        } catch (error) {
          failures.push(error);
        }
        // A failed lookup never prevents cleanup of IDs already proven to be ours.
        for (const id of ownedIds.values()) {
          try {
            await ProductService.softDelete(id);
            expect(await ProductService.getById(id)).toMatchObject({
              name,
              is_active: false,
            });
          } catch (error) {
            failures.push(
              new Error(`Cleanup failed for test product ${name}.`, {
                cause: error,
              }),
            );
          }
        }
      }
    }

    // Preserve both lifecycle and cleanup failures instead of hiding either one.
    if (failures.length > 0) {
      throw new AggregateError(
        failures,
        `Surelock lifecycle failed for ${name}.`,
      );
    }
  },
);
