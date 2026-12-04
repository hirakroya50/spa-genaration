import { Building2Icon, ScissorsIcon, UtensilsCrossedIcon, WrenchIcon } from 'lucide-react'
import { ThreadPrimitive } from '@assistant-ui/react'

const starters = [
  {
    icon: UtensilsCrossedIcon,
    title: 'Neighborhood restaurant',
    prompt:
      'Build a website for a family-owned restaurant in Denver. Warm, welcoming tone. Include hours, menu highlights, reservations, and directions.',
  },
  {
    icon: ScissorsIcon,
    title: 'Hair salon & spa',
    prompt:
      'Create a site for a modern hair salon and spa in Atlanta. Premium but friendly. Services, pricing overview, booking CTA, and a short About section.',
  },
  {
    icon: WrenchIcon,
    title: 'Home services contractor',
    prompt:
      'Website for a licensed HVAC and plumbing company serving suburban Chicago. Trust-focused copy, service area, emergency line, and customer reviews section.',
  },
  {
    icon: Building2Icon,
    title: 'Professional practice',
    prompt:
      'Site for a dental practice in Phoenix. Clean and reassuring. Insurance accepted, new patient info, team intro, and a clear phone number button.',
  },
] as const

export function BuilderWelcome() {
  return (
    <div className="builder-welcome aui-thread-welcome-root mb-6 flex flex-col gap-8 px-2">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-xs font-bold tracking-[0.25em] text-violet-600 uppercase">
          Your workspace
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-balance md:text-4xl">
          Let&apos;s build something{' '}
          <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
            worth sharing
          </span>
        </h1>
        <p className="text-muted-foreground mx-auto mt-3 max-w-md text-base leading-relaxed">
          Share your business name, location, and what makes you different. I&apos;ll draft a live
          preview you can refine in plain English.
        </p>
      </div>

      <div className="mx-auto grid w-full max-w-2xl gap-3 sm:grid-cols-2">
        {starters.map((item) => (
          <ThreadPrimitive.Suggestion
            key={item.title}
            prompt={item.prompt}
            send
            className="builder-welcome__starter group flex gap-3 border border-border/80 p-4 text-left focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/15 to-fuchsia-500/10 text-violet-600">
              <item.icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-foreground">{item.title}</span>
              <span className="text-muted-foreground mt-1 line-clamp-2 text-xs leading-relaxed">
                {item.prompt.slice(0, 72)}…
              </span>
            </span>
          </ThreadPrimitive.Suggestion>
        ))}
      </div>

      <p className="text-muted-foreground text-center text-xs">
        Or type your own brief below — include city, services, and how customers should contact you.
      </p>
    </div>
  )
}