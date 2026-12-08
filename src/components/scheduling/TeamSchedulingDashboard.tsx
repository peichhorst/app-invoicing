"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  CalendarDays,
  ExternalLink,
  Code,
  Save,
} from "lucide-react";
import {
  schedulingFetch,
  schedulingInput as input,
  schedulingButton as button,
  type IntakeQuestion,
} from "./types";
import HostWorkingHours from "./HostWorkingHours";
import TeamAppointmentReport from "./TeamAppointmentReport";
type Host = { id: string; name: string; email: string; timezone: string };
type EventDraft = {
  id?: string;
  name: string;
  description: string;
  mode: string;
  timezone: string;
  duration: number;
  buffer: number;
  noticeMinutes: number;
  horizonDays: number;
  priceCents: number;
  currency: "usd";
  location: string;
  active: boolean;
  hostIds: string[];
  intakeQuestions: IntakeQuestion[];
  reminderMinutes: number[];
};
type EventRow = Omit<EventDraft, "hostIds"> & {
  id: string;
  slug: string;
  hosts: Array<{ userId: string }>;
};
const modes = [
  ["INDIVIDUAL", "Individual"],
  ["MEMBER", "Customer chooses a member"],
  ["ROUND_ROBIN", "Round robin"],
  ["COLLECTIVE", "Meet with all selected hosts"],
];
/** Manage published booking pages, individual hours, appointment operations and team reports. */
export default function TeamSchedulingDashboard({initialSection='pages'}:{initialSection?:string}) {
  const [data, setData] = useState<{
      events: EventRow[];
      hosts: Host[];
      manager: boolean;
      timezone: string;
    } | null>(null),
    [draft, setDraft] = useState<EventDraft | null>(null),
    [tab, setTab] = useState(initialSection),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [embed, setEmbed] = useState("");
  const load = useCallback(async () => {
    try {
      setData(await schedulingFetch("/api/team-scheduling/event-types"));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load booking pages.",
      );
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const update = (patch: Partial<EventDraft>) =>
    setDraft((d) => (d ? { ...d, ...patch } : d));
  function create() {
    if (!data) return;
    setMessage("");
    setDraft({
      name: "",
      description: "",
      mode: "INDIVIDUAL",
      timezone: data.timezone || "America/Los_Angeles",
      duration: 30,
      buffer: 0,
      noticeMinutes: 60,
      horizonDays: 60,
      priceCents: 0,
      currency: "usd",
      location: "",
      active: true,
      hostIds: data.hosts[0] ? [data.hosts[0].id] : [],
      intakeQuestions: [],
      reminderMinutes: [1440, 60],
    });
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    setError("");
    try {
      await schedulingFetch(
        `/api/team-scheduling/event-types${draft.id ? "/" + draft.id : ""}`,
        {
          method: draft.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        },
      );
      setDraft(null);
      setMessage(
        "Booking page saved. Existing appointment details and prices are preserved.",
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Scheduling
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">
            Meetings that work for your team
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Booking pages, personal availability and appointment results.
          </p>
        </div>
        <Link
          href="/dashboard/settings?tab=scheduling"
          className="text-sm font-medium underline"
        >
          Calendar connections & branding
        </Link>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Scheduling sections">
        {[
          ["pages", "Booking pages"],
          ["hours", "Hours & exceptions"],
          ["appointments", "Appointments & reports"],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === key ? "bg-slate-900 text-white" : "border bg-white text-slate-700"}`}
            aria-pressed={tab === key}
          >
            {label}
          </button>
        ))}
      </nav>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800"
        >
          {error}{" "}
          <button className="underline" onClick={() => void load()}>
            Retry
          </button>
        </p>
      )}
      {message && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {message}
        </p>
      )}
      {!data && !error && (
        <p role="status">Loading your scheduling workspace…</p>
      )}
      {data && tab === "hours" && <HostWorkingHours hosts={data.hosts} />}{" "}
      {data && tab === "appointments" && <TeamAppointmentReport />}
      {data && tab === "pages" && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Your booking pages</h2>
            <button className={button} onClick={create}>
              <Plus size={16} />
              New booking page
            </button>
          </div>
          {!data.events.length && !draft && (
            <div className="rounded-3xl border border-dashed bg-white p-10 text-center">
              <CalendarDays className="mx-auto mb-4 text-slate-400" />
              <h3 className="font-semibold">Create your first booking page</h3>
              <p className="mt-2 text-sm text-slate-500">
                Choose who meets, when they are available, and what customers
                need to share.
              </p>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {data.events.map((event) => (
              <article
                key={event.id}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex justify-between gap-3">
                  <h3 className="text-lg font-semibold">{event.name}</h3>
                  <span
                    className={`rounded-full px-2 py-1 text-xs ${event.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}
                  >
                    {event.active ? "Published" : "Paused"}
                  </span>
                </div>
                <p className="text-sm text-slate-600">
                  {modes.find(([value]) => value === event.mode)?.[1]} ·{" "}
                  {event.duration} min ·{" "}
                  {event.priceCents
                    ? "$" + (event.priceCents / 100).toFixed(2)
                    : "Free"}
                </p>
                <p className="text-xs text-slate-500">
                  {event.hosts
                    .map(
                      (h) =>
                        data.hosts.find((host) => host.id === h.userId)?.name ??
                        "Team member",
                    )
                    .join(", ")}
                </p>
                <div className="flex flex-wrap gap-4 text-sm font-medium">
                  <button
                    className="underline"
                    onClick={() => {
                      setDraft({
                        ...event,
                        description: event.description ?? "",
                        location: event.location ?? "",
                        hostIds: event.hosts.map((h) => h.userId),
                      });
                      setMessage("");
                    }}
                  >
                    Edit page
                  </button>
                  <a
                    className="inline-flex items-center gap-1 underline"
                    href={`/schedule/${event.slug}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open booking page
                    <ExternalLink size={14} />
                  </a>
                  <button
                    className="inline-flex items-center gap-1 underline"
                    onClick={() => setEmbed(embed === event.id ? "" : event.id)}
                  >
                    <Code size={14} />
                    Embed
                  </button>
                </div>
                {embed === event.id && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">
                      Paste this into an HTML block on your website. Workspace
                      branding is applied automatically.
                    </p>
                    <textarea
                      readOnly
                      aria-label={`Embed code for ${event.name}`}
                      className={input + " font-mono text-xs"}
                      rows={4}
                      value={`<script src="${typeof window !== "undefined" ? window.location.origin : "https://www.clientwave.app"}/scheduling-widget.js" data-booking-page="${event.slug}" async></script>`}
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
          {draft && (
            <form
              onSubmit={save}
              className="space-y-6 rounded-3xl border bg-white p-5 md:p-7"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">
                  {draft.id ? "Edit booking page" : "New booking page"}
                </h2>
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="text-sm underline"
                  disabled={busy}
                >
                  Cancel
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  Page name
                  <input
                    className={input}
                    required
                    maxLength={150}
                    value={draft.name}
                    onChange={(e) => update({ name: e.target.value })}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  Meeting type
                  <select
                    className={input}
                    value={draft.mode}
                    onChange={(e) =>
                      update({
                        mode: e.target.value,
                        hostIds:
                          e.target.value === "INDIVIDUAL"
                            ? draft.hostIds.slice(0, 1)
                            : draft.hostIds,
                      })
                    }
                  >
                    {modes
                      .filter(
                        ([value]) => data.manager || value === "INDIVIDUAL",
                      )
                      .map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="space-y-1 text-sm sm:col-span-2">
                  Description
                  <textarea
                    className={input}
                    maxLength={2000}
                    value={draft.description}
                    onChange={(e) => update({ description: e.target.value })}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  Booking page time zone
                  <input
                    className={input}
                    required
                    value={draft.timezone}
                    onChange={(e) => update({ timezone: e.target.value })}
                    placeholder="America/Los_Angeles"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  Location or meeting instructions
                  <input
                    className={input}
                    maxLength={500}
                    value={draft.location}
                    onChange={(e) => update({ location: e.target.value })}
                  />
                </label>
                {[
                  ["duration", "Duration (minutes)", 5, 480],
                  ["buffer", "Buffer between meetings (minutes)", 0, 480],
                  ["noticeMinutes", "Minimum notice (minutes)", 0, 10080],
                  ["horizonDays", "Book up to (days)", 1, 180],
                ].map(([key, label, min, max]) => (
                  <label key={String(key)} className="space-y-1 text-sm">
                    {label}
                    <input
                      type="number"
                      className={input}
                      min={Number(min)}
                      max={Number(max)}
                      step={1}
                      required
                      value={draft[key as "duration"]}
                      onChange={(e) =>
                        update({ [key]: Number(e.target.value) })
                      }
                    />
                  </label>
                ))}
                <label className="space-y-1 text-sm">
                  Price ($)
                  <input
                    type="number"
                    className={input}
                    min={0}
                    max={100000}
                    step="0.01"
                    value={draft.priceCents / 100}
                    onChange={(e) =>
                      update({
                        priceCents: Math.round(Number(e.target.value) * 100),
                      })
                    }
                  />
                  <span className="text-xs text-slate-500">
                    Use $0 for free meetings. Paid bookings require connected
                    Stripe card payments.
                  </span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) => update({ active: e.target.checked })}
                  />
                  Published and available to book
                </label>
              </div>
              <fieldset className="space-y-3 rounded-2xl border p-4">
                <legend className="px-2 font-semibold">Meeting hosts</legend>
                <p className="text-xs text-slate-500">
                  {draft.mode === "COLLECTIVE"
                    ? "Select at least two hosts. Every host must be free."
                    : draft.mode === "INDIVIDUAL"
                      ? "Select one host."
                      : "Select the team members who can receive appointments."}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {data.hosts.map((host) => (
                    <label
                      key={host.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type={
                          draft.mode === "INDIVIDUAL" ? "radio" : "checkbox"
                        }
                        name="event-host"
                        checked={draft.hostIds.includes(host.id)}
                        onChange={(e) =>
                          update({
                            hostIds:
                              draft.mode === "INDIVIDUAL"
                                ? [host.id]
                                : e.target.checked
                                  ? [...draft.hostIds, host.id]
                                  : draft.hostIds.filter(
                                      (id) => id !== host.id,
                                    ),
                          })
                        }
                      />
                      <span>
                        {host.name}
                        <span className="block text-xs text-slate-500">
                          {host.timezone}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="font-semibold">Appointment reminders</legend>
                <p className="text-xs text-slate-500">
                  Confirmation and change notifications are sent automatically.
                </p>
                <div className="flex flex-wrap gap-4">
                  {[
                    [1440, "1 day before"],
                    [60, "1 hour before"],
                    [15, "15 minutes before"],
                  ].map(([minutes, label]) => (
                    <label
                      key={minutes}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={draft.reminderMinutes.includes(
                          Number(minutes),
                        )}
                        onChange={(e) =>
                          update({
                            reminderMinutes: e.target.checked
                              ? [...draft.reminderMinutes, Number(minutes)]
                              : draft.reminderMinutes.filter(
                                  (m) => m !== minutes,
                                ),
                          })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <section className="space-y-3">
                <div className="flex justify-between">
                  <h3 className="font-semibold">Intake questions</h3>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-sm underline"
                    disabled={draft.intakeQuestions.length >= 10}
                    onClick={() =>
                      update({
                        intakeQuestions: [
                          ...draft.intakeQuestions,
                          {
                            id: crypto.randomUUID(),
                            label: "",
                            type: "TEXT",
                            required: false,
                            options: [],
                          },
                        ],
                      })
                    }
                  >
                    <Plus size={14} />
                    Add question
                  </button>
                </div>
                {draft.intakeQuestions.map((q, index) => (
                  <div
                    key={q.id}
                    className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2"
                  >
                    <label className="text-sm">
                      Question
                      <input
                        className={input}
                        required
                        maxLength={200}
                        value={q.label}
                        onChange={(e) =>
                          update({
                            intakeQuestions: draft.intakeQuestions.map(
                              (item, i) =>
                                i === index
                                  ? { ...item, label: e.target.value }
                                  : item,
                            ),
                          })
                        }
                      />
                    </label>
                    <label className="text-sm">
                      Answer type
                      <select
                        className={input}
                        value={q.type}
                        onChange={(e) =>
                          update({
                            intakeQuestions: draft.intakeQuestions.map(
                              (item, i) =>
                                i === index
                                  ? {
                                      ...item,
                                      type: e.target
                                        .value as IntakeQuestion["type"],
                                    }
                                  : item,
                            ),
                          })
                        }
                      >
                        {[
                          ["TEXT", "Short answer"],
                          ["TEXTAREA", "Long answer"],
                          ["SELECT", "Choose an option"],
                          ["CHECKBOX", "Checkbox"],
                        ].map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {q.type === "SELECT" && (
                      <label className="text-sm sm:col-span-2">
                        Options (one per line)
                        <textarea
                          className={input}
                          required
                          value={q.options.join("\n")}
                          onChange={(e) =>
                            update({
                              intakeQuestions: draft.intakeQuestions.map(
                                (item, i) =>
                                  i === index
                                    ? {
                                        ...item,
                                        options: e.target.value.split("\n"),
                                      }
                                    : item,
                              ),
                            })
                          }
                        />
                      </label>
                    )}
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) =>
                          update({
                            intakeQuestions: draft.intakeQuestions.map(
                              (item, i) =>
                                i === index
                                  ? { ...item, required: e.target.checked }
                                  : item,
                            ),
                          })
                        }
                      />
                      Required
                    </label>
                    <button
                      type="button"
                      className="text-left text-sm text-rose-700"
                      onClick={() =>
                        update({
                          intakeQuestions: draft.intakeQuestions.filter(
                            (_, i) => i !== index,
                          ),
                        })
                      }
                    >
                      Remove question
                    </button>
                  </div>
                ))}
              </section>
              <p className="text-xs text-slate-500">
                Each host’s working hours, date exceptions and connected Google
                Calendar determine the available times. Editing this page
                changes future bookings; existing appointments keep their hosts,
                time and price.
              </p>
              <button className={button} disabled={busy}>
                <Save size={16} />
                {busy ? "Saving…" : "Save booking page"}
              </button>
            </form>
          )}
        </>
      )}
    </main>
  );
}
