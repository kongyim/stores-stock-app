import Link from "next/link";
import ProductForm from "@/components/product-form";

export default function NewProductPage() {
  return (
    <div className="narrow-page">
      <Link className="text-link" href="/">
        Back to stock
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">NEW STOCK</p>
          <h1>Create product</h1>
          <p className="muted">
            Add the essentials now. You can update them later.
          </p>
        </div>
      </div>
      <section className="panel form-panel">
        <ProductForm />
      </section>
    </div>
  );
}
