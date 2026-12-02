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
      <div className="empty-state" role="alert">
        <h1>Product unavailable</h1>
        <p>We couldn’t load this product. Please try again shortly.</p>
        <Link className="button secondary" href={`/products/${parsed.data}`}>
          Try again
        </Link>{" "}
        <Link href="/" className="text-link">
          Back to stock
        </Link>
      </div>
    );
  }
  if (!product) notFound();
  const { saved } = await searchParams;
  return (
    <>
      <Link className="text-link" href="/">
        Back to stock
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">PRODUCT #{product.id}</p>
          <h1>{product.name}</h1>
        </div>
        <span className={`badge ${product.is_active ? "active" : "inactive"}`}>
          {product.is_active ? "Active" : "Inactive"}
        </span>
      </div>
      {saved === "1" && (
        <p className="notice success" role="status">
          Product saved successfully.
        </p>
      )}
      <div className="detail-grid">
        <section className="panel form-panel">
          <h2>Product details</h2>
          <p className="muted">Edit details and stock levels below.</p>
          <ProductForm
            product={product}
            key={`${product.id}-${product.updated_at}`}
          />
        </section>
        <aside className="detail-aside">
          <section className="panel form-panel">
            <h2>Product images</h2>
            {product.image_urls.length ? (
              <ul className="image-links">
                {product.image_urls.map((url, index) => (
                  <li key={`${index}-${url}`}>
                    {/^https?:\/\//i.test(url) ? (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        <Image
                          className="product-image-preview"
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
              <p className="muted">
                No images added. Add image links in the product form.
              </p>
            )}
          </section>
          <section className="panel form-panel">
            <h2>Record details</h2>
            <dl>
              <dt>Product ID</dt>
              <dd>{product.id}</dd>
              <dt>Created</dt>
              <dd>
                <RelativeDate value={product.created_at} />
              </dd>
              <dt>Last updated</dt>
              <dd>
                <RelativeDate value={product.updated_at} />
              </dd>
            </dl>
          </section>
          <section className="panel form-panel">
            <h2>
              {product.is_active
                ? "Deactivate product"
                : "Return to active stock"}
            </h2>
            <p className="muted">
              {product.is_active
                ? "Keep the record, but remove it from active stock."
                : "Make this product available in active stock again."}
            </p>
            <ProductStatus
              id={product.id}
              active={product.is_active}
              key={`${product.id}-${product.is_active}`}
            />
          </section>
        </aside>
      </div>
    </>
  );
}

export default function ProductPage(props: Props) {
  return (
    <Suspense
      fallback={
        <p className="empty-state" role="status">
          Loading product…
        </p>
      }
    >
      <ProductDetails {...props} />
    </Suspense>
  );
}
