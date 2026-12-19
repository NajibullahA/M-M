# M&M Burger project rules

## Stack

- Use Next.js, TypeScript, Tailwind CSS, Supabase (Postgres, Auth, Realtime, and Storage), and Resend for email.
- Deploy the application on Vercel.
- Add Stripe last. Do not add Stripe yet.

## Localization

- German is the default language.
- Keep all UI text in `next-intl` messages or a simple dictionary so English can be added later. Do not hard-code user-facing copy in components.

## Money and server authority

- Store all money as integer cents in EUR. Never use floating-point values for money.
- Calculate every price and total on the server. Never trust prices supplied by the client.

## Time and locations

- Use the `Europe/Berlin` timezone for opening hours and order times.
- Every menu item, category, order, and setting must belong to a location (branch). The application is multi-branch from the start.

## Access model

- Supported roles are `customer`, `manager`, and `owner`.
- Managers may access only their assigned branches.
- Owners may access all branches.
- Guests without an account may also place orders.

## Security and code quality

- Enable Supabase Row Level Security on every table.
- Use the Supabase service-role key only on the server. Never expose it to the browser.
- Validate all input with Zod.
- Keep code small, typed, and commented where logic is non-obvious.
- Keep each commit focused on one feature.
- Files with a file-level or inline `"use server"` directive export only async functions; constants, schemas, and initial state objects live in separate modules without the directive. Type-only exports are allowed.

## Menu and ordering rules

- Treat deposits as a separate order line. Store them in `deposit_cents`; deposits are never part of item prices or option price deltas.
- Model conditional option groups with `option_groups.required_if_option_id`.
- When allergens are `NULL`, render no allergen label, placeholder, or allergen-free claim.
- Use `locations.halal` as the sole source for public Halal badges and structured data.
- Use the flat delivery fee from `locations.delivery_fee_cents`. Delivery is unrestricted when a location has no `delivery_zones` rows; only apply zone rules when rows exist.
- Render items without images with the local square brand placeholder through the shared `MenuImage` component; never show a broken-image state.
- Extras and dips are standalone menu items as well as add-on options where configured.
- Show `item_number` before item names in the storefront and on kitchen tickets.

## Overlays and drawers

- Build dialogs, drawers, and sheets on the shared accessible `Dialog` component; do not create bespoke fixed overlays.
- Render overlays in a portal above sticky navigation and cart UI, with an opaque design-token panel and a dim backdrop.
- Lock background scrolling, trap focus, restore focus to the trigger, and support Escape, backdrop click, and a visible close button.
- Size overlays with `100dvh`, keep long content internally scrollable, and keep footer actions visible with mobile safe-area padding.
- Use a full-width sheet on phones and a right-side panel of roughly 28–32rem for drawers on larger screens.
- Prevent horizontal overflow and respect `prefers-reduced-motion`.

## Design system

- Use self-hosted Inter from `next/font` as the single font family. Body copy starts at 16px with comfortable line height; headings use weights 700–800 and normal letter spacing.
- Keep the existing cream, charcoal, ember, orange, sun, and leaf design tokens as the only brand palette.
- Customer menu and featured-product cards use a stable 1:1 image area through the shared `MenuImage` component. Real images use the item name as alt text; the local placeholder is decorative.
- Configure homepage featured item numbers and the optional promo poster only in `src/config/home-featured.ts`; read them through `getHomeFeatured()`.
- Keep the public header and category-bar offsets in the shared CSS variables. Menu sections must use their combined offset so anchor targets remain visible.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
