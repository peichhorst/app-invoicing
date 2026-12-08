"use client";
import { useEffect } from "react";
/** Send only widget dimensions; the embedding script validates the exact origin and frame. */
export function BookingEmbedResize() {
  useEffect(() => {
    if (window.parent === window) return;
    const send = () =>
      window.parent.postMessage(
        {
          type: "clientwave:scheduling:resize",
          height: Math.ceil(document.documentElement.scrollHeight),
        },
        "*",
      );
    const observer = new ResizeObserver(send);
    observer.observe(document.body);
    send();
    return () => observer.disconnect();
  }, []);
  return null;
}
