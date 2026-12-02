import { Alert, Button } from "@mui/material";
import NextLink from "@/components/NextLink";
import PageHeading from "@/components/ui/PageHeading";
import EmptyState from "@/components/ui/EmptyState";
import Panel from "@/components/ui/Panel";
import ProductStatusBadge from "@/components/products/ProductStatus";
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import ProductService from "@/services/ProductService";
import { productIdSchema } from "@/schemas/product.schema";
import ProductForm from "@/components/product-form";
import ProductStatus from "@/components/product-status";
import RelativeDate from "@/components/RelativeDate";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
};

async function ProductDetails({ params, searchParams }: Props) {
  await connection();
  const { id: rawId } = await params;
  const parsed = productIdSchema.safeParse(
    /^\d+$/.test(rawId) ? Number(rawId) : NaN,
  );
  if (!parsed.success) notFound();
  let product;
  try {
    product = await ProductService.getById(parsed.data);
  } catch {
    return (
      <EmptyState
        title="Product unavailable"
        description="We couldn’t load this product. Please try again shortly."
        role="alert"
      >
        <Button
          component={NextLink}
          variant="outlined"
          href={`/products/${parsed.data}`}
        >
          Try again
        </Button>{" "}
        <Link
          href="/"
          className="text-[0.9375rem] font-semibold text-accent underline-offset-4 hover:underline"
        >
          Back to stock
        </Link>
      </EmptyState>
    );
  }
  if (!product) notFound();
  const { saved } = await searchParams;
  return (
    <>
      <Link
        className="text-[0.9375rem] font-semibold text-accent underline-offset-4 hover:underline"
        href="/"
      >
        Back to stock
      </Link>
      <PageHeading
        title={product.name}
        eyebrow={`PRODUCT #${product.id}`}
        action={<ProductStatusBadge isActive={product.is_active} />}
      />
      {saved === "1" && (
        <Alert severity="success" role="status" sx={{ mb: 3 }}>
          Product saved successfully.
        </Alert>
      )}
      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start gap-6 [@media(max-width:700px)]:grid-cols-1">
        <Panel>
          <h2 className="mb-2 text-[1.125rem] font-[650]">Product details</h2>
          <p className="text-[#536773]">Edit details and stock levels below.</p>
          <ProductForm
            product={product}
            key={`${product.id}-${product.updated_at}`}
          />
        </Panel>
        <aside className="grid gap-5">
          <Panel>
            <h2 className="mb-2 text-[1.125rem] font-[650]">Product images</h2>
            {product.image_urls.length ? (
              <ul className="mt-4 mb-0 list-none p-0 [&>li+li]:mt-[14px] [&_a]:font-semibold [&_a]:text-accent [&_span]:block [&_span]:text-[0.8125rem] [&_span]:font-normal [&_span]:[overflow-wrap:anywhere] [&_span]:underline">
                {product.image_urls.map((url, index) => (
                  <li key={`${index}-${url}`}>
                    {/^https?:\/\//i.test(url) ? (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        <Image
                          className="mb-2 block h-[200px] w-full rounded-lg bg-background object-contain"
                          src={url}
                          alt={`${product.name} — image ${index + 1}`}
                          width={480}
                          height={320}
                          unoptimized
                        />
                        Image {index + 1}
                        <span>{url}</span>
                      </a>
                    ) : (
                      <span>Unsupported image link</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[#536773]">
                No images added. Add image links in the product form.
              </p>
            )}
          </Panel>
          <Panel>
            <h2 className="mb-2 text-[1.125rem] font-[650]">Record details</h2>
            <dl>
              <dt className="mt-[14px] text-[0.8125rem] text-[#607680]">
                Product ID
              </dt>
              <dd className="text-[0.875rem] [overflow-wrap:anywhere]">
                {product.id}
              </dd>
              <dt className="mt-[14px] text-[0.8125rem] text-[#607680]">
                Created
              </dt>
              <dd className="text-[0.875rem] [overflow-wrap:anywhere]">
                <RelativeDate value={product.created_at} />
              </dd>
              <dt className="mt-[14px] text-[0.8125rem] text-[#607680]">
                Last updated
              </dt>
              <dd className="text-[0.875rem] [overflow-wrap:anywhere]">
                <RelativeDate value={product.updated_at} />
              </dd>
            </dl>
          </Panel>
          <Panel>
            <h2 className="mb-2 text-[1.125rem] font-[650]">
              {product.is_active
                ? "Deactivate product"
                : "Return to active stock"}
            </h2>
            <p className="text-[#536773]">
              {product.is_active
                ? "Keep the record, but remove it from active stock."
                : "Make this product available in active stock again."}
            </p>
            <ProductStatus
              id={product.id}
              active={product.is_active}
              key={`${product.id}-${product.is_active}`}
            />
          </Panel>
        </aside>
      </div>
    </>
  );
}

export default function ProductPage(props: Props) {
  return (
    <Suspense
      fallback={<EmptyState description="Loading product…" role="status" />}
    >
      <ProductDetails {...props} />
    </Suspense>
  );
}
