export type IntakeQuestion = {
  id: string;
  label: string;
  type: "TEXT" | "TEXTAREA" | "SELECT" | "CHECKBOX";
  required: boolean;
  options: string[];
};
export type PublicEvent = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  mode: string;
  timezone: string;
  duration: number;
  priceCents: number;
  currency: string;
  location: string | null;
  updatedAt: string;
  horizonDays: number;
  noticeMinutes: number;
  feePolicy: string | null;
  intakeQuestions: IntakeQuestion[];
  company: {
    name: string;
    logoUrl: string | null;
    primaryColor: string | null;
  };
  hosts: Array<{ id: string; name: string }>;
};
export type Slot = { startTime: string; endTime: string };
export type PublicBooking = {
  bookingId: string;
  name: string;
  clientName: string;
  clientEmail: string;
  status: string;
  startTime: string;
  endTime: string;
  timezone: string;
  version: string;
  priceCents: number;
  location: string | null;
  checkoutUrl: string | null;
  manageUrl: string;
  paymentExpiresAt: string | null;
  invoiceStatus: string | null;
  hosts: Array<{ id: string; name: string }>;
};
/** Read public API errors consistently without treating failed requests as empty availability. */
export async function schedulingFetch<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      data.error ?? "Unable to complete this request. Please try again.",
    );
  return data as T;
}
export const schedulingInput =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";
export const schedulingButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
