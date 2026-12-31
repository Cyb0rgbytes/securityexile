"use client";

import { useEffect } from "react";
import { startWhenIdle } from "@/lib/observe/idle";

/** Cookieless page counts and error reports, after the page is idle (docs/INTEGRATIONS.md). */
export function Observe() {
  useEffect(startWhenIdle, []);
  return null;
}
