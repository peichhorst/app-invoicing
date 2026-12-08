'use client';
import { useTransition, useState, useMemo, type ReactNode } from 'react';
import { daysOfWeek } from './helpers';
import { postAvailability, postMeetingDuration, type AvailabilityEntry } from './actions';
import { Check, AlertCircle } from 'lucide-react';
import { SchedulingShareEmbedSection } from '@/components/SchedulingShareEmbedSection';

type SchedulingFormProps = {
  availability: AvailabilityEntry[];
  bookingLink?: string | null;
  heading?: string;
  embedSnippet?: string | null;
  showBookingLink?: boolean;
  showEmbedSnippet?: boolean;
  allowedTypeLabels?: string[];
  onSubmit?: () => void;
  initialMeetingTypes?: {
    enablePhone?: boolean;
    enableVideo?: boolean;
    enableInPerson?: boolean;
  };
  userId?: string | null;
  isOnboarding?: boolean;
  timezone?: string;
  compactInnerSectionHeadings?: boolean;
  googleCalendarSyncSlot?: ReactNode;
  disableOuterShadow?: boolean;
  autoSaveMeetingDuration?: boolean;
};

type MeetingType = 'phone' | 'video' | 'inPerson';
const MEETING_DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];
const MIN_CUSTOM_MEETING_DURATION = 5;
const MAX_CUSTOM_MEETING_DURATION = 480;

export function SchedulingForm({
  availability,
  bookingLink,
  showBookingLink = true,
  showEmbedSnippet = true,
  heading,
  embedSnippet,
  allowedTypeLabels = [],
  onSubmit,
  initialMeetingTypes = {},
  userId,
  isOnboarding = false,
  timezone = 'UTC',
  compactInnerSectionHeadings = false,
  googleCalendarSyncSlot,
  disableOuterShadow = false,
  autoSaveMeetingDuration = false,
}: SchedulingFormProps) {
  const outerHeading = heading?.trim() || 'Scheduling';
  void userId;
  const availabilityMap = new Map(availability.map((entry) => [entry.dayOfWeek, entry]));
  const outerBannerHeadingClass =
    'text-xl font-bold uppercase tracking-[0.3em] bg-brand-primary-600 text-[var(--color-brand-contrast)] px-4 py-2 text-center';
  const innerHeadingClass = compactInnerSectionHeadings
    ? 'text-sm font-semibold uppercase tracking-[0.25em] text-brand-primary-700'
    : 'text-xl font-bold uppercase tracking-[0.3em] bg-brand-primary-600 text-[var(--color-brand-contrast)] px-4 py-2 text-center';
  const [activeDays, setActiveDays] = useState<Record<number, boolean>>(() => {
    const next: Record<number, boolean> = {};
    for (const { value } of daysOfWeek) {
      next[value] = Boolean(availabilityMap.get(value)?.isActive);
    }
    return next;
  });
  const [isPending, startTransition] = useTransition();
  const [isDurationPending, startDurationTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [durationSaved, setDurationSaved] = useState(false);
  const [meetingDuration, setMeetingDuration] = useState<number>(() => {
    const active = availability.find((entry) => entry.isActive && Number.isFinite(entry.duration) && entry.duration > 0);
    if (active) return active.duration;
    const fallback = availability.find((entry) => Number.isFinite(entry.duration) && entry.duration > 0);
    return fallback?.duration ?? 30;
  });
  const [customMeetingDuration, setCustomMeetingDuration] = useState<string>(() => {
    const active = availability.find((entry) => entry.isActive && Number.isFinite(entry.duration) && entry.duration > 0);
    const fallback = availability.find((entry) => Number.isFinite(entry.duration) && entry.duration > 0);
    const initialDuration = active?.duration ?? fallback?.duration ?? 30;
    return String(initialDuration);
  });
  
  // Meeting type states
  const [enablePhone, setEnablePhone] = useState(initialMeetingTypes.enablePhone ?? true);
  const [enableVideo, setEnableVideo] = useState(initialMeetingTypes.enableVideo ?? false);
  const [enableInPerson, setEnableInPerson] = useState(initialMeetingTypes.enableInPerson ?? false);
  
  // UI states
  const [savingType, setSavingType] = useState<MeetingType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [durationError, setDurationError] = useState<string | null>(null);
  const usesCustomMeetingDuration = !MEETING_DURATION_OPTIONS.includes(meetingDuration);

  const hasAnyActiveDay = useMemo(
    () => Object.values(activeDays).some(Boolean),
    [activeDays]
  );

  const activeDaySummaries = useMemo(
    () =>
      daysOfWeek
        .filter(({ value }) => activeDays[value])
        .map(({ label, value }) => {
          const selected = availabilityMap.get(value);
          if (!selected) {
            return `${label}: Not saved yet`;
          }
          return `${label}: ${selected.startTime} - ${selected.endTime} (${selected.duration}m + ${selected.buffer}m buffer)`;
        }),
    [activeDays, availabilityMap]
  );

  const handleMeetingTypeChange = async (type: MeetingType, enabled: boolean) => {
    // Store previous state for rollback
    const previousState = { enablePhone, enableVideo, enableInPerson };
    
    // Optimistic update
    if (type === 'phone') setEnablePhone(enabled);
    if (type === 'video') setEnableVideo(enabled);
    if (type === 'inPerson') setEnableInPerson(enabled);
    
    setSavingType(type);
    setError(null);
    
    try {
      const payload: Record<string, boolean> = {
        [`enable${type.charAt(0).toUpperCase()}${type.slice(1)}`]: enabled
      };
      
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json"
        },
        credentials: "include", // Include cookies for CSRF protection
        body: JSON.stringify(payload),
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Failed to update meeting type");
      }
    } catch (err) {
      console.error("Error updating meeting type:", err);
      
      // Revert to previous state
      setEnablePhone(previousState.enablePhone);
      setEnableVideo(previousState.enableVideo);
      setEnableInPerson(previousState.enableInPerson);
      
      setError(`Failed to update meeting type. Please try again.`);
      setTimeout(() => setError(null), 5000);
    } finally {
      setSavingType(null);
    }
  };

  const computedEmbedSnippet = useMemo(() => embedSnippet, [embedSnippet]);
  const googleCalendarSyncSection = googleCalendarSyncSlot ? (
    <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
      <h3 className={compactInnerSectionHeadings ? innerHeadingClass : `${innerHeadingClass} rounded-xl`}>
        Google Calendar Sync
      </h3>
      {googleCalendarSyncSlot}
    </div>
  ) : null;
  const meetingDurationSection = (
    <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
      <h3 className={compactInnerSectionHeadings ? innerHeadingClass : `${innerHeadingClass} rounded-xl`}>
        Meeting Duration
      </h3>
      <div className="space-y-2">
        <input type="hidden" name="meeting-duration" value={meetingDuration} />
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-7">
          {MEETING_DURATION_OPTIONS.map((durationOption) => {
            const isSelected = meetingDuration === durationOption;
            return (
              <button
                key={durationOption}
                type="button"
                onClick={() => handleMeetingDurationSelect(durationOption)}
                className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                }`}
                aria-pressed={isSelected}
              >
                {durationOption}
              </button>
            );
          })}
          <button
            type="button"
            onClick={applyCustomMeetingDuration}
            className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
              usesCustomMeetingDuration
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
            }`}
            aria-pressed={usesCustomMeetingDuration}
          >
            {usesCustomMeetingDuration ? `${meetingDuration} min` : 'Custom'}
          </button>
        </div>
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">
                Custom minutes
              </label>
              <input
                type="number"
                min={MIN_CUSTOM_MEETING_DURATION}
                max={MAX_CUSTOM_MEETING_DURATION}
                step={5}
                inputMode="numeric"
                value={customMeetingDuration}
                onChange={(event) => {
                  setCustomMeetingDuration(event.target.value);
                  setDurationSaved(false);
                  setDurationError(null);
                }}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-brand-primary-600 focus:outline-none focus:ring-2 focus:ring-brand-primary-100 sm:w-36"
                placeholder="75"
              />
            </div>
            <button
              type="button"
              onClick={applyCustomMeetingDuration}
              disabled={isDurationPending}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-zinc-400 disabled:opacity-60"
            >
              Apply custom
            </button>
          </div>
          <p className="mt-2 text-xs text-zinc-500">Use any whole number of minutes from 5 to 480.</p>
        </div>
        <p className="text-xs text-zinc-500">
          This applies to all available days.
          {autoSaveMeetingDuration ? ' Changes save automatically.' : ''}
        </p>
        {isDurationPending && (
          <p className="text-xs font-semibold text-zinc-500">Saving meeting duration...</p>
        )}
        {durationSaved && !isDurationPending && (
          <p className="text-xs font-semibold text-green-600">Meeting duration saved.</p>
        )}
        {durationError && (
          <p className="text-xs font-semibold text-rose-600">{durationError}</p>
        )}
      </div>
    </div>
  );
  const availabilitySection = (
    <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
      <h3 id="availability-settings" className={compactInnerSectionHeadings ? innerHeadingClass : `${innerHeadingClass} rounded-xl`}>
        Availability
      </h3>
      {daysOfWeek.map(({ label, value }) => {
        const saved = availabilityMap.get(value);
        const isDayActive = Boolean(activeDays[value]);
        return (
          <div
            key={value}
            className={`space-y-3 rounded-xl border px-3 py-3 ${
              isDayActive
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-pink-200 bg-pink-50'
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/70 pb-2">
              <h3 className="text-sm font-semibold text-zinc-900">{label}</h3>
              <label className="flex items-center gap-1 text-xs uppercase tracking-[0.3em] text-zinc-500">
                <input
                  type="checkbox"
                  name={`active-${value}`}
                  checked={isDayActive}
                  onChange={(event) =>
                    setActiveDays((prev) => ({ ...prev, [value]: event.target.checked }))
                  }
                  aria-label={`Mark ${label} as available`}
                />
                Available
              </label>
            </div>
            {isDayActive && (
              <div className="grid gap-3 md:grid-cols-3 text-xs text-zinc-500">
                <div className="grid gap-1">
                  <label htmlFor={`start-${value}`} className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Start</label>
                  <input
                    id={`start-${value}`}
                    name={`start-${value}`}
                    type="time"
                    defaultValue={saved?.startTime ?? '09:00'}
                    className="rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700 focus:border-brand-primary-500 focus:outline-none focus:ring-2 focus:ring-brand-primary-100"
                  />
                </div>
                <div className="grid gap-1">
                  <label htmlFor={`end-${value}`} className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">End</label>
                  <input
                    id={`end-${value}`}
                    name={`end-${value}`}
                    type="time"
                    defaultValue={saved?.endTime ?? '17:00'}
                    className="rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700 focus:border-brand-primary-500 focus:outline-none focus:ring-2 focus:ring-brand-primary-100"
                  />
                </div>
                <div className="grid gap-1">
                  <label htmlFor={`buffer-${value}`} className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Buffer (min)</label>
                  <input
                    id={`buffer-${value}`}
                    name={`buffer-${value}`}
                    type="number"
                    min={0}
                    step={5}
                    defaultValue={saved?.buffer ?? 0}
                    className="rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700 focus:border-brand-primary-500 focus:outline-none focus:ring-2 focus:ring-brand-primary-100"
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
  const shareAndEmbedSection = (
    <SchedulingShareEmbedSection
      bookingLink={bookingLink}
      embedSnippet={computedEmbedSnippet}
      showBookingLink={showBookingLink}
      showEmbedSnippet={showEmbedSnippet}
      hasAnyActiveDay={hasAnyActiveDay}
      activeDaySummaries={activeDaySummaries}
      compactInnerSectionHeadings={compactInnerSectionHeadings}
    />
  );
  function saveMeetingDuration(durationValue: number) {
    if (!autoSaveMeetingDuration) return;

    startDurationTransition(async () => {
      try {
        await postMeetingDuration(durationValue);
        setDurationSaved(true);
        setTimeout(() => setDurationSaved(false), 2000);
      } catch (err) {
        console.error('Failed to save meeting duration:', err);
        setDurationError('Failed to save meeting duration. Please try again.');
        setTimeout(() => setDurationError(null), 5000);
      }
    });
  }

  function handleMeetingDurationSelect(durationOption: number) {
    if (meetingDuration === durationOption) return;
    setMeetingDuration(durationOption);
    setCustomMeetingDuration(String(durationOption));
    setDurationSaved(false);
    setDurationError(null);
    saveMeetingDuration(durationOption);
  }

  function applyCustomMeetingDuration() {
    const parsedValue = Number(customMeetingDuration);
    if (!Number.isFinite(parsedValue) || !Number.isInteger(parsedValue)) {
      setDurationError('Enter a whole number of minutes.');
      return;
    }
    if (parsedValue < MIN_CUSTOM_MEETING_DURATION || parsedValue > MAX_CUSTOM_MEETING_DURATION) {
      setDurationError(`Custom duration must be between ${MIN_CUSTOM_MEETING_DURATION} and ${MAX_CUSTOM_MEETING_DURATION} minutes.`);
      return;
    }

    setMeetingDuration(parsedValue);
    setCustomMeetingDuration(String(parsedValue));
    setDurationSaved(false);
    setDurationError(null);
    saveMeetingDuration(parsedValue);
  }

  return (
    <form
      action={postAvailability}
      onSubmit={(event) => {
        setSaved(false);
        startTransition(async () => {
          if (onSubmit) {
            await onSubmit();
          }
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        });
      }}
      className={`rounded-2xl border border-brand-primary-600 bg-white ${disableOuterShadow ? '' : 'shadow-sm'}`}
    >
      <h2 className={`${outerBannerHeadingClass} rounded-t-2xl`}>
        {outerHeading}
      </h2>
      <div className="space-y-6 p-6">

   






      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!isOnboarding && shareAndEmbedSection}
      {!isOnboarding && googleCalendarSyncSection}

      {/* Meeting Types Cards */}
      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm">
        <div>
          <h3 className={compactInnerSectionHeadings ? innerHeadingClass : `${innerHeadingClass} rounded-xl`}>
            Meeting Types
          </h3>
          <p className="text-sm text-zinc-500">Select which meeting types clients can book with you.</p>
          
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {/* Phone Call Button */}
          <button
            type="button"
            onClick={() => handleMeetingTypeChange('phone', !enablePhone)}
            disabled={savingType === 'phone'}
            aria-label="Toggle phone call availability"
            aria-pressed={enablePhone}
            className={`relative rounded-xl border-2 p-4 text-left transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              enablePhone
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-zinc-200 bg-white hover:border-zinc-300'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-brand-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span className="text-sm font-semibold text-zinc-900">Phone call</span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">Call clients directly</p>
              </div>
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors duration-150 ${
                  enablePhone
                    ? 'border-emerald-600 bg-emerald-600'
                    : 'border-zinc-300 bg-white'
                }`}
                aria-hidden="true"
              >
                {savingType === 'phone' ? (
                  <span className="h-3 w-3 animate-spin rounded-full border border-white border-t-transparent" />
                ) : enablePhone ? (
                  <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : null}
              </div>
            </div>
          </button>

          {/* Video Call Button */}
          <button
            type="button"
            onClick={() => handleMeetingTypeChange('video', !enableVideo)}
            disabled={savingType === 'video'}
            aria-label="Toggle video call availability"
            aria-pressed={enableVideo}
            className={`relative rounded-xl border-2 p-4 text-left transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              enableVideo
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-zinc-200 bg-white hover:border-zinc-300'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-brand-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-semibold text-zinc-900">Video call</span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">Meet via video link</p>
              </div>
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors duration-150 ${
                  enableVideo
                    ? 'border-emerald-600 bg-emerald-600'
                    : 'border-zinc-300 bg-white'
                }`}
                aria-hidden="true"
              >
                {savingType === 'video' ? (
                  <span className="h-3 w-3 animate-spin rounded-full border border-white border-t-transparent" />
                ) : enableVideo ? (
                  <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : null}
              </div>
            </div>
          </button>

          {/* In-Person Button */}
          <button
            type="button"
            onClick={() => handleMeetingTypeChange('inPerson', !enableInPerson)}
            disabled={savingType === 'inPerson'}
            aria-label="Toggle in-person visit availability"
            aria-pressed={enableInPerson}
            className={`relative rounded-xl border-2 p-4 text-left transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              enableInPerson
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-zinc-200 bg-white hover:border-zinc-300'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-brand-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="text-sm font-semibold text-zinc-900">In-person visit</span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">Meet at your location</p>
              </div>
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors duration-150 ${
                  enableInPerson
                    ? 'border-emerald-600 bg-emerald-600'
                    : 'border-zinc-300 bg-white'
                }`}
                aria-hidden="true"
              >
                {savingType === 'inPerson' ? (
                  <span className="h-3 w-3 animate-spin rounded-full border border-white border-t-transparent" />
                ) : enableInPerson ? (
                  <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : null}
              </div>
            </div>
          </button>
        </div>
      </div>

      {isOnboarding ? availabilitySection : meetingDurationSection}
      {isOnboarding ? meetingDurationSection : availabilitySection}

      <div className="flex flex-col items-end gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center rounded-lg border border-brand-primary-300 bg-brand-primary-600 px-4 py-3 text-sm font-semibold text-[var(--color-brand-contrast)] shadow-sm transition hover:border-brand-primary-600 hover:bg-brand-primary-700 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isPending && (
            <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          )}
          {isPending ? 'Saving...' : 'Save'}
        </button>
        {saved && (
          <span className="flex items-center text-green-600 text-sm font-semibold gap-1">
            <Check size={16} /> Saved!
          </span>
        )}
      </div>

      {isOnboarding && googleCalendarSyncSection}

      </div>
    </form>
  );
}
