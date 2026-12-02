import PageHeading from "@/components/ui/PageHeading";
import Panel from "@/components/ui/Panel";
import Link from "next/link";
import ProductForm from "@/components/product-form";

export default function NewProductPage() {
  return (
    <div className="mx-auto max-w-[740px]">
      <Link
        className="text-[0.9375rem] font-semibold text-accent underline-offset-4 hover:underline"
        href="/"
      >
        Back to stock
      </Link>
      <PageHeading
        title="Create product"
        eyebrow="NEW STOCK"
        description="Add the essentials now. You can update them later."
      />
      <Panel>
        <ProductForm />
      </Panel>
    </div>
  );
}
