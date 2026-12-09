type PlaybookMatch = {
  text: string;
  sources: string[];
};

type SupportPlaybook = {
  id: string;
  sources: string[];
  patterns: RegExp[];
  response: string;
};

const HOW_TO_PREFIX = /\b(how\s+do\s+i|how\s+to|steps?\s+to|walk\s+me\s+through)\b/i;

const PLAYBOOKS: SupportPlaybook[] = [
  {
    id: 'free-public-invoice',
    sources: ['docs/invoices.md', 'docs/faq.md'],
    patterns: [/\bfree\b.*\binvoice\b/i, /\binvoice\s+(generator|creator)\b/i, /\binvoice\b.*\bwithout\s+(?:an?\s+)?(?:account|login|signing in)\b/i],
    response: 'Open /free-invoice-generator. Enter your business and client names, add line items and any tax, then review the live preview and click Download PDF. No login or signup is required. Amounts are in USD. Your draft stays in this browser tab and is not saved or emailed; refreshing clears it. Use a ClientWave account if you need saved clients, email sending or online payments.',
  },
  {
    id: 'support-ticketing',
    sources: ['docs/support.md', 'docs/api-reference.md'],
    patterns: [/\btickets?\b/i, /\bticketing\b/i],
    response:
      'ClientWave does not currently provide a support-ticketing integration or a ticketing API. ' +
      'For help with ClientWave, email support@clientwave.app with the screen name, what you tried, and the error you received. ' +
      'Which ticketing system do you want to connect, and should it create tickets or sync their status?',
  },
  {
    id: 'service-pricing',
    sources: ['docs/faq.md'],
    patterns: [/\b(cost|pricing|price|how much)\b/i],
    response:
      'ClientWave has Free and Pro plans and a 30-day Pro trial. Open the public homepage and choose See pricing to review the current Pro monthly amount. ' +
      'I cannot verify the current Pro price from this chat. ' +
      'If you manage the workspace and see Upgrade Plan, go to Dashboard > Settings > Plan and click Upgrade Plan. ' +
      'The Upgrade to ClientWave Pro screen shows the monthly amount before you pay; opening it does not purchase a subscription. ' +
      'If you are a team member or a client paying an invoice, ask the workspace owner about the plan. ' +
      'Are you asking about a ClientWave subscription or a service on an invoice?',
  },
  {
    id: 'technical-support',
    sources: ['docs/support.md'],
    patterns: [/\b(tech(?:nical)? support|contact support|human support|customer support)\b/i, /^support[?.!]*$/i],
    response:
      'For technical help with ClientWave, email support@clientwave.app. Include the screen name, the action you tried, and any error message so support can investigate. ' +
      'Which screen are you on, and what happens when you try the action? Do not send passwords, payment details, or private portal links.',
  },
  {
    id: 'create-invoice',
    sources: ['docs/invoices.md', 'docs/quick-start.md', 'docs/faq.md'],
    patterns: [
      /\b(create|new)\s+invoice\b/i,
      /\bhow\s+do\s+i\s+(create|make)\s+an?\s+invoice\b/i,
    ],
    response:
      'To create an invoice in ClientWave:\n' +
      '1. Go to Dashboard > Invoices.\n' +
      '2. Click New Invoice.\n' +
      '3. Select the client.\n' +
      '4. Add line items and pricing.\n' +
      '5. Set issue date/due date and notes if needed.\n' +
      '6. Click Send Invoice.',
  },
  {
    id: 'create-proposal',
    sources: ['docs/proposals.md', 'docs/faq.md'],
    patterns: [
      /\b(create|new)\s+proposal\b/i,
      /\bhow\s+do\s+i\s+(create|make)\s+an?\s+proposal\b/i,
    ],
    response:
      'To create a proposal in ClientWave:\n' +
      '1. Go to Dashboard > Proposals.\n' +
      '2. Click New proposal.\n' +
      '3. Select the client.\n' +
      '4. Enter the proposal title and details (description/scope).\n' +
      '5. Add line items and pricing.\n' +
      '6. Set Valid Until if needed, then Save/Send the proposal.',
  },
  {
    id: 'create-contract',
    sources: ['docs/contracts.md', 'docs/faq.md'],
    patterns: [
      /\b(create|new)\s+contract\b/i,
      /\bhow\s+do\s+i\s+(create|make)\s+an?\s+contract\b/i,
    ],
    response:
      'To create a contract in ClientWave:\n' +
      '1. Go to Dashboard > Contracts.\n' +
      '2. Click New Contract.\n' +
      '3. Select the client.\n' +
      '4. Enter contract details and terms.\n' +
      '5. Add scope/line items if needed.\n' +
      '6. Save and send for signature.',
  },
  {
    id: 'create-client',
    sources: ['docs/clients.md', 'docs/quick-start.md'],
    patterns: [
      /\b(add|create|new)\s+client\b/i,
      /\bhow\s+do\s+i\s+(add|create)\s+a\s+client\b/i,
    ],
    response:
      'To add a client in ClientWave:\n' +
      '1. Go to Dashboard > Clients.\n' +
      '2. Click New Client.\n' +
      '3. Enter client/company contact details.\n' +
      '4. Add notes or tags if needed.\n' +
      '5. Click Save.',
  },
  {
    id: 'mark-invoice-paid',
    sources: ['docs/invoices.md', 'docs/faq.md'],
    patterns: [
      /\bmark\s+invoice\s+paid\b/i,
      /\bhow\s+do\s+i\s+mark\s+an?\s+invoice\s+as\s+paid\b/i,
    ],
    response:
      'To mark an invoice as paid manually:\n' +
      '1. Go to Dashboard > Invoices.\n' +
      '2. Open the invoice row actions.\n' +
      '3. Click Mark Paid.\n' +
      '4. Select payment method/date as prompted.\n' +
      '5. Confirm to update invoice status and reporting.',
  },
  {
    id: 'booking-availability',
    sources: ['docs/google-calendar-setup.md', 'docs/quick-start.md', 'docs/faq.md'],
    patterns: [
      /\b(set|manage|update)\s+availability\b/i,
      /\bbooking\s+settings\b/i,
      /\bhow\s+do\s+i\s+set\s+my\s+availability\b/i,
    ],
    response:
      'To set scheduling availability:\n' +
      '1. Go to Dashboard > Settings > Scheduling.\n' +
      '2. Enable your available days and time windows.\n' +
      '3. Set meeting types and meeting length.\n' +
      '4. Optionally connect Google separately in Settings > Integrations if you want conflict blocking.\n' +
      '5. Click Save.',
  },
  {
    id: 'create-recurring-invoice',
    sources: ['docs/invoices.md', 'docs/faq.md'],
    patterns: [
      /\b(recurring|repeat)\s+invoice\b/i,
      /\bhow\s+do\s+i\s+create\s+a\s+recurring\s+invoice\b/i,
    ],
    response:
      'To create a recurring invoice:\n' +
      '1. Go to Dashboard > Invoices.\n' +
      '2. Click New Invoice.\n' +
      '3. Select the client and add items.\n' +
      '4. Enable Recurring.\n' +
      '5. Set interval and schedule options.\n' +
      '6. Click Send Invoice.',
  },
  {
    id: 'resend-invoice',
    sources: ['docs/invoices.md', 'docs/faq.md'],
    patterns: [
      /\b(resend|send\s+again)\s+invoice\b/i,
      /\binvoice\s+reminder\b/i,
      /\bhow\s+do\s+i\s+resend\s+an?\s+invoice\b/i,
    ],
    response:
      'To resend an invoice:\n' +
      '1. Go to Dashboard > Invoices.\n' +
      '2. Find the invoice row in the table.\n' +
      '3. Select Send or Resend on the invoice row.\n' +
      '4. Choose Send email now or Send as Reminder. If you already shared the invoice yourself, choose Mark as sent manually.',
  },
  {
    id: 'refund-invoice',
    sources: ['docs/invoices.md', 'docs/troubleshooting.md'],
    patterns: [
      /\brefund\b.*\binvoice\b/i,
      /\bhow\s+do\s+i\s+refund\b/i,
      /\bpartial\s+refund\b/i,
    ],
    response:
      'To refund an invoice payment:\n' +
      '1. Go to Dashboard > Invoices.\n' +
      '2. Open the paid invoice.\n' +
      '3. Use the Refund action.\n' +
      '4. Enter refund amount and confirm.\n' +
      '5. Verify updated payment/refund status in reporting.',
  },
  {
    id: 'connect-stripe',
    sources: ['docs/account-setup.md', 'docs/faq.md'],
    patterns: [
      /\bconnect\s+stripe\b/i,
      /\bstripe\s+setup\b/i,
      /\bhow\s+do\s+i\s+set\s+up\s+stripe\b/i,
    ],
    response:
      'To connect Stripe:\n' +
      '1. Go to Dashboard > Settings > Business.\n' +
      '2. Open the Stripe/Payments section.\n' +
      '3. Click Connect Stripe.\n' +
      '4. Complete Stripe onboarding.\n' +
      '5. Return to Settings and confirm account is connected.',
  },
  {
    id: 'set-stripe-fees',
    sources: ['docs/invoices.md', 'docs/faq.md'],
    patterns: [
      /\bclient\s+pays?\s+stripe\s+fees?\b/i,
      /\bprocessing\s+fees?\b/i,
      /\bstripe\s+fee\s+responsibility\b/i,
    ],
    response:
      'To control who pays Stripe processing fees:\n' +
      '1. Go to Dashboard > Settings > Business.\n' +
      '2. Open payment settings.\n' +
      '3. Set Stripe fee responsibility (Business absorbs or Client pays).\n' +
      '4. Click Save.\n' +
      '5. Send a new invoice to apply updated checkout behavior.',
  },
  {
    id: 'client-portal-access',
    sources: ['docs/clients.md', 'docs/faq.md', 'docs/support.md'],
    patterns: [
      /\b(client|public)\s+portal\b/i,
      /\baccess\s+client\s+portal\b/i,
      /\bview\s+public\s+portal\b/i,
    ],
    response:
      'To share client portal access:\n' +
      '1. Go to Dashboard > Clients.\n' +
      '2. Open the client record.\n' +
      '3. Use the portal access/link action.\n' +
      '4. Copy the portal link or send it by email.\n' +
      '5. Client can view invoices, documents, and payments from that portal.',
  },
  {
    id: 'share-booking-link',
    sources: ['docs/google-calendar-setup.md', 'docs/quick-start.md'],
    patterns: [
      /\bshare\s+booking\s+link\b/i,
      /\bembed\s+booking\b/i,
      /\bbooking\s+widget\b/i,
    ],
    response:
      'To share your booking page or embed widget:\n' +
      '1. Go to Dashboard > Settings > Scheduling.\n' +
      '2. Open the Share & Embed section.\n' +
      '3. Copy your public booking link.\n' +
      '4. Copy the embed code snippet if you want it on your website.\n' +
      '5. Paste the link/snippet where you want clients to book.',
  },
  {
    id: 'connect-google-calendar',
    sources: ['docs/google-calendar-setup.md', 'docs/faq.md'],
    patterns: [
      /\bgoogle\s+calendar\s+sync\b/i,
      /\bconnect\s+google\s+calendar\b/i,
      /\bsync\s+calendar\b/i,
    ],
    response:
      'To connect Google Calendar for scheduling sync:\n' +
      '1. Go to Dashboard > Settings > Integrations.\n' +
      '2. In the Google section, click Connect.\n' +
      '3. Sign in to Google and grant permissions.\n' +
      '4. Return to ClientWave and confirm it shows connected.\n' +
      '5. In the same Integrations tab, choose whether outgoing email should send from Gmail or ClientWave.\n' +
      '6. Then go to Settings > Scheduling if you want to adjust booking availability.',
  },
  {
    id: 'create-lead',
    sources: ['docs/opportunities.md', 'docs/quick-start.md'],
    patterns: [
      /\b(add|create|new)\s+lead\b/i,
      /\bhow\s+do\s+i\s+add\s+a\s+lead\b/i,
    ],
    response:
      'To create a lead:\n' +
      '1. Go to Dashboard > Leads.\n' +
      '2. Click Add Lead.\n' +
      '3. Enter lead contact and business details.\n' +
      '4. Set status/source if needed.\n' +
      '5. Click Save.',
  },
  {
    id: 'convert-lead-to-client',
    sources: ['docs/opportunities.md', 'docs/clients.md'],
    patterns: [
      /\bconvert\s+lead\s+to\s+client\b/i,
      /\bturn\s+lead\s+into\s+client\b/i,
    ],
    response:
      'To convert a lead to a client:\n' +
      '1. Go to Dashboard > Leads.\n' +
      '2. Open the lead record.\n' +
      '3. Click Convert to Client.\n' +
      '4. Confirm client details.\n' +
      '5. Save to create the client record.',
  },
  {
    id: 'create-opportunity',
    sources: ['docs/opportunities.md', 'docs/faq.md'],
    patterns: [
      /\b(add|create|new)\s+opportunit(y|ies)\b/i,
      /\bhow\s+do\s+i\s+create\s+an?\s+opportunity\b/i,
    ],
    response:
      'To create an opportunity:\n' +
      '1. Go to Dashboard > Opportunities.\n' +
      '2. Click New Opportunity.\n' +
      '3. Select the client.\n' +
      '4. Enter value, stage, and expected close details.\n' +
      '5. Click Save.',
  },
  {
    id: 'void-invoice',
    sources: ['docs/invoices.md', 'docs/troubleshooting.md'],
    patterns: [
      /\bvoid\s+invoice\b/i,
      /\bunvoid\s+invoice\b/i,
    ],
    response:
      'To void or unvoid an invoice:\n' +
      '1. Go to Dashboard > Invoices.\n' +
      '2. Use filters to view active or voided invoices.\n' +
      '3. Open row Actions.\n' +
      '4. Click Void (or Unvoid on a voided invoice).\n' +
      '5. Confirm the action.',
  },
];

export const isHowToQuery = (message: string) => HOW_TO_PREFIX.test(message);

export const findSupportPlaybookResponse = (message: string): PlaybookMatch | null => {
  const normalized = message.trim().toLowerCase();
  for (const playbook of PLAYBOOKS) {
    if (playbook.patterns.some((pattern) => pattern.test(normalized))) {
      return { text: playbook.response, sources: playbook.sources };
    }
  }
  return null;
};

export const hasVagueHowToLanguage = (value: string) => {
  const normalized = value.toLowerCase();
  const banned = [
    'or similar',
    'typically',
    'usually',
    'might',
    'may vary',
    'check the help section',
    'similar button',
  ];
  return banned.some((phrase) => normalized.includes(phrase));
};
