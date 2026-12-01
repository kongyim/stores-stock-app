"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProduct, type ProductActionState } from "@/app/products/actions";
import type { Product } from "@/services/ProductService";

export default function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(
    saveProduct.bind(null, product?.id ?? null),
    {} as ProductActionState,
  );
  const [values, setValues] = useState({
    name: product?.name ?? "",
    price: product ? String(product.price) : "",
    quantity: product ? String(product.quantity) : "0",
    image_urls: product?.image_urls.join("\n") ?? "",
  });
  function error(field: string) {
    return state.errors?.[field]?.length ? (
      <span className="field-error" id={`${field}-error`}>
        {state.errors[field]?.join(" ")}
      </span>
    ) : null;
  }
  return (
    <form action={action} className="product-form">
      {state.message && (
        <p className="notice error" role="alert">
          {state.message}
        </p>
      )}
      <fieldset disabled={pending}>
        <label htmlFor="name">
          Product name <span className="required">Required</span>
        </label>
        <input
          id="name"
          name="name"
          required
          value={values.name}
          onChange={(e) => setValues({ ...values, name: e.target.value })}
          aria-invalid={Boolean(state.errors?.name)}
          aria-describedby="name-error"
          placeholder="e.g. M6 stainless steel screws"
        />
        {error("name")}
        <div className="form-grid">
          <div>
            <label htmlFor="price">
              Unit price <span className="required">Required</span>
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min="0"
              step="any"
              required
              value={values.price}
              onChange={(e) => setValues({ ...values, price: e.target.value })}
              aria-invalid={Boolean(state.errors?.price)}
              aria-describedby="price-error"
              placeholder="0.00"
            />
            {error("price")}
          </div>
          <div>
            <label htmlFor="quantity">Stock quantity</label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              min="0"
              step="1"
              value={values.quantity}
              onChange={(e) =>
                setValues({ ...values, quantity: e.target.value })
              }
              aria-invalid={Boolean(state.errors?.quantity)}
              aria-describedby="quantity-error"
            />
            {error("quantity")}
          </div>
        </div>
        <label htmlFor="image_urls">
          Image links <span className="muted">Optional</span>
        </label>
        <textarea
          id="image_urls"
          name="image_urls"
          rows={4}
          value={values.image_urls}
          onChange={(e) => setValues({ ...values, image_urls: e.target.value })}
          aria-invalid={Boolean(state.errors?.image_urls)}
          aria-describedby="image-help image_urls-error"
          placeholder="https://example.com/product.jpg"
        />
        <p id="image-help" className="help">
          One HTTP or HTTPS link per line. Leave empty to remove images.
        </p>
        {error("image_urls")}
      </fieldset>
      <div className="form-actions">
        <Link
          className="button secondary"
          href={product ? `/products/${product.id}` : "/"}
        >
          Cancel
        </Link>
        <button className="button primary" disabled={pending}>
          {pending ? "Saving…" : product ? "Save changes" : "Create product"}
        </button>
      </div>
    </form>
  );
}
