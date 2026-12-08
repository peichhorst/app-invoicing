"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Clock, Users, ArrowRight } from "lucide-react";
import { BookingEmbedResize } from "./BookingEmbedResize";
import {
  schedulingFetch,
  schedulingInput,
  schedulingButton,
  type PublicEvent,
  type Slot,
} from "./types";

/** Branded booking page with explicit host choice, intake and server-verified payment confirmation. */
export default function PublicBookingPage({ slug }: { slug: string }) {
  const [event, setEvent] = useState<PublicEvent | null>(null),
    [slots, setSlots] = useState<Slot[]>([]),
    [day, setDay] = useState(""),
    [hostId, setHostId] = useState(""),
    [selected, setSelected] = useState(""),
    [zone, setZone] = useState(""),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const [defaultDay,setDefaultDay]=useState("");
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({});
  const [requestKey, setRequestKey] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ ...(day?{day}:{}), ...(hostId ? { hostId } : {}) });
    schedulingFetch<{ event: PublicEvent; slots: Slot[]; day:string }>(
      `/api/team-scheduling/public/${encodeURIComponent(slug)}?${query}`,
      { signal: controller.signal },
    )
      .then((data) => {
        setZone(current=>current||Intl.DateTimeFormat().resolvedOptions().timeZone);
        setDefaultDay(data.day);
        setEvent(data.event);
        setSlots(data.slots);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [slug, day, hostId, retry]);
  const resetAvailability = () => { setLoading(true); setError(""); setSelected(""); };
  const format = (value: string) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: zone || event?.timezone || "UTC",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(value));
  const brand =
    event?.company.primaryColor &&
    /^#[0-9a-f]{6}$/i.test(event.company.primaryColor)
      ? event.company.primaryColor
      : "#0f172a";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!event || !selected || !requestKey) return;
    setSaving(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const result = await schedulingFetch<{ manageUrl: string }>(
        `/api/team-scheduling/public/${encodeURIComponent(slug)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requestKey,
            eventVersion: event.updatedAt,
            clientName: data.get("name"),
            clientEmail: data.get("email"),
            clientPhone: data.get("phone"),
            notes: data.get("notes"),
            startTime: selected,
            ...(hostId ? { hostId } : {}),
            answers,
          }),
        },
      );
      window.location.assign(result.manageUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to book.");
      setSaving(false);
    }
  }
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <BookingEmbedResize />
      <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="h-2" style={{ backgroundColor: brand }} />
        <div className="grid gap-8 p-6 md:grid-cols-[1fr_1.3fr] md:p-8">
          <header className="space-y-4">
            {event?.company.logoUrl && (
              <Image
                src={event.company.logoUrl}
                alt={event.company.name}
                width={192} height={48} unoptimized
                className="h-12 max-w-48 object-contain"
              />
            )}
            <p className="text-sm font-semibold text-slate-500">
              {event?.company.name ? `Book with ${event.company.name}` : "Book an appointment"}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              {event?.name ?? "Choose a time to meet"}
            </h1>
            {event && (
              <>
                <p className="whitespace-pre-wrap text-sm text-slate-600">
                  {event.description}
                </p>
                <p className="flex items-center gap-2 text-sm">
                  <Clock size={16} />
                  {event.duration} minutes
                </p>
                <p className="text-lg font-semibold">
                  {event.priceCents
                    ? new Intl.NumberFormat("en-US", {
                        style: "currency",
                        currency: "USD",
                      }).format(event.priceCents / 100)
                    : "Free appointment"}
                </p>
                {event.priceCents > 0 && (
                  <p className="text-xs text-slate-500">
                    Payment confirms your appointment. Your selected time is
                    held for 15 minutes during checkout.
                    {event.feePolicy === "client_pays"
                      ? " Card processing fees are shown before payment."
                      : ""}{" "}
                    Cancellation does not automatically issue a refund; contact
                    the business about its policy.
                  </p>
                )}
                {event.location && <p className="text-sm">{event.location}</p>}
                <p className="flex items-start gap-2 text-sm text-slate-600">
                  <Users size={16} />
                  {event.mode === "ROUND_ROBIN"
                    ? "An available team member will be assigned fairly."
                    : event.mode === "COLLECTIVE"
                      ? `Meeting with ${event.hosts.map((h) => h.name).join(", ")}. Times require every host to be available.`
                      : event.mode === "MEMBER"
                        ? (event.hosts.find(h => h.id === hostId)?.name || "Choose the team member you would like to meet.")
                        : event.hosts[0]?.name}
                </p>
              </>
            )}
          </header>
          <section className="space-y-5" aria-label="Book appointment">
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800"
              >
                {error}{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => {resetAvailability();setRetry((v) => v + 1);}}
                >
                  Retry availability
                </button>
              </div>
            )}
            {event?.mode === "MEMBER" && (
              <label className="block space-y-2 text-sm font-medium">
                Team member
                <select
                  aria-label="Team member"
                  className={schedulingInput}
                  value={hostId}
                  onChange={(e) => {resetAvailability();setHostId(e.target.value);}}
                  disabled={saving}
                >
                  <option value="">Choose a team member</option>
                  {event.hosts.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block space-y-2 text-sm font-medium">
              Date{" "}
              <span className="font-normal text-slate-500">
                ({event?.timezone ?? "booking time zone"})
              </span>
              <input
                type="date"
                aria-label="Appointment date"
                className={schedulingInput}
                value={day||defaultDay}
                  min={defaultDay}
                onChange={(e) => {
                  if (e.target.value) {resetAvailability();setDay(e.target.value);}
                }}
                disabled={saving}
              />
            </label>
            <label className="block space-y-2 text-sm font-medium">
              Show times in
              <select
                aria-label="Display time zone"
                className={schedulingInput}
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              >
                {[
                  ...new Set([zone, event?.timezone, "UTC"].filter(Boolean)),
                ].map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </label>
            {loading ? (
              <p role="status" className="text-sm text-slate-500">
                Checking availability…
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {slots.map((slot) => (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={saving}
                    aria-pressed={selected === slot.startTime}
                    onClick={() => {
                      setSelected(slot.startTime);
                      setRequestKey(crypto.randomUUID());
                    }}
                    className={`rounded-xl border px-3 py-3 text-sm ${selected === slot.startTime ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 hover:border-slate-700"}`}
                  >
                    {format(slot.startTime)}
                  </button>
                ))}
                {!slots.length && !error && (
                  <p className="col-span-full text-sm text-slate-500">
                    {event?.mode === "MEMBER" && !hostId
                      ? "Choose a team member to see available times."
                      : "No available times on this date. Please choose another date."}
                  </p>
                )}
              </div>
            )}
            {selected && event && (
              <form
                onSubmit={submit}
                className="space-y-4 border-t border-slate-200 pt-5"
              >
                <h2 className="font-semibold">Your details</h2>
                <label className="block text-sm">
                  Name
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={200}
                    className={schedulingInput}
                  />
                </label>
                <label className="block text-sm">
                  Email
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    className={schedulingInput}
                  />
                </label>
                <label className="block text-sm">
                  Phone (optional)
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={50}
                    className={schedulingInput}
                  />
                </label>
                {event.intakeQuestions.map((q) => (
                  <label key={q.id} className="block space-y-1 text-sm">
                    {q.type === "CHECKBOX" ? (
                      <>
                        <input
                          type="checkbox"
                          required={q.required}
                          checked={Boolean(answers[q.id])}
                          onChange={(e) =>
                            setAnswers((a) => ({
                              ...a,
                              [q.id]: e.target.checked,
                            }))
                          }
                        />{" "}
                        {q.label}
                        {q.required ? " *" : ""}
                      </>
                    ) : (
                      <>
                        {q.label}
                        {q.required ? " *" : " (optional)"}
                        {q.type === "SELECT" ? (
                          <select
                            className={schedulingInput}
                            required={q.required}
                            value={String(answers[q.id] ?? "")}
                            onChange={(e) =>
                              setAnswers((a) => ({
                                ...a,
                                [q.id]: e.target.value,
                              }))
                            }
                          >
                            <option value="">Choose an option</option>
                            {q.options.map((option) => (
                              <option key={option}>{option}</option>
                            ))}
                          </select>
                        ) : q.type === "TEXTAREA" ? (
                          <textarea
                            className={schedulingInput}
                            required={q.required}
                            maxLength={5000}
                            value={String(answers[q.id] ?? "")}
                            onChange={(e) =>
                              setAnswers((a) => ({
                                ...a,
                                [q.id]: e.target.value,
                              }))
                            }
                          />
                        ) : (
                          <input
                            className={schedulingInput}
                            required={q.required}
                            maxLength={5000}
                            value={String(answers[q.id] ?? "")}
                            onChange={(e) =>
                              setAnswers((a) => ({
                                ...a,
                                [q.id]: e.target.value,
                              }))
                            }
                          />
                        )}
                      </>
                    )}
                  </label>
                ))}
                <label className="block text-sm">
                  Notes (optional)
                  <textarea
                    name="notes"
                    maxLength={5000}
                    className={schedulingInput}
                  />
                </label>
                <button
                  className={schedulingButton}
                  disabled={saving || !requestKey}
                  style={{ backgroundColor: brand }}
                >
                  {saving
                    ? "Reserving…"
                    : event.priceCents
                      ? "Reserve and continue to payment"
                      : "Confirm appointment"}
                  <ArrowRight size={16} />
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-slate-500">
        Scheduling by ClientWave
      </p>
    </main>
  );
}
