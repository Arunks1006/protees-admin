"use client";

import { useState } from "react";
import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { Image01Icon } from "@hugeicons/core-free-icons";

export function ProductThumb({
  src,
  alt,
  sizes,
  className = "object-cover object-top mix-blend-multiply",
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  if (!src || failed) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-1 bg-paper text-ink/35">
        <HugeiconsIcon icon={Image01Icon} size={16} strokeWidth={1.6} />
      </div>
    );
  }

  const isUnoptimized =
    src.startsWith("data:") || src.startsWith("blob:") || /^https?:\/\//i.test(src);

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized={isUnoptimized}
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
