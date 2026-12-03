"use client";

import { usePathname } from "next/navigation";
import { MobileMenu } from "./MobileMenu";

/** Branche le menu mobile sur le chemin courant. */
export function MobileNav() {
  const pathname = usePathname();
  return <MobileMenu pathname={pathname} />;
}
