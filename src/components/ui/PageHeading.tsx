import type { ReactNode } from "react";

type PageHeadingProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  action?: ReactNode;
};

export default function PageHeading({
  title,
  eyebrow,
  description,
  action,
}: PageHeadingProps) {
  return (
    <div className="mb-[30px] flex items-center justify-between gap-6 [@media(max-width:700px)]:flex-col [@media(max-width:700px)]:items-start [@media(max-width:700px)]:gap-[14px]">
      <div>
        {eyebrow && (
          <p className="mt-3 mb-2 text-[0.75rem] font-bold tracking-[0.15em] text-accent">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-[6px] mb-[10px] text-[clamp(1.8rem,4vw,2.5rem)] leading-[1.2] font-bold tracking-[-0.04em] [overflow-wrap:anywhere]">
          {title}
        </h1>
        {description && <p className="text-[#536773]">{description}</p>}
      </div>
      {action}
    </div>
  );
}
