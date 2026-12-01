import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty-state">
      <p className="eyebrow">NOT FOUND</p>
      <h1>Product not found</h1>
      <p>The product may no longer exist, or the link is incorrect.</p>
      <Link className="button primary" href="/">
        Back to stock
      </Link>
    </div>
  );
}
