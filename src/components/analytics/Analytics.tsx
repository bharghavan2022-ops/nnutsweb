"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, type ComponentProps } from "react";
import { track, type ConversionEvent, type EventParams } from "@/lib/analytics/events";
import { captureAttribution } from "@/lib/leads/client";

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;

/** GTM loader (only when configured) + first-touch attribution capture. GA4 is configured inside GTM. */
export function Analytics() {
  useEffect(() => captureAttribution(), []);
  if (!GTM_ID) return null;
  return (
    <Script id="gtm" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
    </Script>
  );
}

/** Fire a conversion event once when a page mounts (e.g. project_view). */
export function TrackOnMount({ event, params }: { event: ConversionEvent; params?: EventParams }) {
  useEffect(() => track(event, params), []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** A Link that fires a conversion event on click (e.g. solution_cta_click). */
export function TrackedLink({
  event,
  params,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { event: ConversionEvent; params?: EventParams }) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        track(event, params);
        onClick?.(e);
      }}
    />
  );
}
