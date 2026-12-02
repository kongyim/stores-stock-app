"use client";

import { Alert, Button, TextField } from "@mui/material";
import NextLink from "@/components/NextLink";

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
      <span
        className="mt-[6px] block text-[0.875rem] text-[#a52e35]"
        id={`${field}-error`}
      >
        {state.errors[field]?.join(" ")}
      </span>
    ) : null;
  }
  return (
    <form action={action} className="mt-5">
      {state.message && (
        <Alert severity="error" role="alert" sx={{ mb: 3 }}>
          {state.message}
        </Alert>
      )}
      <fieldset className="border-0 p-0" disabled={pending}>
        <TextField
          fullWidth
          size="small"
          disabled={pending}
          label="Product name"
          id="name"
          name="name"
          required
          value={values.name}
          onChange={(e) => setValues({ ...values, name: e.target.value })}
          error={Boolean(state.errors?.name)}
          helperText={state.errors?.name?.join(" ")}
          placeholder="e.g. M6 stainless steel screws"
        />

        <div className="my-[22px] grid grid-cols-2 gap-5 [@media(max-width:700px)]:grid-cols-1 [@media(max-width:700px)]:gap-[18px]">
          <div>
            <TextField
              fullWidth
              size="small"
              disabled={pending}
              label="Unit price"
              id="price"
              name="price"
              type="number"
              slotProps={{ htmlInput: { min: 0, step: "any" } }}
              required
              value={values.price}
              onChange={(e) => setValues({ ...values, price: e.target.value })}
              error={Boolean(state.errors?.price)}
              helperText={state.errors?.price?.join(" ")}
              placeholder="0.00"
            />
          </div>
          <div>
            <TextField
              fullWidth
              size="small"
              disabled={pending}
              label="Stock quantity"
              id="quantity"
              name="quantity"
              type="number"
              slotProps={{ htmlInput: { min: 0, step: 1 } }}
              value={values.quantity}
              onChange={(e) =>
                setValues({ ...values, quantity: e.target.value })
              }
              error={Boolean(state.errors?.quantity)}
              helperText={state.errors?.quantity?.join(" ")}
            />
          </div>
        </div>
        <div
          role="group"
          aria-labelledby="image-links-label"
          aria-describedby="image-help"
        >
          <p id="image-links-label" className="text-[0.875rem] font-semibold">
            Image links <span className="text-[#536773]">Optional</span>
          </p>
          <p
            id="image-help"
            className="mb-4 mt-2 text-[0.8125rem] text-[#607680]"
          >
            Add HTTP or HTTPS image links. Remove all links to clear the product
            images.
          </p>
          {imageLinks.map((image, index) => (
            <div
              className="mb-4 flex items-end gap-3 [@media(max-width:480px)]:flex-wrap"
              key={image.id}
            >
              <div className="min-w-0 flex-1 [@media(max-width:480px)]:basis-full">
                <TextField
                  fullWidth
                  size="small"
                  disabled={pending}
                  label={`Image ${index + 1}`}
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
                  error={Boolean(state.errors?.image_urls)}
                  slotProps={{
                    htmlInput: {
                      "aria-describedby": state.errors?.image_urls
                        ? "image_urls-error"
                        : "image-help",
                    },
                  }}
                  placeholder="https://example.com/product.jpg"
                />
              </div>
              <Button
                type="button"
                disabled={pending}
                variant="outlined"
                aria-label={`Remove image ${index + 1}`}
                onClick={() =>
                  setImageLinks((links) =>
                    links.filter((link) => link.id !== image.id),
                  )
                }
              >
                Remove
              </Button>
            </div>
          ))}
          <input
            type="hidden"
            name="image_urls"
            value={imageLinks.map((image) => image.url).join("\n")}
          />
          <Button
            type="button"
            disabled={pending}
            variant="outlined"
            onClick={() => {
              const id = nextImageId.current++;
              setImageLinks((links) => [...links, { id, url: "" }]);
            }}
          >
            + Add image link
          </Button>
        </div>
        {error("image_urls")}
      </fieldset>
      <div className="mt-7 flex justify-end gap-3 border-t border-[#e5ecee] pt-6 [@media(max-width:700px)]:[&>*]:flex-1">
        <Button component={NextLink} variant="outlined" href="/">
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={pending}>
          {pending ? "Saving…" : product ? "Save changes" : "Create product"}
        </Button>
      </div>
    </form>
  );
}
