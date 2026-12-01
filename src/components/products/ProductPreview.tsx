"use client";

import Image from "next/image";
import { useState } from "react";

type ProductPreviewProps = {
  name: string;
  imageUrls: string[];
};

export default function ProductPreview({
  name,
  imageUrls,
}: ProductPreviewProps) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const src = imageUrls.find((url) => {
    if (failedUrls.includes(url)) return false;
    try {
      return ["http:", "https:"].includes(new URL(url).protocol);
    } catch {
      return false;
    }
  });

  if (!src) return null;

  return (
    <Image
      key={src}
      src={src}
      alt={`${name} preview`}
      width={64}
      height={64}
      unoptimized
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedUrls((urls) => [...urls, src])}
      style={{
        width: 64,
        height: 64,
        objectFit: "contain",
        borderRadius: 8,
        flexShrink: 0,
        backgroundColor: "#f5f7f8",
      }}
    />
  );
}
