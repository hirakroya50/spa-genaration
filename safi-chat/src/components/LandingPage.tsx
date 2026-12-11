import {
  ArrowRightIcon,
  CheckIcon,
  MessageSquareTextIcon,
  SmartphoneIcon,
  SparklesIcon,
  TimerIcon,
  ZapIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LandingProductDemo } from '@/components/LandingProductDemo'
import { cn } from 'cn'

const industries = ['Restaurants', 'Salons & spas', 'Contractors', 'Clinics', 'Coaches', 'Retail'] as const

const steps = [
  {
    icon: MessageSquareTextIcon,
    title: 'Describe your business',
    text: 'Who you help, what you charge, and the tone you want—like briefing a designer over coffee.',
    accent: 'bg-foreground text-primary-foreground',
  },
  {
    icon: SparklesIcon,
    title: 'Safi drafts your site',
    text: 'Headline, services, testimonials area, and a clear button to call or book—tuned for US customers.',
    accent: 'bg-[oklch(0.48_0.14_42)] text-white',
  },
  {
    icon: TimerIcon,
    title: 'Go live when it feels right',
    text: 'Tweak copy in chat, watch the preview update, then publish through your workspace.',
    accent: 'bg-[oklch(0.78_0.14_75)] text-[oklch(0.22_0.04_255)]',
  },
] as const

const stories = [
  {
    quote:
      'We needed to look legit before a busy season. I described the shop once and had something I was proud to text customers.',
    name: 'Danielle R.',
    role: 'Owner, home bakery · Ohio',
  },
  {
    quote:
      'No dragging boxes around. I asked for a cleaner menu section and insurance note—it just updated on the preview.',
    name: 'Marcus T.',
    role: 'Dental office manager · Arizona',
  },
] as const

const trustPoints = [
  'Free account to start',
  'No coding or design files',
  'Looks great on phones',
  'Your workspace stays private',
] as const

export function LandingPage({
  onSignIn,
  onSignUp,
}: {
  onSignIn: () => void
  onSignUp: () => void
}) {
  return (
    <div className="landing-page min-h-screen antialiased">
      <div className="landing-page__mesh pointer-events-none fixed inset-0" aria-hidden />

      <p className="landing-page__banner landing-page__enter relative px-4 py-2.5 text-center text-sm font-medium text-white">
        <ZapIcon className="mr-1.5 inline size-4 text-amber-300" aria-hidden />
        Launch drop: free workspace — no card, no cringe templates
      </p>

      <div className="relative mx-auto max-w-[1180px] px-5 sm:px-8">
        <header className="landing-page__enter landing-page__nav flex h-[4.5rem] items-center justify-between gap-4">
          <LandingBrand />
          <nav className="hidden items-center gap-8 text-sm font-medium text-zinc-600 md:flex" aria-label="Sections">
            <a href="#how-it-works" className="hover:text-primary transition-colors">
              How it works
            </a>
            <a href="#stories" className="hover:text-primary transition-colors">
              Stories
            </a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Button type="button" variant="ghost" className="rounded-sm text-zinc-700" onClick={onSignIn}>
              Log in
            </Button>
            <Button type="button" variant="gradient" size="lg" className="btn-gradient-shift" onClick={onSignUp}>
              Build my site
              <ArrowRightIcon className="size-4" />
            </Button>
          </div>
        </header>

        <main className="pb-20">
          <section className="grid items-center gap-10 pt-6 pb-16 lg:grid-cols-[minmax(0,1fr)_1.15fr] lg:gap-12 lg:pt-12 lg:pb-24">
            <div className="landing-page__enter landing-page__enter--1 max-w-xl">
              <span className="landing-page__pill inline-flex items-center gap-2 text-sm">
                <span className="landing-page__pill-dot" aria-hidden />
                Built for US shops — powered by assistant-ui chat
              </span>

              <h1 className="landing-page__headline mt-7 text-[2.4rem] leading-[1.08] font-bold tracking-tight text-balance sm:text-[2.9rem] lg:text-[3.35rem]">
                Ship a site that hits different—{' '}
                <span className="landing-page__gradient-text">no agency, no drag-and-drop hell.</span>
              </h1>

              <p className="mt-5 text-lg leading-relaxed text-zinc-600">
                Talk to Safi like a group chat. Get a polished, mobile-ready storefront with real copy and
                CTAs—then iterate while the preview glows in real time.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="gradient"
                  size="lg"
                  className="btn-gradient-shift h-12 w-full sm:w-auto"
                  onClick={onSignUp}
                >
                  Start free today
                  <ArrowRightIcon className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="glass"
                  size="lg"
                  className="h-12 w-full sm:w-auto"
                  onClick={onSignIn}
                >
                  Log in
                </Button>
              </div>

              <ul className="mt-8 grid gap-2.5 sm:grid-cols-2">
                {trustPoints.map((point) => (
                  <li
                    key={point}
                    className="landing-page__trust flex items-start gap-2.5 px-3 py-2 text-sm text-zinc-800"
                  >
                    <CheckIcon className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="landing-page__enter landing-page__enter--2 relative min-w-0">
              <LandingProductDemo />
              <p className="mt-4 text-center text-xs font-medium text-zinc-500">
                Chat on the left · your site on the right — same flow as in app
              </p>
            </div>
          </section>

          <section className="landing-page__enter landing-page__enter--3 py-6">
            <p className="text-center text-xs font-bold tracking-[0.25em] text-zinc-400 uppercase">
              Locals &amp; online brands
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {industries.map((label) => (
                <span key={label} className="landing-page__chip">
                  {label}
                </span>
              ))}
            </div>
          </section>

          <section id="how-it-works" className="mt-20 scroll-mt-28 lg:mt-24">
            <SectionHeader
              title="Conversation → customer-ready in minutes"
              subtitle="The vibe of assistant-ui: a focused chat, a live surface, zero clutter."
            />
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {steps.map((step, i) => (
                <article
                  key={step.title}
                  className={cn(
                    'landing-page__card landing-glass-card group',
                    `landing-page__enter landing-page__enter--${i + 1}`,
                  )}
                >
                  <span
                    className={cn(
                      'flex size-12 items-center justify-center rounded-sm',
                      step.accent,
                    )}
                  >
                    <step.icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-bold tracking-tight text-zinc-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">{step.text}</p>
                </article>
              ))}
            </div>
          </section>

          <section id="stories" className="mt-20 scroll-mt-28 lg:mt-28">
            <SectionHeader
              title="Looks expensive. Feels effortless."
              subtitle="Early workspaces — shared with permission."
            />
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {stories.map((story, i) => (
                <blockquote
                  key={story.name}
                  className={cn(
                    'landing-glass-card landing-page__quote p-8',
                    i === 0 ? 'landing-page__enter landing-page__enter--1' : 'landing-page__enter landing-page__enter--2',
                  )}
                >
                  <p className="text-base leading-relaxed text-zinc-800">&ldquo;{story.quote}&rdquo;</p>
                  <footer className="mt-6 flex items-center gap-3 border-t border-zinc-900/5 pt-5">
                    <span className="bg-foreground text-primary-foreground flex size-10 items-center justify-center rounded-sm font-serif text-sm font-semibold">
                      {story.name[0]}
                    </span>
                    <div>
                      <p className="font-semibold text-zinc-900">{story.name}</p>
                      <p className="text-sm text-zinc-500">{story.role}</p>
                    </div>
                  </footer>
                </blockquote>
              ))}
            </div>
          </section>

          <section className="landing-page__enter landing-page__enter--3 mt-20 lg:mt-28">
            <CtaBand onSignUp={onSignUp} onSignIn={onSignIn} />
          </section>
        </main>

        <footer className="border-t border-zinc-900/5 py-10 text-center text-sm text-zinc-500">
          © {new Date().getFullYear()} SAFI Studio · AI websites for US small businesses
        </footer>
      </div>
    </div>
  )
}

function LandingBrand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="landing-page__logo flex size-10 items-center justify-center text-sm font-black text-white">
        S
      </span>
      <span className="text-lg font-bold tracking-tight text-zinc-900">SAFI Studio</span>
    </div>
  )
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="landing-page__enter mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">{title}</h2>
      <p className="mt-4 text-base text-zinc-600">{subtitle}</p>
    </div>
  )
}

function CtaBand({
  onSignUp,
  onSignIn,
}: {
  onSignUp: () => void
  onSignIn: () => void
}) {
  return (
    <div className="landing-page__cta overflow-hidden px-6 py-14 text-center text-white sm:px-14 sm:py-16">
      <SmartphoneIcon className="mx-auto size-11 opacity-95" aria-hidden />
      <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
        Ready to show up online for real?
      </h2>
      <p className="mx-auto mt-4 max-w-lg text-base text-white/85">
        Free workspace. One conversation. A site you&apos;re actually willing to drop in your bio and Google
        listing.
      </p>
      <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button
          type="button"
          size="lg"
          variant="glass"
          className="h-12 w-full border-2 border-[oklch(0.78_0.14_75)] bg-[oklch(0.78_0.14_75)] text-[oklch(0.2_0.04_255)] hover:bg-[oklch(0.82_0.12_75)] sm:w-auto"
          onClick={onSignUp}
        >
          Create free account
        </Button>
        <button
          type="button"
          className="text-sm font-semibold text-white/90 underline-offset-4 hover:text-white hover:underline"
          onClick={onSignIn}
        >
          I already have an account
        </button>
      </div>
    </div>
  )
}