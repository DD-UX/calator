# What's next

Here is a full list of things I would love to do next if this were a real product, but considering the given design system.

## Product

- **Guest checkout:** allow booking a stay without an account.
- **OTP login:** lightweight, secure sign-in in place of the demo cookie identity.
- **Anonymous favorites:** for logged-out visitors, store favorites in the browser
  (local storage); reconcile into the account on sign-up.
- **My bookings / trips hub:** the list of stays already booked, with the next
  upcoming one pinned above the rest. From a booking's details, download the
  confirmation and all its details, including host contact details.
- **"Lobby" landing screen**, booking.com-style: location, dates and guests prominent
  up top. Below it, one row per stay type, in the same order as the type filter:
  instead of a carousel, the first 4 / 3 / 2 stays for that type (desktop / tablet /
  mobile) plus a link to explore more of that type in that location on `/stays`.
  Anonymous visitors see a random world location per type; logged-in visitors see a
  recurring/recent one.
- **Stay comparison, atomic:** from a stay's details page, compare it against another
  single stay.
- **Stay comparison, multi:** select several stays, chart them against customizable
  filters, with AI inferring the best pick from the visitor's preferences.
- **Host messaging:** a chat between guest and host once a booking is reserved, so
  either side can propose a new date and the other can accept.
- **AI concierge chat:** describe what you want, get back a short, vetted, low-noise
  list to pick from. Needs a vector representation of places (fed by general place
  data) to infer "taste" well.
- **Save last payment used**, so checkout doesn't ask for the same card twice.
- **A payment methods section** in the account area, separate from checkout.
- **A default payment method**, preselected at checkout, changeable from the same
  section.

## UX/UI

- **Date range picker on `/stays`:** currently only available on the stay details
  page.
- **Persist the selected date range** from `/stays` into the stay details page when
  opening a card from search results.
- **Predictive locations:** autocomplete on the location field in the filters.
- **Persistent search:** desktop, always visible in the top bar; mobile, a CTA that
  expands the top bar into a full search input.
- **Sticky filters module** while scrolling through stay results.
- **Paginate favorites** instead of loading the full list at once.
- **Contextual CTA on each favorite**, at the bottom of the card: if the stay hasn't
  been booked, `Reserve`; if it has and the trip is still upcoming, `My reserve`
  (opens that booking); if it has and the trip already happened, `Reserve again`.
- **Command-triggered navigation** for desktop accessibility (⌘K-style), same idea as
  [ramps-web.vercel.app/bills](https://ramps-web.vercel.app/bills).
- **Dark theme by OS setting:** detect `prefers-color-scheme` as the default, rather
  than always opening on classic.
- **Dark theme by time of day:** after dark, default to the dark theme unless light
  has been explicitly chosen, so joining at night doesn't flash a bright screen at
  someone browsing stays from bed.
- **Fix:** filter validation, max can't be set lower than min.
- **Fix:** the booking-confirmed code's copy button on the confirmation screen.
- **Finish the touch targets.** The heart is 44px and pagination is 40px, but the
  theme toggle (40px) and the account chip (32px) stop short of the 44px HIG bar.
  Both clear WCAG 2.2 AA's 24×24 already, so this is polish, not a defect.

## CI

- **Dated releases:** [Git Flow](https://nvie.com/posts/a-successful-git-branching-model/),
  branches (`develop`, `release/*`, `hotfix/*`) mapped to a fixed release calendar.
- **Continuous releases:** [semantic-release](https://github.com/semantic-release/semantic-release),
  version and changelog cut automatically from Conventional Commits on every merge to
  `main`, instead of the current manual `pnpm release`.
