"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";

// Unsplash resizes its own pictures, so those go straight to its servers at the
// right size. Anything else (our own uploads) uses Next's image optimiser.
const unsplashLoader = ({ src, width, quality }: ImageLoaderProps) =>
  `${src}?auto=format&fit=max&w=${width}&q=${quality ?? 70}`;

export function Photo({ src, alt, ...rest }: Omit<ImageProps, "src" | "loader"> & { src: string }) {
  const stock = src.startsWith("https://images.unsplash.com/");
  return <Image src={src} alt={alt} loader={stock ? unsplashLoader : undefined} {...rest} />;
}
