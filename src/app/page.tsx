import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import ProductService, { type Product } from "@/services/ProductService";
import { productFiltersSchema } from "@/schemas/product.schema";

type Search = Promise<{ name?: string | string[]; status?: string | string[] }>;

async function StockList({ searchParams }: { searchParams: Search }) {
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
    } catch {
      failed = true;
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">STORES DEPARTMENT</p>
          <h1>Stock room</h1>
          <p className="muted">
            Find what you need. Keep your stock up to date.
          </p>
        </div>
        <Link className="button primary" href="/products/new">
          + New product
        </Link>
      </div>
      <form className="toolbar" action="/">
        <div className="search-field">
          <label htmlFor="search">Search products</label>
          <input
            id="search"
            name="name"
            type="search"
            defaultValue={name}
            placeholder="Search by product name…"
          />
        </div>
        <div>
          <label htmlFor="status">Show</label>
          <select id="status" name="status" defaultValue={status}>
            <option value="true">Active products</option>
            <option value="false">Inactive products</option>
            <option value="both">All products</option>
          </select>
        </div>
        <button className="button primary">Apply</button>
        <Link className="text-link" href="/">
          Clear
        </Link>
      </form>
      {!filters.success ? (
        <p className="notice error" role="alert">
          Invalid filters. <Link href="/">Reset the search</Link>.
        </p>
      ) : failed ? (
        <div className="empty-state" role="alert">
          <h2>Stock is temporarily unavailable</h2>
          <p>We couldn’t load products. Please try again shortly.</p>
          <Link className="button secondary" href="/">
            Try again
          </Link>
        </div>
      ) : (
        <section className="panel">
          <div className="panel-heading">
            <h2>
              {status === "false"
                ? "Inactive stock"
                : status === "both"
                  ? "All stock"
                  : "Active stock"}
            </h2>
            <span className="count">{products.length} products</span>
          </div>
          {products.length === 0 ? (
            <div className="empty-state">
              <h3>{name ? "No matching products" : "No products here yet"}</h3>
              <p>
                {name
                  ? "Try a different name or change the status filter."
                  : "Create a product to start managing your stock."}
              </p>
              <Link
                href={name ? "/" : "/products/new"}
                className="button secondary"
              >
                {name ? "Clear search" : "Add a product"}
              </Link>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Unit price</th>
                    <th>In stock</th>
                    <th>Status</th>
                    <th>
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <Link
                          className="product-name"
                          href={`/products/${product.id}`}
                        >
                          {product.name}
                        </Link>
                        <span className="product-id">#{product.id}</span>
                      </td>
                      <td>
                        {product.price.toLocaleString("en-GB", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 6,
                        })}
                      </td>
                      <td>
                        <span
                          className={
                            product.quantity === 0
                              ? "zero-stock"
                              : "stock-number"
                          }
                        >
                          {product.quantity}
                        </span>
                        {product.quantity === 0 && (
                          <span className="product-id">Out of stock</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${product.is_active ? "active" : "inactive"}`}
                        >
                          {product.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="text-link"
                          href={`/products/${product.id}`}
                          aria-label={`View ${product.name}`}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <p className="footnote">
        Unit prices are shown as recorded. No currency is specified by the stock
        API.
      </p>
    </>
  );
}

export default function Home({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense
      fallback={
        <p className="empty-state" role="status">
          Loading stock…
        </p>
      }
    >
      <StockList searchParams={searchParams} />
    </Suspense>
  );
}
