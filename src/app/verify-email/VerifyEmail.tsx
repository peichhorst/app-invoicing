"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export default function VerifyEmail() {
  const params = useSearchParams();
  return <VerificationScreen key={params.toString()} params={params} />;
}

function VerificationScreen({ params }: { params: Pick<URLSearchParams, "get"> }) {

  const token = params.get("token");
  const address = params.get("email")?.trim() || "";
  const delivery = params.get("delivery");
  const [email, setEmail] = useState(address);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [requested, setRequested] = useState(false);
  const [invalidLink, setInvalidLink] = useState(false);

  const [confirmed, setConfirmed] = useState(false);
  const started = useRef(false);
  const confirming = Boolean(token) && !invalidLink;
  const checkInbox = requested || (!token && (delivery === "google" || (delivery === "sent" && Boolean(address))));
  const failed = delivery === "failed" && !requested;
  const title = confirmed ? "Email confirmed" : confirming ? (error ? "Confirmation interrupted" : "Confirming your email…") :
    checkInbox ? "Check your email" : failed ? "We couldn’t send your email" : "Get a verification link";

  const confirm = useCallback(async () => {
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/auth/email-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (response.ok) {
        setConfirmed(true);
        window.location.replace("/onboarding");
      } else {
        if (response.status === 400) setInvalidLink(true);
        const data = await response.json();
        setError(data.error || "Please try again.");
      }
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setPending(false);
    }
  }, [token]);

  useEffect(() => {
    function onVisible() {
      if (!token || started.current || document.visibilityState !== "visible") return;
      started.current = true;
      void confirm();
    }
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [confirm, token]);

  async function submit() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/email-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Please try again.");
        return;
      }
      setRequested(true);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto my-12 max-w-lg space-y-4 rounded-2xl border bg-white p-8">
      <h1 aria-live="polite" className="text-2xl font-semibold">{title}</h1>
      {error && <p role="alert">{error}</p>}
      {confirmed ? (
        <a href="/onboarding" className="btn-ui btn-ui-primary">Continue</a>
      ) : confirming ? (
        error && <button disabled={pending} onClick={confirm} className="btn-ui btn-ui-primary">Try again</button>
      ) : checkInbox ? (
        <>
          <p role="status" className="break-words">
            {requested
              ? "If this address needs verification, a link is on its way."
              : <>Open the link we sent {address ? <>to <strong>{address}</strong></> : "to your inbox"} to finish signing in.</>}
          </p>
          {delivery === "google" ? (
            <p className="text-sm">Need another link? Sign in with Google again.</p>
          ) : !requested && (
            <button type="button" disabled={pending} onClick={submit} className="text-sm underline">
              {pending ? "Sending…" : "Resend email"}
            </button>
          )}
        </>
      ) : (
        <form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="space-y-3">
          {address ? <p className="break-words">{address}</p> : (
            <label className="block">Email address
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)}
                className="mt-1 w-full rounded-lg border p-2" autoComplete="email" />
            </label>
          )}
          <button disabled={pending} className="btn-ui btn-ui-primary">
            {pending ? "Sending…" : failed ? "Try again" : "Send verification link"}
          </button>
        </form>
      )}
      {!confirmed && (!confirming || error) && <Link href="/login" className="block text-sm underline">Back to sign in</Link>}
    </main>
  );
}
