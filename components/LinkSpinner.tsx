"use client";

import { useLinkStatus } from "next/link";
import { Spinner } from "@/components/SubmitButton";

/** Shows a loader inside a <Link> while the next page is loading. */
export function LinkSpinner() {
  const { pending } = useLinkStatus();
  return pending ? <Spinner /> : null;
}
