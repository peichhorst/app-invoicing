// Shared embed snippet generator for scheduling widget
type EmbedSnippetOptions = {
  userId: string;
  meetingTypes?: string[];
  baseUrl?: string;
  timeZone?: string | null;
};

export function getEmbedSnippet({
  userId,
  meetingTypes = ['phone', 'video', 'inperson'],
  baseUrl,
  timeZone,
}: EmbedSnippetOptions) {
  const timeZoneAttr = timeZone?.trim() ? ` data-time-zone="${timeZone.trim()}"` : '';
  return `<script src="${baseUrl || process.env.NEXT_PUBLIC_URL || 'https://clientwave-scheduling.vercel.app'}/embed.js" data-user-id="${userId}"${timeZoneAttr}></script>\n<div id="clientwave-scheduler"></div>`;
}
