import { ArrowUpIcon, SparklesIcon, StarIcon } from 'lucide-react'

/** Marketing mock: assistant-ui–style chat + live SPA preview (static). */
export function LandingProductDemo() {
  return (
    <div className="landing-demo" aria-hidden>
      <div className="landing-demo__orb landing-demo__orb--1" />
      <div className="landing-demo__orb landing-demo__orb--2" />

      <div className="landing-demo__shell">
        <div className="landing-demo__titlebar">
          <div className="flex items-center gap-1.5">
            <span className="landing-demo__dot landing-demo__dot--red" />
            <span className="landing-demo__dot landing-demo__dot--amber" />
            <span className="landing-demo__dot landing-demo__dot--green" />
          </div>
          <span className="landing-demo__titlebar-label">SAFI Workspace</span>
          <span className="landing-demo__live">
            <span className="landing-demo__live-pulse" />
            Live preview
          </span>
        </div>

        <div className="landing-demo__split">
          <div className="landing-demo__chat">
            <ChatPanelMock />
          </div>
          <div className="landing-demo__preview">
            <SitePreviewMock />
          </div>
        </div>
      </div>

      <div className="landing-demo__phone">
        <div className="landing-demo__phone-notch" />
        <div className="landing-demo__phone-screen">
          <p className="text-[8px] font-bold tracking-tight text-white/90">Riverside Coffee</p>
          <p className="mt-1 text-[11px] leading-tight font-semibold text-white">
            Order ahead.
            <br />
            Skip the line.
          </p>
          <span className="landing-demo__phone-cta mt-2 inline-block px-2 py-0.5 text-[7px] font-bold text-[oklch(0.22_0.04_255)]">
            Menu →
          </span>
        </div>
      </div>
    </div>
  )
}

function ChatPanelMock() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="landing-demo__chat-header">
        <SparklesIcon className="size-3 text-[oklch(0.48_0.14_42)]" />
        <span>Chat with Safi</span>
      </div>

      <div className="landing-demo__messages flex-1 space-y-3 overflow-hidden p-3">
        <div className="landing-demo__bubble landing-demo__bubble--user">
          Caf&#233; in Austin — cozy, indie, open 7am. Hero should scream &ldquo;best latte in town&rdquo;
          and we need pickup orders.
        </div>
        <div className="landing-demo__bubble landing-demo__bubble--assistant">
          On it — drafting hero, menu grid, and a sticky order button. Watch the preview update on the
          right.
        </div>
        <div className="landing-demo__tool-chip">
          <span className="landing-demo__tool-shimmer" />
          Updating site preview…
        </div>
      </div>

      <div className="p-3 pt-0">
        <div className="landing-demo__composer">
          <p className="landing-demo__composer-text text-[10px] text-zinc-500/90 px-1">
            Make the hero more playful…
          </p>
          <div className="flex items-center justify-end">
            <span className="landing-demo__composer-send">
              <ArrowUpIcon className="size-3 text-white" />
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function SitePreviewMock() {
  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <div className="landing-demo__site-nav">
        <span className="text-[11px] font-bold tracking-tight">Riverside Coffee</span>
        <span className="landing-demo__site-pill">Order pickup</span>
      </div>

      <div className="landing-demo__site-hero">
        <p className="text-[8px] font-semibold tracking-[0.2em] text-amber-200 uppercase">
          Austin · Open now
        </p>
        <h3 className="mt-1 max-w-[14ch] text-lg leading-[1.1] font-bold tracking-tight text-white">
          Your morning ritual, upgraded.
        </h3>
        <p className="mt-1.5 max-w-[20ch] text-[9px] leading-snug text-white/80">
          Small-batch espresso, flaky pastries, zero awkward small talk.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="landing-demo__site-btn landing-demo__site-btn--solid text-[8px]">See menu</span>
          <span className="landing-demo__site-btn landing-demo__site-btn--ghost text-[8px]">
            Directions
          </span>
        </div>
      </div>

      <div className="landing-demo__site-rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <StarIcon key={i} className="size-2.5 fill-amber-400 text-amber-400" />
        ))}
        <span className="text-[9px] font-medium text-zinc-700">4.9 · 200+ locals</span>
      </div>

      <div className="landing-demo__bento grid flex-1 grid-cols-3 gap-1.5 p-2.5">
        {[
          { label: 'Honey oat latte', tone: 'a' },
          { label: 'Seasonal pour-over', tone: 'b' },
          { label: 'Morning pastry box', tone: 'c' },
        ].map((item) => (
          <div
            key={item.label}
            className={`landing-demo__bento-card landing-demo__bento-card--${item.tone}`}
          >
            <p className="mt-auto text-[7px] leading-tight font-semibold text-zinc-800">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}