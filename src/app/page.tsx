import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Alert, Container, Stack } from "@mui/material";

import ProductService, { type Product } from "@/services/ProductService";

import { productFiltersSchema } from "@/schemas/product.schema";

import ProductPageHeading from "@/components/products/ProductPageHeading";
import ProductFilters from "@/components/products/ProductFilters";
import ProductTable from "@/components/products/ProductTable";
import ProductListSkeleton from "@/components/products/ProductListSkeleton";
import ProductLoadError from "@/components/products/ProductLoadError";

type Search = Promise<{
  name?: string | string[];
  status?: string | string[];
}>;

type PageProps = {
  searchParams: Search;
};

async function StockList({ searchParams }: PageProps) {
  await connection();

  const query = await searchParams;

  const name = typeof query.name === "string" ? query.name.trim() : "";

  const status = typeof query.status === "string" ? query.status : "true";

  const filters = productFiltersSchema.safeParse({
    name: name || undefined,
    is_active: status,
  });

  let products: Product[] = [];
  let failed = false;

  if (filters.success) {
    try {
      products = await ProductService.getAll(filters.data);
    } catch (error) {
      console.error("Failed to load products:", error);
      failed = true;
    }
  }

  const retryParams = new URLSearchParams({ status });

  if (name) {
    retryParams.set("name", name);
  }

  return (
    <Stack spacing={3}>
      <ProductPageHeading />

      <ProductFilters
        key={JSON.stringify([name, status])}
        name={name}
        status={["true", "false", "both"].includes(status) ? status : "true"}
      />

      {!filters.success ? (
        <Alert severity="error">
          Invalid filters. <Link href="/">Reset the search</Link>.
        </Alert>
      ) : failed ? (
        <ProductLoadError retryHref={`/?${retryParams}`} />
      ) : (
        <ProductTable products={products} name={name} status={status} />
      )}
    </Stack>
  );
}

export default function Home({ searchParams }: PageProps) {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Suspense fallback={<ProductListSkeleton />}>
        <StockList searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
