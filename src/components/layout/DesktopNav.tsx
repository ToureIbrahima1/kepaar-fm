"use client";

import { usePathname } from "next/navigation";
import { NavList } from "./NavList";

/** Menu ordinateur avec le lien de la page courante mis en évidence. */
export function DesktopNav() {
  const pathname = usePathname();
  return <NavList pathname={pathname} layout="desktop" />;
}
