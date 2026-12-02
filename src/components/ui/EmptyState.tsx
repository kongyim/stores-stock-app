import type { ReactNode } from "react";

type EmptyStateProps = {
  title?: string;
  description: string;
  eyebrow?: string;
  role?: "alert" | "status";
  children?: ReactNode;
};

export default function EmptyState({
  title,
  description,
  eyebrow,
  role,
  children,
}: EmptyStateProps) {
  return (
    <div className="px-6 py-[68px] text-center" role={role}>
      {eyebrow && (
        <p className="mt-3 mb-2 text-[0.75rem] font-bold tracking-[0.15em] text-accent">
          {eyebrow}
        </p>
      )}
      {title && <h1 className="text-[1.75rem] font-[650]">{title}</h1>}
      <p className="mt-3 mb-6 text-[#536773]">{description}</p>
      {children}
    </div>
  );
}
