"use client";
import { PagedBody } from '@/components/lists/PagedBody';
import { useListPage, ListPagination } from '@/components/lists/ListPagination';
import { RecordTable } from '@/components/lists/RecordTable';
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  schedulingFetch,
  schedulingInput as input,
  type Slot,
} from "./types";
type Appointment = {
  id: string;
  eventTypeId: string | null;
  clientName: string;
  clientEmail: string;
  startTime: string;
  endTime: string;
  status: string;
  updatedAt: string;
  invoiceId: string | null;
  googleSyncError: string | null;
  intakeAnswers: Array<{ label: string; value: string | boolean }>;
  eventType: { name: string; timezone: string } | null;
  participants: Array<{ user: { name: string } }>;
  notifications: Array<{ id: string; kind: string; error: string | null }>;
};
type Report = {
  totals: {
    appointments: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    noShow: number;
    pendingPayment: number;
    paymentReview: number;
    collected: number;
  };
  completionRate: number;
  hosts: Array<{
    id: string;
    name: string;
    appointments: number;
    completed: number;
    cancelled: number;
    noShow: number;
    minutes: number;
  }>;
};
/** Count unique appointments/revenue, and expose attendance and recoverable calendar failures. */
export default function TeamAppointmentReport() {
  const [appointments, setAppointments] = useState<Appointment[]>([]),
    [report, setReport] = useState<Report | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(""),
    [days, setDays] = useState(90),
    [filter, setFilter] = useState("");
  const [editing,setEditing]=useState(''),[rescheduleDay,setRescheduleDay]=useState(''),[slots,setSlots]=useState<Slot[]>([]),[checkingSlots,setCheckingSlots]=useState(false);
  useEffect(()=>{if(!editing||!rescheduleDay)return;const controller=new AbortController();schedulingFetch<{slots:Slot[]}>(`/api/team-scheduling/appointments/${editing}?day=${rescheduleDay}`,{signal:controller.signal}).then(data=>setSlots(data.slots)).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setCheckingSlots(false);});return()=>controller.abort();},[editing,rescheduleDay]);
  const load = useCallback(async () => {
    try {
      setError("");
      const from = new Date(Date.now() - days * 86400000).toISOString();
      const [rows, summary] = await Promise.all([
        schedulingFetch<Appointment[]>("/api/team-scheduling/appointments"),
        schedulingFetch<Report>(
          `/api/team-scheduling/reporting?from=${encodeURIComponent(from)}`,
        ),
      ]);
      setAppointments(rows);
      setReport(summary);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load appointments.");
    }
  }, [days]);
  useEffect(() => {
    void load();
  }, [load]);
  async function action(booking: Appointment, operation: string, startTime?:string) {
    if (
      operation === "CANCEL" &&
      !window.confirm(
        `Cancel the appointment for ${booking.clientName}? Paid appointments are not automatically refunded.`,
      )
    )
      return;
    setBusy(booking.id);
    setError("");
    try {
      await schedulingFetch(`/api/team-scheduling/appointments/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: operation, startTime, version: booking.updatedAt }),
      });
      setEditing('');
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to update appointment.",
      );
    } finally {
      setBusy("");
    }
  }
  const appointmentPage = useListPage(appointments
          .filter((b) =>
            (b.clientName + " " + b.clientEmail + " " + b.status)
              .toLowerCase()
              .includes(filter.toLowerCase()),
          ));
  return (
    <section className="space-y-6">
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Appointment reporting</h2>
        <select
          aria-label="Reporting period"
          className={input + " max-w-48"}
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          {[
            [30, "Last 30 days"],
            [90, "Last 90 days"],
            [365, "Last year"],
          ].map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {report && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Appointments", report.totals.appointments],
              ["Completed", report.totals.completed],
              ["No-shows", report.totals.noShow],
              [
                "Collected",
                new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                }).format(report.totals.collected),
              ],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-semibold">{value}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-500">
            {report.completionRate}% completed · {report.totals.cancelled}{" "}
            cancelled/expired · {report.totals.paymentReview} payments needing
            review. Revenue counts each linked invoice once; collective host
            activity appears for each participant.
          </p>
          <div className="min-w-0 rounded-2xl border bg-white">
            <RecordTable columns={['Team member','Appointments','Completed','Cancelled','No-shows','Meeting hours']} optional={[]} className="w-full divide-y divide-zinc-200">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  {[
                    "Team member",
                    "Appointments",
                    "Completed",
                    "Cancelled",
                    "No-shows",
                    "Meeting hours",
                  ].map((label) => (
                    <th
                      key={label}
                      className="whitespace-nowrap p-3 font-medium"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <PagedBody>
                {report.hosts.map((host) => (
                  <tr key={host.id} className="border-t">
                    <td className="p-3 font-medium">{host.name}</td>
                    <td className="p-3">{host.appointments}</td>
                    <td className="p-3">{host.completed}</td>
                    <td className="p-3">{host.cancelled}</td>
                    <td className="p-3">{host.noShow}</td>
                    <td className="p-3">{(host.minutes / 60).toFixed(1)}</td>
                  </tr>
                ))}
              </PagedBody>
            </RecordTable>
            {!report.hosts.length && (
              <p className="p-6 text-sm text-slate-500">
                No appointments in this reporting period.
              </p>
            )}
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Recent appointments</h2>
        <input
          className={input + " max-w-xs"}
          placeholder="Search customer or status"
          aria-label="Filter appointments"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      <p className="text-xs text-slate-500">
        Showing the 200 most recent appointments. Customers can reschedule using
        their confirmation link. Older appointments remain available in the
        original appointments list.
      </p>
      <div className="space-y-3">
        <ListPagination range={appointmentPage.range} onChange={appointmentPage.changePage} />
        {appointmentPage.visible.map((booking) => (
            <article
              key={booking.id}
              className="space-y-3 rounded-2xl border bg-white p-5"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    {booking.eventType?.name ?? "Appointment"} ·{" "}
                    {booking.clientName}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {new Intl.DateTimeFormat("en-US", {
                      timeZone: booking.eventType?.timezone ?? "UTC",
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(booking.startTime))}{" "}
                    · {booking.clientEmail}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {booking.participants.map((p) => p.user.name).join(", ")}
                  </p>
                </div>
                <span className="text-xs font-semibold">
                  {booking.status.replaceAll("_", " ")}
                </span>
              </div>
              {Array.isArray(booking.intakeAnswers) &&
                booking.intakeAnswers.length > 0 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-slate-600">
                      Intake answers
                    </summary>
                    <dl className="mt-2 space-y-2">
                      {booking.intakeAnswers.map((answer, index) => (
                        <div key={index}>
                          <dt className="font-medium">{answer.label}</dt>
                          <dd className="whitespace-pre-wrap text-slate-500">
                            {typeof answer.value === "boolean"
                              ? answer.value
                                ? "Yes"
                                : "No"
                              : answer.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                )}
              {(booking.googleSyncError ||
                booking.notifications.length > 0) && (
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  {booking.googleSyncError ??
                    booking.notifications
                      .map((n) => n.kind + ": " + n.error)
                      .join(" · ")}
                </p>
              )}
              <div className="flex flex-wrap gap-3 text-sm">
                {["CONFIRMED", "COMPLETED", "NO_SHOW"].includes(
                  booking.status,
                ) &&
                  new Date(booking.startTime) <= new Date() && (
                    <>
                      <button
                        className="underline"
                        disabled={busy === booking.id}
                        onClick={() => void action(booking, "COMPLETE")}
                      >
                        Mark completed
                      </button>
                      <button
                        className="underline"
                        disabled={busy === booking.id}
                        onClick={() => void action(booking, "NO_SHOW")}
                      >
                        Mark no-show
                      </button>
                    </>
                  )}
                {booking.eventTypeId &&
                  ["CONFIRMED", "PAYMENT_PENDING", "PAYMENT_REVIEW"].includes(
                    booking.status,
                  ) &&
                  new Date(booking.startTime) > new Date() && (
                    <button
                      className="text-rose-700 underline"
                      disabled={busy === booking.id}
                      onClick={() => void action(booking, "CANCEL")}
                    >
                      Cancel appointment
                    </button>
                  )}
                {booking.eventTypeId&&['CONFIRMED','PAYMENT_REVIEW'].includes(booking.status)&&new Date(booking.startTime)>new Date()&&<button className="underline" disabled={busy===booking.id} onClick={()=>{setEditing(editing===booking.id?'':booking.id);setRescheduleDay('');setSlots([]);}}>Reschedule</button>}
              {booking.invoiceId && (
                  <Link
                    className="underline"
                    href={`/dashboard/invoices/${booking.invoiceId}`}
                  >
                    View invoice / refunds
                  </Link>
                )}
                {booking.notifications.some((n) =>
                  ["CALENDAR_SYNC", "PAYMENT_CONFIRM"].includes(n.kind),
                ) && (
                  <button
                    className="underline"
                    disabled={busy === booking.id}
                    onClick={() => void action(booking, "RETRY")}
                  >
                    Retry calendar confirmation
                  </button>
                )}
              </div>
              {editing===booking.id&&<div className="space-y-3 border-t pt-3"><label className="block max-w-xs text-sm">New date ({booking.eventType?.timezone??'UTC'})<input type="date" className={input} value={rescheduleDay} onChange={e=>{setCheckingSlots(true);setRescheduleDay(e.target.value);}}/></label>{checkingSlots?<p role="status" className="text-sm">Checking every host…</p>:<div className="flex flex-wrap gap-2">{slots.map(slot=><button key={slot.startTime} className="rounded-xl border px-3 py-2 text-sm" disabled={busy===booking.id} onClick={()=>void action(booking,'RESCHEDULE',slot.startTime)}>{new Intl.DateTimeFormat('en-US',{timeZone:booking.eventType?.timezone??'UTC',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(slot.startTime))}</button>)}{rescheduleDay&&!slots.length&&<p className="text-sm text-slate-500">No available times. Choose another date.</p>}</div>}</div>}
          </article>
          ))}
      </div>
    </section>
  );
}
