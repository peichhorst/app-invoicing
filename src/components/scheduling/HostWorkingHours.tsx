"use client";
import { useEffect, useState } from "react";
import {
  schedulingFetch,
  schedulingInput as input,
  schedulingButton as button,
} from "./types";
type Day = {
  dayOfWeek: number;
  isActive: boolean;
  startTime: string;
  endTime: string;
  duration: number;
  buffer: number;
};
type Exception = {
  date: string;
  closed: boolean;
  windows: Array<{ startTime: string; endTime: string }>;
};
type CalendarStatus = {
  googleCalendarConnected: boolean;
  googleCalendarEmail: string | null;
  googleLastSyncedAt: string | null;
  googleSyncError: string | null;
};
const names = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
/** Keep weekly hours and dated overrides in the selected host's own time zone. */
export default function HostWorkingHours({
  hosts,
}: {
  hosts: Array<{ id: string; name: string; timezone: string }>;
}) {
  const [calendar, setCalendar] = useState<CalendarStatus | null>(null);
  const [hostId, setHostId] = useState(hosts[0]?.id ?? ""),
    [timezone, setTimezone] = useState("UTC"),
    [days, setDays] = useState<Day[]>([]),
    [exceptions, setExceptions] = useState<Exception[]>([]),
    [date, setDate] = useState(""),
    [closed, setClosed] = useState(true),
    [start, setStart] = useState("09:00"),
    [end, setEnd] = useState("17:00"),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!hostId) return;
    const controller = new AbortController();
    setDays([]);
    setError("");
    schedulingFetch<CalendarStatus>(
      `/api/team-scheduling/calendar-status?userId=${hostId}`,
      { signal: controller.signal },
    )
      .then(setCalendar)
      .catch(() => setCalendar(null));
    Promise.all([
      schedulingFetch<{ host: { timezone: string }; days: Day[] }>(
        `/api/team-scheduling/hours?userId=${hostId}`,
        { signal: controller.signal },
      ),
      schedulingFetch<{ exceptions: Exception[] }>(
        `/api/team-scheduling/exceptions?userId=${hostId}`,
        { signal: controller.signal },
      ),
    ])
      .then(([hours, dates]) => {
        setTimezone(hours.host.timezone);
        setDays(
          names.map(
            (_, dayOfWeek) =>
              hours.days.find((d) => d.dayOfWeek === dayOfWeek) ?? {
                dayOfWeek,
                isActive: false,
                startTime: "09:00",
                endTime: "17:00",
                duration: 30,
                buffer: 0,
              },
          ),
        );
        setExceptions(dates.exceptions);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [hostId, revision]);
  async function save(
    kind: "hours" | "exception" | "delete",
    removeDate?: string,
  ) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (kind === "hours")
        await schedulingFetch("/api/team-scheduling/hours", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: hostId, timezone, days }),
        });
      else if (kind === "exception")
        await schedulingFetch("/api/team-scheduling/exceptions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: hostId,
            date,
            closed,
            windows: closed ? [] : [{ startTime: start, endTime: end }],
          }),
        });
      else
        await schedulingFetch(
          `/api/team-scheduling/exceptions?userId=${hostId}&date=${removeDate}`,
          { method: "DELETE" },
        );
      setMessage(
        "Availability saved. Existing appointments keep their reserved times.",
      );
      setRevision((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save hours.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-6">
      <label className="block max-w-sm text-sm">
        Team member
        <select
          className={input}
          value={hostId}
          disabled={busy}
          onChange={(e) => {
            setHostId(e.target.value);
            setMessage("");
          }}
        >
          {hosts.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-emerald-700">
          {message}
        </p>
      )}
      {calendar && (
        <div className="space-y-2 rounded-2xl border bg-white p-4">
          <h2 className="font-semibold">Google Calendar</h2>
          <p className="text-sm text-slate-500">
            {calendar.googleCalendarConnected
              ? "Connected · " +
                (calendar.googleCalendarEmail ?? "Google account")
              : "Not connected. Each host connects their own calendar in Settings."}
          </p>
          {calendar.googleLastSyncedAt && (
            <p className="text-xs text-slate-500">
              Last synchronized:{" "}
              {new Date(calendar.googleLastSyncedAt).toLocaleString()}
            </p>
          )}
          {calendar.googleSyncError && (
            <p role="alert" className="text-xs text-amber-800">
              {calendar.googleSyncError}
            </p>
          )}
          {calendar.googleCalendarConnected && (
            <button
              type="button"
              className="text-sm underline"
              onClick={async () => {
                try {
                  await schedulingFetch(
                    "/api/team-scheduling/calendar-status",
                    {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ userId: hostId }),
                    },
                  );
                  setMessage("Calendar synchronization requested.");
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : "Unable to sync calendar.",
                  );
                }
              }}
            >
              Sync now
            </button>
          )}
        </div>
      )}
      <form
        className="space-y-4 rounded-2xl border bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void save("hours");
        }}
      >
        <h2 className="text-xl font-semibold">Weekly working hours</h2>
        <label className="block max-w-sm text-sm">
          Host time zone
          <input
            className={input}
            required
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
        </label>
        {!days.length && <p role="status">Loading hours…</p>}
        {days.map((day, index) => (
          <div
            key={day.dayOfWeek}
            className="flex flex-wrap items-center gap-3 border-t pt-3"
          >
            <label className="flex w-32 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={day.isActive}
                onChange={(e) =>
                  setDays((ds) =>
                    ds.map((d, i) =>
                      i === index ? { ...d, isActive: e.target.checked } : d,
                    ),
                  )
                }
              />
              {names[day.dayOfWeek]}
            </label>
            {day.isActive && (
              <>
                <label className="text-xs">
                  From
                  <input
                    type="time"
                    required
                    aria-label={`${names[day.dayOfWeek]} start`}
                    className={input}
                    value={day.startTime}
                    onChange={(e) =>
                      setDays((ds) =>
                        ds.map((d, i) =>
                          i === index ? { ...d, startTime: e.target.value } : d,
                        ),
                      )
                    }
                  />
                </label>
                <label className="text-xs">
                  Until
                  <input
                    type="time"
                    required
                    aria-label={`${names[day.dayOfWeek]} end`}
                    className={input}
                    value={day.endTime}
                    onChange={(e) =>
                      setDays((ds) =>
                        ds.map((d, i) =>
                          i === index ? { ...d, endTime: e.target.value } : d,
                        ),
                      )
                    }
                  />
                </label>
                <label className="w-32 text-xs">
                  Buffer (minutes)
                  <input
                    type="number"
                    min={0}
                    max={480}
                    step={1}
                    required
                    className={input}
                    value={day.buffer}
                    onChange={(e) =>
                      setDays((ds) =>
                        ds.map((d, i) =>
                          i === index
                            ? { ...d, buffer: Number(e.target.value) }
                            : d,
                        ),
                      )
                    }
                  />
                </label>
              </>
            )}
          </div>
        ))}
        <button className={button} disabled={busy || !days.length}>
          {busy ? "Saving…" : "Save working hours"}
        </button>
      </form>
      <form
        className="space-y-4 rounded-2xl border bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void save("exception");
        }}
      >
        <h2 className="text-xl font-semibold">Date exceptions</h2>
        <p className="text-sm text-slate-500">
          Override weekly hours for holidays or a specific day, in {timezone}.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            Date
            <input
              type="date"
              required
              className={input}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={closed}
              onChange={(e) => setClosed(e.target.checked)}
            />
            Unavailable all day
          </label>
          {!closed && (
            <>
              <label className="text-sm">
                From
                <input
                  type="time"
                  required
                  className={input}
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </label>
              <label className="text-sm">
                Until
                <input
                  type="time"
                  required
                  className={input}
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </label>
            </>
          )}
          <button className={button} disabled={busy}>
            Save exception
          </button>
        </div>
        {exceptions.map((exception) => (
          <div
            key={exception.date}
            className="flex flex-wrap justify-between gap-3 border-t pt-3 text-sm"
          >
            <span>
              {exception.date} ·{" "}
              {exception.closed
                ? "Unavailable"
                : exception.windows
                    .map((w) => w.startTime + "–" + w.endTime)
                    .join(", ")}
            </span>
            <button
              type="button"
              className="text-rose-700 underline"
              disabled={busy}
              onClick={() => void save("delete", exception.date)}
            >
              Remove override
            </button>
          </div>
        ))}
      </form>
    </section>
  );
}
