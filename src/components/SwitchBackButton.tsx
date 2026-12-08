"use client";

import { useTransition } from "react";

export function SwitchBackButton({ email, className }: { email?: string | null; className?: string }) {
  const [pending, startTransition] = useTransition();
  if (!email) return null;

  function switchBack() {
    startTransition(async () => {
      try {
        const response = await fetch("/api/auth/impersonate/switch-back", { method: "POST" });
        if (!response.ok) {
          const data = await response.json().catch(() => null);
          alert(data?.error || "Could not switch back. Please try again.");
          return;
        }
        window.location.replace("/dashboard");
      } catch {
        alert("Could not connect. Please try again.");
      }
    });
  }

  return (
    <button type="button" aria-label={`Switch back to ${email}`} className={className} onClick={switchBack} disabled={pending}>
      <span className="block">{pending ? "Switching…" : "Switch back"}</span>
      <span className="block break-all text-xs font-normal normal-case tracking-normal">Return to {email}</span>
    </button>
  );
}
