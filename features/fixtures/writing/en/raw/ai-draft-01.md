# Why Accessibility Should Be Part of Every Frontend Project From Day One

Most teams I've worked with treat accessibility like the dentist. Everyone agrees it matters, nobody wants to book the appointment, and when they finally go, the bill is bigger than it needed to be.

I used to be the same. On my early projects, accessibility was a ticket at the bottom of the backlog called "a11y pass" that showed up a week before launch. Then someone ran an audit, found two hundred issues, and we fixed the twenty easiest ones. The rest stayed. This post is about why I stopped working that way and what doing it from the start actually looks like.

## Retrofitting is the expensive path

Fixing accessibility late is costly because the problems aren't in one place. They're spread through every component.

Say you built a custom dropdown out of `div`s with click handlers. It looks great. Late in the project you learn it can't be reached with a keyboard, screen readers announce it as nothing, and it doesn't close on Escape. That dropdown is used on forty screens. Now you have to choose between rewriting it, which risks breaking all forty, or putting ARIA attributes on top and hoping for the best.

If you'd started with a native `<select>`, or with a component that followed the ARIA listbox pattern from its first commit, that problem would never have existed. The cost of getting it right on day one is maybe an extra hour. The cost on day ninety is a week and a regression risk.

## It isn't a small group of users

People picture "accessibility users" as a small slice: blind people with screen readers. That group matters, but the real group is much bigger:

- People who use only a keyboard because of a motor impairment, or because they're power users.
- People with low vision who zoom to 200% or turn on high-contrast modes.
- People with color blindness, around 1 in 12 men.
- People with vestibular disorders who get sick from parallax and big animations.
- People reading your site on a phone in bright sunlight, with one hand, on a bus.

That last group is everyone at some point. Accessible design tends to be better design for all users, because it forces clarity: visible focus states, readable contrast, labels that say what they mean, layouts that survive zoom.

## What "from day one" means in practice

You don't need to be an expert to start. You need a handful of habits.

### Use the right element

This covers more than you'd think. A button is a `<button>`, not a `div` with `onclick`. A link that goes somewhere is an `<a href>`. A form field has a `<label>`. Headings go in order. Native elements give you keyboard support, focus handling, and screen reader semantics for free. Every time you reach for a `div` with a role, ask whether a real element already does the job.

### Make focus visible and logical

Never ship `outline: none` without a replacement. Use `:focus-visible` to style keyboard focus without annoying mouse users. Then unplug your mouse for ten minutes and try to use your app. You'll find modals that don't trap focus, menus you can't escape, and focus that jumps to the top of the page after an action. These are cheap to fix while the component is fresh in your head.

### Pick colors with contrast in mind

Put a contrast checker in your design process, not your QA process. If your brand color fails WCAG AA on white, find that out before it's in fifty mockups. Also never use color as the only signal: an error field should have a message and an icon, not just a red border.

### Respect user settings

`prefers-reduced-motion` and `prefers-color-scheme` are one media query each. Wrap your big animations in a reduced-motion check from the start and you'll never have to hunt for them later.

### Add automated checks to CI

Tools like axe-core can run inside your component tests or end-to-end suite. They won't catch everything (maybe a third of real issues), but they catch the boring ones: missing labels, bad contrast, duplicate IDs. Treat a failure like any other failing test.

## Automated tools aren't enough

The tools find mechanical problems. They can't tell you that your error message makes no sense when read aloud, or that the tab order on your checkout page is confusing. For that, test with a real screen reader. VoiceOver ships with every Mac, and NVDA is free on Windows. Learning the basic commands takes an afternoon. Do it once per major feature and you'll catch things no linter will.

If you can, test with disabled users. Even one session is humbling and useful.

## Start small, but start now

You don't need a perfect score on launch day. You need a baseline that doesn't get worse. Pick the habits above, put one automated check in CI, and do a keyboard pass on every new component before you merge it. In a month it stops feeling like extra work and just becomes how you build things.

Accessibility isn't a feature you add at the end. It's a quality of the code you write every day, like performance or security. The sooner you treat it that way, the cheaper and easier it gets.
