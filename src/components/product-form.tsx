"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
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
  });
  const [imageLinks, setImageLinks] = useState(() =>
    (product?.image_urls.length ? product.image_urls : [""]).map((url, id) => ({
      id,
      url,
    })),
  );
  const nextImageId = useRef(imageLinks.length);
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
        <div
          className="image-links-editor"
          role="group"
          aria-labelledby="image-links-label"
          aria-describedby="image-help"
        >
          <p id="image-links-label" className="image-links-label">
            Image links <span className="muted">Optional</span>
          </p>
          <p id="image-help" className="help">
            Add HTTP or HTTPS image links. Remove all links to clear the product
            images.
          </p>
          {imageLinks.map((image, index) => (
            <div className="image-link-row" key={image.id}>
              <div className="image-link-field">
                <label htmlFor={`image-link-${image.id}`}>
                  Image {index + 1}
                </label>
                <input
                  id={`image-link-${image.id}`}
                  type="url"
                  value={image.url}
                  onChange={(event) =>
                    setImageLinks((links) =>
                      links.map((link) =>
                        link.id === image.id
                          ? { ...link, url: event.target.value }
                          : link,
                      ),
                    )
                  }
                  aria-invalid={Boolean(state.errors?.image_urls)}
                  aria-describedby={
                    state.errors?.image_urls ? "image_urls-error" : "image-help"
                  }
                  placeholder="https://example.com/product.jpg"
                />
              </div>
              <button
                type="button"
                className="button secondary"
                aria-label={`Remove image ${index + 1}`}
                onClick={() =>
                  setImageLinks((links) =>
                    links.filter((link) => link.id !== image.id),
                  )
                }
              >
                Remove
              </button>
            </div>
          ))}
          <input
            type="hidden"
            name="image_urls"
            value={imageLinks.map((image) => image.url).join("\n")}
          />
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              const id = nextImageId.current++;
              setImageLinks((links) => [...links, { id, url: "" }]);
            }}
          >
            + Add image link
          </button>
        </div>
        {error("image_urls")}
      </fieldset>
      <div className="form-actions">
        <Link className="button secondary" href="/">
          Cancel
        </Link>
        <button className="button primary" disabled={pending}>
          {pending ? "Saving…" : product ? "Save changes" : "Create product"}
        </button>
      </div>
    </form>
  );
}
