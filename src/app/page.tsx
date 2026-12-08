import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requiredWorkspaceSetup } from '@/lib/workspace-onboarding';
import { getCurrentUser } from '@/lib/auth';
import { getPublicPlanPrice } from '@/services/public-plan-price';
import ZoomableScreenshot from '@/components/landing/ZoomableScreenshot';

const features = [
  { title: 'Win the project', description: 'Keep leads, proposals and signed contracts with the client record.' },
  { title: 'Invoice in your own brand', description: 'Send project invoices and set up recurring invoices for ongoing work.' },
  { title: 'Collect payment through Stripe', description: 'Process online payments through your connected Stripe account. Record Venmo, Zelle and check payments manually.' },
  { title: 'Book the next conversation', description: 'Share a time-zone-aware booking page, embed it on your site and connect Google Calendar.' },
  { title: 'Give clients one place to return', description: 'Share a client portal for invoices, documents and online payment links.' },
  { title: 'Keep the team in the loop', description: 'Use role-based access, client history and reporting as your workload grows.' },
];

const heroChecklist = [
  'Send branded invoices and get paid online',
  'Create proposals and contracts with e-signature',
  'Track leads, clients, proposals, contracts and appointments all in one place',
  'Share booking links with real-time availability',
];

const benefitCards = [
  {
    title: 'Lead To Cash',
    body: 'Capture leads, send proposals, sign contracts, and invoice from one workflow.',
    tone: 'bg-[#fef3c7] border-amber-200',
  },
  {
    title: 'Your Stripe Account',
    body: 'Collect online payments through your own Stripe account with no added ClientWave platform commission.',
    tone: 'bg-[#dbeafe] border-blue-200',
  },
  {
    title: 'Client Scheduling',
    body: 'Share a time-zone-aware booking page, embed it on your website and sync with Google Calendar.',
    tone: 'bg-[#dcfce7] border-emerald-200',
  },
];

const useCases = ['Independent web designers', 'Freelance developers', 'Small digital agencies'];

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user && requiredWorkspaceSetup(user)) redirect('/onboarding');
  const primaryHref = user ? '/dashboard' : '/login';
  const primaryLabel = user ? 'Go to Dashboard' : 'Start your 30-day trial';
  const proPrice = await getPublicPlanPrice();

  return (
    <div className="min-h-[calc(100vh-85px)] w-full -mt-px pt-px bg-[#d8e6f2] text-zinc-900">
      <section className="bg-[#d8e6f2]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="space-y-10">
            <div className="space-y-6">
              <span className="inline-flex rounded-full border border-zinc-900/20 bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-700">
                30 Day Pro Trial
              </span>
              <h1 className="text-4xl font-black leading-[0.95] tracking-tight text-zinc-900 sm:text-6xl">
                From first enquiry to paid invoice. Built for web designers and small agencies.
              </h1>
              <p className="max-w-xl text-base text-zinc-700 sm:text-lg">Keep your proposals, contracts, invoices and client payments in one workspace, from a new website project to an ongoing retainer.</p>
              <div className="flex flex-wrap items-center gap-4">
                <Link href={primaryHref} className="btn-ui btn-ui-primary btn-ui-lg">{primaryLabel}</Link>
                <p className="text-base font-semibold text-zinc-900">{proPrice ? `30 days free. Then ${proPrice}/month. Cancel anytime.` : '30 days free. Review the Pro price before subscribing.'}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="#pricing" className="rounded-lg border border-zinc-400 bg-white px-5 py-3 font-semibold">See pricing</Link>
                <Link href="#workflow" className="px-3 py-3 font-semibold underline">See the workflow</Link>
                <Link href="/free-invoice-generator" className="px-3 py-3 font-semibold underline">Create a free invoice</Link>
              </div>
              <ul className="max-w-xl space-y-2 text-sm text-zinc-800">
                {heroChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-0.5 text-green-600">{String.fromCharCode(10003)}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <h2 className="text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl">Why ClientWave?</h2>
              <p className="text-base text-zinc-700 sm:text-lg">
                Manage a website build or monthly retainer without re-entering client details across separate sales and invoicing tools.
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {benefitCards.map((card) => (
                  <div key={card.title} className={`rounded-xl border p-3 ${card.tone}`}>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Benefit</p>
                    <p className="mt-1 text-base font-bold text-zinc-900">{card.title}</p>
                    <p className="mt-1 text-sm text-zinc-700">{card.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="workflow" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-start">
            <div className="relative">
              <h3 className="mb-2 text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
                See how a client project moves forward
              </h3>
              <p className="mb-4 text-sm text-zinc-700 sm:text-base">
                Capture an enquiry, send a proposal and contract, then invoice the work. Keep the client record and payment status together as the project progresses.
              </p>
              <ZoomableScreenshot
                src="/screenshot-dashboard.png"
                alt="Sample ClientWave dashboard with fictional workspace data"
                width={2670}
                height={1979}
                priority
                frameClassName="border-zinc-900/20 shadow-2xl"
              />
              <p className="mt-3 text-sm text-zinc-600">Product screenshot using a fictional sample workspace. This is a workflow preview, not a customer testimonial.</p>
              <div className="pointer-events-none absolute -bottom-3 -left-3 h-20 w-20 rounded-2xl bg-sky-200/70 blur-2xl" />
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 shadow-sm">
              <ul className="space-y-2 text-sm text-zinc-800">
                {features.map((feature) => (
                  <li key={feature.title} className="flex items-start gap-2">
                    <span className="mt-0.5 text-green-600">{String.fromCharCode(10003)}</span>
                    <span>
                      <strong className="font-semibold text-zinc-900">{feature.title}</strong>
                      <span className="block text-zinc-700">{feature.description}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#0b1f2f] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-200">One connected workflow</p>
              <h3 className="text-3xl font-black leading-tight">From your first lead to final payment.</h3>
              <p className="max-w-md text-sm text-zinc-200">
                Move from enquiry to proposal, signed agreement and invoice, with scheduling and client history alongside the work.
              </p>
            </div>
            <div className="grid gap-2 text-3xl font-light leading-tight text-zinc-100 sm:grid-cols-2">
              <p>Capture the lead</p>
              <p>Send the proposal</p>
              <p>Sign the contract</p>
              <p>Invoice the work</p>
              <p>Collect payment</p>
              <p>Keep the history</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f7fbff]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:px-8">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-700">Advanced Scheduling</p>
            <h3 className="text-3xl font-black leading-tight text-zinc-900 sm:text-4xl">
              Share one booking page that respects time zones, embeds anywhere, and stays synced with Google Calendar.
            </h3>
            <p className="max-w-xl text-sm text-zinc-700 sm:text-base">
              ClientWave gives you a public scheduling page that automatically presents slots in the viewer&apos;s own time zone,
              can be embedded on your website, and keeps bookings aligned with your Google Calendar so availability stays current.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Embeddable</p>
                <p className="mt-2 text-sm text-zinc-700">
                  Publish a direct booking page or drop the scheduler into your site without sending people to another tool.
                </p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">Google Sync</p>
                <p className="mt-2 text-sm text-zinc-700">
                  Bookings flow into Google Calendar and connected availability changes stay reflected inside ClientWave.
                </p>
              </div>
              <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">Time Zone Aware</p>
                <p className="mt-2 text-sm text-zinc-700">
                  Visitors see appointment times in their own location while your schedule stays anchored to your configured time zone.
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <ZoomableScreenshot
              src="/screenshot-booking-public-4.png"
              alt="ClientWave public booking page with timezone-aware scheduling"
              width={1440}
              height={760}
              frameClassName="border-sky-200 shadow-2xl"
            />
            <div className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-full bg-sky-200/60 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-6 left-8 h-28 w-28 rounded-full bg-emerald-200/50 blur-3xl" />
          </div>
        </div>
      </section>

      <section className="bg-[#f3efe7]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="space-y-6 text-center">
            <h3 className="text-3xl font-black text-zinc-900">For your next website build or monthly retainer.</h3>
            <p className="mx-auto max-w-2xl text-sm text-zinc-700">
              A focused workspace for independent designers, developers and small agencies managing client projects and repeat work.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {useCases.map((useCase) => (
                <div key={useCase} className="rounded-2xl border border-zinc-200 bg-white px-4 py-6 text-sm font-semibold text-zinc-800 shadow-sm">
                  {useCase}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#c8d7ea]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-600">Billing That Closes</p>
              <h3 className="text-3xl font-black text-zinc-900">Win the work, send the invoice, and get paid without stitching together extra tools.</h3>
              <p className="text-sm text-zinc-700">
                ClientWave keeps proposals, contracts, invoices, and recurring payments in one connected workflow so signed work
                turns into collected revenue faster.
              </p>
              <p className="text-sm text-zinc-700">
                Payments run through your connected Stripe account, with no extra platform commission layer on top. You decide
                whether to absorb Stripe processing fees or pass them through to the client.
              </p>
              <p className="text-sm text-zinc-700">
                Turn on the payment methods you want to accept, offer alternatives like Venmo, Zelle, and check, mark offline
                invoices as paid, and handle refunds from the same place.
              </p>
              <p className="text-sm font-semibold text-zinc-800">
                Flexible payment controls, recurring billing, and built-in refund handling make this one of ClientWave&apos;s
                strongest selling points.
              </p>
            </div>
            <ZoomableScreenshot
              src="/screenshot-invoices.png"
              alt="ClientWave invoices and payment workflow"
              width={1200}
              height={760}
              frameClassName="border-zinc-300"
            />
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
            <ZoomableScreenshot
              src="/screenshot-reporting.png"
              alt="ClientWave reporting dashboard"
              width={1200}
              height={760}
              frameClassName="border-zinc-200"
            />
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-600">Reporting</p>
              <h3 className="text-3xl font-black text-zinc-900">See business performance at a glance.</h3>
              <p className="text-sm text-zinc-700">
                Track revenue trends, payment outcomes, clients and team activity from a single dashboard so you can make faster decisions.
              </p>
              <p className="text-sm font-semibold text-zinc-800">
                See what has been paid and what is still outstanding.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-black">Know the price before you start.</h2>
          <p className="mt-3 text-base text-zinc-700">Try Pro for 30 days. Review the monthly amount before subscribing.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-zinc-300 p-6">
              <h3 className="text-xl font-bold">Free</h3>
              <p className="mt-3 text-3xl font-black">$0</p>
              <p className="mt-3 text-base text-zinc-700">Start with the Free plan. Your Plan card shows your current access and upgrade options.</p>
              <Link href={primaryHref} className="mt-6 inline-flex rounded-lg border border-zinc-400 px-5 py-3 font-semibold">{user ? 'View your workspace' : 'Create an account'}</Link>
            </div>
            <div className="rounded-2xl border-2 border-sky-700 bg-sky-50 p-6">
              <h3 className="text-xl font-bold">Pro</h3>
              <p className="mt-3 text-3xl font-black">{proPrice ?? 'Price temporarily unavailable'}{proPrice && <span className="text-base font-normal"> / month</span>}</p>
              <p className="mt-3 text-base text-zinc-700">Unlimited clients, with proposals, contracts, recurring invoices, scheduling and your client portal in one workspace.</p>
              <p className="mt-3 text-base text-zinc-700">30-day Pro trial. Cancel anytime. Stripe processing fees are separate; ClientWave adds no platform commission to your invoice payments.</p>
              <Link href={primaryHref} className="btn-ui btn-ui-primary mt-6 inline-flex px-5 py-3">{primaryLabel}</Link>
            </div>
          </div>
          <div className="mt-8 rounded-xl border border-zinc-200 p-5">
            <h3 className="text-lg font-bold">What about contracts and signatures?</h3>
            <p className="mt-2 text-base text-zinc-700">Clients can review and sign documents digitally. Need specific signing records or compliance documentation? <Link href="/contact" className="underline">Contact us</Link> to confirm those requirements before relying on the signing workflow.</p>
          </div>
          <p className="mt-6 text-sm text-zinc-600">Already subscribed? Your existing subscription terms apply. Review the amount shown at checkout before paying.</p>
        </div>
      </section>

      <section className="bg-[#0b1f2f] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="p-8 text-center">
            <h3 className="text-3xl font-black">Bring your next client project into ClientWave.</h3>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-zinc-200">
              Try the lead-to-payment workflow with your next website build or retainer.
            </p>
            <div className="mt-6">
              <Link
                href={primaryHref}
                className="btn-ui btn-ui-primary btn-ui-lg inline-flex items-center justify-center text-sm shadow-sm"
              >
                {primaryLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
            <div className="space-y-3">
              <p className="text-2xl font-black text-zinc-900">ClientWave</p>
              <p className="text-sm text-zinc-600">
                Business management suite for freelancers, agencies, and service teams.
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Product</p>
              <p className="text-sm text-zinc-700">Invoices</p>
              <p className="text-sm text-zinc-700">Proposals</p>
              <p className="text-sm text-zinc-700">Contracts</p>
              <p className="text-sm text-zinc-700">Scheduling</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Company</p>
              <Link href="#pricing" className="block text-sm text-zinc-700 hover:underline">Pricing</Link>
              <Link href="/contact" className="block text-sm text-zinc-700 hover:underline">Contact</Link>
              <Link href="/privacy-policy" className="block text-sm text-zinc-700 hover:underline">Privacy Policy</Link>
              <Link href="/terms-of-service" className="block text-sm text-zinc-700 hover:underline">Terms of Service</Link>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Resources</p>
              <Link href="/free-invoice-generator" className="block text-sm text-zinc-700 hover:underline">Free invoice generator</Link>
              <Link href="/docs" className="block text-sm text-zinc-700 hover:underline">Documentation</Link>
              <Link href="/docs/faq" className="block text-sm text-zinc-700 hover:underline">FAQ</Link>
              <Link href="/contact" className="block text-sm text-zinc-700 hover:underline">Support</Link>

            </div>
          </div>
          <div className="mt-8 border-t border-zinc-200 pt-4 text-xs text-zinc-500">
            © {new Date().getFullYear()} ClientWave. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
