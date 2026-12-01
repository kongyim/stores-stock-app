import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Alert, Container, Stack } from "@mui/material";

import ProductService, { type Product } from "@/services/ProductService";

import { parseStockFilters } from "@/lib/stock-filters";

import ProductPageHeading from "@/components/products/ProductPageHeading";
import ProductFilters from "@/components/products/ProductFilters";
import ProductTable from "@/components/products/ProductTable";
import ProductListSkeleton from "@/components/products/ProductListSkeleton";
import ProductLoadError from "@/components/products/ProductLoadError";

type Search = Promise<Record<string, string | string[] | undefined>>;

type PageProps = {
  searchParams: Search;
};

async function StockList({ searchParams }: PageProps) {
  await connection();

  const query = await searchParams;

  const { values, result: filters } = parseStockFilters(query);
  const { name, status } = values;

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

  const retryParams = new URLSearchParams(
    Object.entries(values).filter(([, value]) => value !== ""),
  );

  return (
    <Stack spacing={3}>
      <ProductPageHeading />

      <ProductFilters key={JSON.stringify(values)} values={values} />

      {!filters.success ? (
        <Alert severity="error">
          Check the filter values: use non-negative numbers, ordered ranges and
          valid dates. <Link href="/">Reset the search</Link>.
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
