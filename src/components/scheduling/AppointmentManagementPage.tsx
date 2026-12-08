"use client";
import { useEffect, useState } from "react";
import { BookingEmbedResize } from "./BookingEmbedResize";
import {
  schedulingFetch,
  schedulingInput,
  schedulingButton,
  type PublicBooking,
  type Slot,
} from "./types";
const statusLabels: Record<string, string> = {
  CONFIRMED: "Appointment confirmed",
  PAYMENT_PENDING: "Complete payment to confirm",
  PAYMENT_REVIEW: "Payment received · staff review required",
  PAYMENT_EXPIRED: "Reservation expired",
  CANCELLED: "Appointment cancelled",
  CANCELED: "Appointment cancelled",
  COMPLETED: "Appointment completed",
  NO_SHOW: "Appointment marked as no-show",
};
/** Customer management links are bearer credentials; no identifying details are placed in browser storage. */
export default function AppointmentManagementPage({
  token,
}: {
  token: string;
}) {
  const [booking, setBooking] = useState<PublicBooking | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [rescheduling, setRescheduling] = useState(false),
    [day, setDay] = useState(""),
    [slots, setSlots] = useState<Slot[]>([]),
    [loadingSlots, setLoadingSlots] = useState(false),
    [cancel, setCancel] = useState(false);
  const url = `/api/team-scheduling/manage/${encodeURIComponent(token)}`;
  useEffect(() => {
    let stopped = false;
    const load = async () => {
      try {
        const data = await schedulingFetch<{ booking: PublicBooking }>(url);
        if (!stopped) {
          setBooking(data.booking);
          setError("");
        }
      } catch (e) {
        if (!stopped)
          setError(
            e instanceof Error ? e.message : "Unable to load appointment.",
          );
      }
    };
    void load();
    const timer = setInterval(load, 10000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [url]);
  useEffect(() => {
    if (!day || !rescheduling) return;
    const controller = new AbortController();
    setLoadingSlots(true);
    schedulingFetch<{ slots: Slot[] }>(`${url}?day=${day}`, {
      signal: controller.signal,
    })
      .then((data) => setSlots(data.slots))
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSlots(false);
      });
    return () => controller.abort();
  }, [url, day, rescheduling]);
  async function change(action: string, startTime?: string) {
    if (!booking) return;
    setBusy(true);
    setError("");
    try {
      const data = await schedulingFetch<PublicBooking>(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, startTime, version: booking.version }),
      });
      setBooking(data);
      setRescheduling(false);
      setCancel(false);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to update appointment.",
      );
    } finally {
      setBusy(false);
    }
  }
  const format = (value: string) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: booking?.timezone ?? "UTC",
      dateStyle: "full",
      timeStyle: "short",
    }).format(new Date(value));
  const active =
    booking &&
    ["CONFIRMED", "PAYMENT_PENDING", "PAYMENT_REVIEW"].includes(
      booking.status,
    ) &&
    new Date(booking.startTime) > new Date();
  return (
    <main className="min-h-screen bg-slate-50 p-4 py-10 text-slate-900">
      <BookingEmbedResize />
      <div className="mx-auto max-w-xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Your appointment
        </p>
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800"
          >
            {error}
          </p>
        )}
        {!booking && !error && <p role="status">Loading appointment…</p>}
        {booking && (
          <>
            <h1 className="text-2xl font-semibold">
              {statusLabels[booking.status] ?? booking.status}
            </h1>
            <h2 className="text-lg">{booking.name}</h2>
            <p>{format(booking.startTime)}</p>
            <p className="text-sm text-slate-500">
              {booking.timezone} · {booking.hosts.map((h) => h.name).join(", ")}
            </p>
            {booking.location && <p className="text-sm">{booking.location}</p>}
            <p className="text-sm">
              For {booking.clientName} · {booking.clientEmail}
            </p>
            {booking.status === "PAYMENT_PENDING" && booking.checkoutUrl && (
              <div className="space-y-3 rounded-xl bg-amber-50 p-4">
                <p className="text-sm">
                  Your time is reserved until{" "}
                  {booking.paymentExpiresAt
                    ? format(booking.paymentExpiresAt)
                    : "checkout expires"}
                  . Your appointment is confirmed only after payment is
                  verified.
                </p>
                <a
                  className={schedulingButton}
                  href={booking.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Continue to secure payment
                </a>
                <p className="text-xs text-slate-600">
                  Keep this page open. Your confirmation appears here after
                  payment.
                </p>
              </div>
            )}
            {booking.status==='PAYMENT_PENDING'&&booking.invoiceStatus==='PAID'&&<p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm">Payment received. Confirming your appointment with the meeting hosts…</p>}
            {booking.status === "PAYMENT_REVIEW" && (
              <p className="rounded-xl bg-amber-50 p-3 text-sm">
                Your payment needs staff attention before a time can be
                confirmed. Contact the business to arrange another time or a
                refund.
              </p>
            )}
            {booking.priceCents > 0 && (
              <p className="text-xs text-slate-500">
                Cancelling an appointment does not automatically refund a
                payment. Contact the business about its refund policy.
              </p>
            )}
            {active && (
              <div className="flex flex-wrap gap-3 border-t pt-4">
                {["CONFIRMED", "PAYMENT_REVIEW"].includes(booking.status) && (
                  <button
                    className={schedulingButton}
                    disabled={busy}
                    onClick={() => {
                      setRescheduling((v) => !v);
                      setCancel(false);
                    }}
                  >
                    Reschedule
                  </button>
                )}
                <button
                  className="rounded-xl border border-rose-200 px-4 py-2 text-sm text-rose-700"
                  disabled={busy}
                  onClick={() => {
                    setCancel(true);
                    setRescheduling(false);
                  }}
                >
                  Cancel appointment
                </button>
              </div>
            )}
            {cancel && (
              <div className="space-y-3 rounded-xl border border-rose-200 p-4">
                <p className="text-sm">
                  Cancel this appointment and release its time?
                </p>
                <button
                  className={schedulingButton}
                  disabled={busy}
                  onClick={() => change("CANCEL")}
                >
                  {busy ? "Cancelling…" : "Confirm cancellation"}
                </button>{" "}
                <button
                  className="text-sm underline"
                  onClick={() => setCancel(false)}
                >
                  Keep appointment
                </button>
              </div>
            )}
            {rescheduling && (
              <div className="space-y-3">
                <label className="block text-sm">
                  New date ({booking.timezone})
                  <input
                    className={schedulingInput}
                    type="date"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                  />
                </label>
                {loadingSlots ? (
                  <p role="status">Checking every host…</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {slots.map((slot) => (
                      <button
                        key={slot.startTime}
                        className="rounded-xl border p-2 text-sm"
                        disabled={busy}
                        onClick={() => change("RESCHEDULE", slot.startTime)}
                      >
                        {format(slot.startTime)}
                      </button>
                    ))}
                    {day && !slots.length && (
                      <p className="col-span-2 text-sm text-slate-500">
                        No available times. Choose another date.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
