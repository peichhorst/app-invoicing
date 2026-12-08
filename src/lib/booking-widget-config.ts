export type MeetingTypeKey = 'phone' | 'video' | 'inperson';

export type BookingWidgetConfigPayload = {
  widgetKey: string;
  headings: {
    meetingType: string;
    yourInformation: string;
    chooseDay: string;
    availableSlots: string;
  };
  labels: {
    phone: string;
    video: string;
    inperson: string;
  };
  descriptions: {
    phone: string;
    video: string;
    inperson: string;
  };
  allowedMeetingTypes: MeetingTypeKey[];
  requireMeetingTypeChoice: boolean;
  durationOptions: number[];
  defaultTimeZone: string;
  logoUrl: string | null;
  source: 'fallback_profile';
};

type FallbackUser = {
  timezone?: string | null;
  enablePhone?: boolean | null;
  enableVideo?: boolean | null;
  enableInPerson?: boolean | null;
  logoDataUrl?: string | null;
  company?: { logoUrl?: string | null } | null;
};

export function buildFallbackBookingWidgetConfig(user: FallbackUser): BookingWidgetConfigPayload {
  const allowedMeetingTypes: MeetingTypeKey[] = [
    ...(user.enablePhone ? ['phone' as const] : []),
    ...(user.enableVideo ? ['video' as const] : []),
    ...(user.enableInPerson ? ['inperson' as const] : []),
  ];

  return {
    widgetKey: 'default',
    headings: {
      meetingType: 'Meeting Type',
      yourInformation: 'Your Information',
      chooseDay: 'Choose a Day',
      availableSlots: 'Available Slots',
    },
    labels: {
      phone: 'Phone call',
      video: 'Video call',
      inperson: 'In-person visit',
    },
    descriptions: {
      phone: 'Call clients directly.',
      video: 'Meet via video link.',
      inperson: 'Meet at your location.',
    },
    allowedMeetingTypes: allowedMeetingTypes.length ? allowedMeetingTypes : ['phone'],
    requireMeetingTypeChoice: true,
    durationOptions: [15, 30, 45, 60, 90, 120],
    defaultTimeZone: user.timezone?.trim() || 'America/Los_Angeles',
    logoUrl: user.company?.logoUrl ?? user.logoDataUrl ?? null,
    source: 'fallback_profile',
  };
}
