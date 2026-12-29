"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useShop } from "@/components/tenant/shop-context";
import { withShop } from "@/lib/shop-path";

export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const { slug } = useShop();
  return <NextLink href={typeof href === "string" ? withShop(slug, href) : href} {...props} />;
}
