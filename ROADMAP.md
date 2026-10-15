# Bworld Interiors — Development Roadmap

**Repository:** `Bront888/Bworld-interiors`  
**Working branch:** `feat/storefront-development`  
**Rule:** Work only on the working branch. Do not merge into `main` unless Brontis explicitly authorizes it.  
**Process:** Complete phases in order. Each phase has an exit gate. Do not start the next phase until the current gate is verified and its result is recorded.

## Product objective

Build a polished, mobile-first home-decor e-commerce storefront for Bworld Interiors, with a secure customer checkout, reliable order/payment handling, WhatsApp ordering, and a private admin workspace for managing the catalogue and orders.

## Brand and UX constraints

- Brand: **Bworld Interiors**.
- Design direction: warm lifestyle boutique; elegant editorial typography; selective glassmorphism rather than glass effects everywhere.
- Current implementation palette: navy `#192642`, muted gold `#D1A95C`, gold highlight `#EDCD87`, warm ivory `#F7F4ED`; sage used as a supporting accent.
- Typography: **DM Serif Display** for editorial headings and **DM Sans** for body/interface text.
- Preserve the brand assets supplied/approved by the user. Do not invent a replacement identity without asking.
- Responsive, accessible, performant layouts; no fake functionality or misleading order/payment confirmations.

## Phase 0 — Repository baseline and technical audit

**Purpose:** Establish exactly what exists before expanding it.

Tasks:
- Confirm the active branch is `feat/storefront-development` and inspect the latest branch history/diff.
- Inspect the Next.js, TypeScript, Prisma/PostgreSQL, cart, product catalogue, checkout, Paystack, webhook, and order-status implementations.
- Check environment-variable documentation, ignored files, scripts, dependency versions, and deployment assumptions.
- Run available lint, type-check, test, and production-build commands in a real development environment.
- Record failures and distinguish pre-existing defects from new changes.

**Exit gate:** Baseline report exists; all runnable checks have recorded results; critical defects and configuration blockers are identified. Do not add substantial features before this gate.

## Phase 1 — Brand system and storefront foundation

**Purpose:** Bring the existing interface into alignment with the approved Bworld identity.

Tasks:
- Verify the actual logo/wordmark asset renders correctly at desktop and mobile sizes.
- Verify typography loading, colour contrast, spacing, borders, shadows, and restrained glass effects.
- Review header/navigation, footer, focus states, responsive breakpoints, reduced-motion behaviour, and empty/loading/error states.
- Check metadata, favicon/brand assets, and accessibility basics.

**Exit gate:** Brand and responsive foundation reviewed on mobile and desktop; no broken assets or obvious accessibility regressions.

## Phase 2 — Product catalogue and merchandising

**Purpose:** Make products and categories reliable and maintainable.

Tasks:
- Audit product data, category taxonomy, slugs, descriptions, sizes, colours, price variants, imagery, and featured products.
- Define the source of truth for product data and the path from prototype/static data to admin-managed catalogue data.
- Establish product availability and stock rules before representing stock as authoritative.
- Review product detail pages, category filtering, search, related products, and product metadata.
- Use real product images and approved copy when supplied; do not fabricate real inventory or claims.

**Exit gate:** Product data rules are documented; catalogue browsing, filtering, variant selection, and product details behave consistently.

## Phase 3 — Customer shopping experience

**Purpose:** Finish the browse-to-cart journey.

Tasks:
- Validate product cards, product detail pages, size/colour selection, quantity limits, add-to-cart, cart persistence, edit/remove actions, and totals.
- Verify cart behaviour on refresh, across navigation, and on narrow screens.
- Check unavailable/invalid product and empty-cart states.
- Ensure the client-side cart is treated as convenience state, never as a trusted source for prices or payment totals.

**Exit gate:** Customer can browse, select valid variants, manage the cart, and see coherent totals without console/runtime errors.

## Phase 4 — Checkout and delivery rules

**Purpose:** Collect customer details and calculate a trustworthy order total.

Tasks:
- Audit checkout validation and Nigerian address/state handling.
- Confirm delivery-fee and free-delivery thresholds with the business owner before treating current values as final policy.
- Recalculate prices, variants, quantities, subtotal, delivery fee, and total on the server.
- Handle duplicate submissions, malformed requests, stale products, and service/database errors safely.
- Review customer-data minimisation and logging; do not expose personal information in public responses or logs.

**Exit gate:** Server-side checkout validation and pricing are verified with success and failure cases; delivery policy is explicitly confirmed or clearly marked configurable.

## Phase 5 — Payment and order lifecycle integrity

**Purpose:** Ensure orders reflect verified payment outcomes.

Tasks:
- Review Paystack initialization, secret management, callback verification, webhook signature validation, and amount/currency/reference checks.
- Treat the signed webhook and/or server-side Paystack verification as authoritative—not the browser redirect alone.
- Make payment processing idempotent and safe under retries or out-of-order events.
- Define permitted order/payment states and transitions, including pending, paid, failed, and any later fulfilment states.
- Verify mismatched amounts, invalid signatures, duplicate events, unknown references, and payment-provider failures.
- Ensure an order is never displayed as paid without verified evidence.

**Exit gate:** Automated/manual test cases demonstrate safe payment confirmation, correct totals, idempotency, and failure handling.

## Phase 6 — Admin access and security foundation

**Purpose:** Create a private administrative surface before exposing management actions.

Tasks:
- Choose and document the authentication approach appropriate for the deployment.
- Restrict admin routes and APIs server-side; hiding a link is not authorization.
- Protect sessions/cookies, secrets, and sensitive operations.
- Add request validation, sensible rate limiting where appropriate, secure error handling, and audit-relevant events.
- Ensure ordinary shoppers cannot access admin data or mutate catalogue/orders.

**Exit gate:** Unauthenticated and non-admin access is denied in both UI and API tests; secrets and customer data are not exposed.

## Phase 7 — Admin catalogue and inventory management

**Purpose:** Let authorized staff maintain what the storefront sells.

Tasks:
- Build an admin overview and product/category management workflow.
- Support create, view, edit, publish/unpublish, and archive/deactivate operations as appropriate.
- Manage variants, prices, images, descriptions, categories, and availability/stock if stock policy is defined.
- Add validation and safeguards against invalid slugs, negative prices, accidental destructive actions, and inconsistent variants.
- Connect the storefront to the approved catalogue source of truth.

**Exit gate:** Authorized admin changes persist and are reflected accurately on the storefront; unauthorized mutations are blocked.

## Phase 8 — Admin order operations

**Purpose:** Make orders actionable after checkout.

Tasks:
- Build a protected order list and detail view with search/filtering and useful status information.
- Display customer, delivery, item, total, payment, and timestamp information only to authorized staff.
- Separate payment status from fulfilment status.
- Define allowed operational transitions, record status changes, and prevent accidental overwrites of payment evidence.
- Provide clear handling for pending, paid, failed, cancelled, and fulfilled orders as the final business workflow requires.
- Never let a manual admin action silently forge a successful payment.

**Exit gate:** Staff can reliably locate and process orders, status transitions are controlled, and sensitive order data remains private.

## Phase 9 — WhatsApp ordering and store configuration

**Purpose:** Support the alternative ordering path without confusing it with a confirmed online order.

Tasks:
- Verify WhatsApp number configuration and generated messages on product and cart pages.
- Clearly state that WhatsApp orders are requests until staff confirms availability, delivery, and payment details.
- Move business-specific settings (WhatsApp number, delivery rules, public site URL, and similar settings) into documented configuration.
- Confirm links and fallback behaviour when WhatsApp is not configured.
- Confirm the store's contact, delivery, returns/refunds, privacy, and terms copy with the owner before publishing policy claims.

**Exit gate:** WhatsApp links work with the real configured number; customer expectations and business policies are clear and accurate.

## Phase 10 — Quality, security, accessibility, and regression testing

**Purpose:** Validate the complete customer and admin journeys.

Tasks:
- Run lint, TypeScript checks, automated tests, and a production build.
- Add/verify tests for catalogue, cart calculations, server-side checkout, delivery rules, payment verification/webhooks, admin authorization, and order transitions.
- Test desktop/mobile layouts, keyboard navigation, labels, contrast, reduced motion, loading, empty, and error states.
- Check dependency/security issues, environment handling, database migrations, and accidental secret exposure.
- Exercise the end-to-end flow in Paystack test mode and verify failure scenarios.
- Fix defects and rerun checks; record exact results.

**Exit gate:** Agreed checks pass, critical/high-severity issues are resolved, and end-to-end customer/admin scenarios are documented.

## Phase 11 — Deployment and launch readiness

**Purpose:** Release safely without exposing unfinished or insecure functionality.

Tasks:
- Confirm hosting, domain, HTTPS, production database, migrations, environment variables, backups, and error monitoring.
- Configure Paystack production credentials and the correct webhook URL only after test-mode validation.
- Confirm production domain, SEO metadata, favicon/logo, legal/policy pages, contact details, and delivery policy.
- Run a production smoke test for browsing, checkout, payment confirmation, WhatsApp ordering, and admin access.
- Document rollback and incident-response steps.

**Exit gate:** Production smoke tests pass; credentials and webhook configuration are verified; owner explicitly approves launch.

## Phase 12 — Post-launch operations and enhancements

Only begin after Phase 11 is approved.

Possible work, prioritised from actual business needs:
- Order notifications and operational email.
- Better catalogue image management and search.
- Analytics and conversion tracking with appropriate privacy controls.
- Stock reservation, low-stock alerts, returns/refunds workflows, and delivery integrations if the business requires them.
- Performance improvements based on measured bottlenecks.

**Exit gate:** Each enhancement has a clear requirement, acceptance criteria, and regression coverage.

---

## Phase control log

Update this section as work proceeds. Do not silently skip a phase.

| Phase | Status | Evidence / notes |
|---|---|---|
| 0 — Baseline audit | IN PROGRESS | Static review completed 2026-10-12. Build/type-check/test execution still unverified: no GitHub Actions workflows or runs are configured, and this session has no project runtime. Findings recorded below; phase gate remains closed until checks run in a development environment. |
| 1 — Brand and foundation | PROVISIONAL CHANGES ONLY | Initial palette, typography, background, and wordmark integration committed; review after Phase 0 passes |
| 2 — Catalogue | IN PROGRESS (preliminary validation) | Added static catalogue integrity checks, strict variant/price resolution, malformed checkout-item rejection, and persisted-cart reconciliation against current products/prices/variants. Unknown category filters return 404. Audit found no real product image assignments yet; current visuals are intentional placeholders until approved product photography is supplied. Build/type-check/runtime tests remain unverified in this session; Phase 0 exit gate remains open. |
| 3 — Shopping experience | NOT STARTED | |
| 4 — Checkout and delivery | NOT STARTED | |
| 5 — Payment and order lifecycle | NOT STARTED | |
| 6 — Admin security | CODE WRITTEN, NOT RUN | On branch `feat/admin-dashboard` (see admin phases below). Email+password login, hashed sessions, middleware + per-route checks. Never executed: needs `db push` and a real test on a dev machine. |
| 7 — Admin catalogue/inventory | CODE WRITTEN, NOT RUN | On branch `feat/admin-dashboard`. Products now live in the database; demo catalogue removed. Never executed against a database. |
| 8 — Admin order operations | NOT STARTED | |
| 9 — WhatsApp/configuration | NOT STARTED | |
| 10 — Quality and regression | NOT STARTED | |
| 11 — Deployment/launch | NOT STARTED | |
| 12 — Post-launch | BLOCKED UNTIL LAUNCH | |

## Phase 0 audit notes — 2026-10-12

### Scope inspected
- `package.json`, `README.md`, `.env.example`, `.gitignore`, `tsconfig.json`, `next.config.ts`
- Prisma schema and product catalogue
- Cart provider, checkout route, Paystack client, webhook route, order-state helpers, and public order-reference page
- Working branch head and GitHub Actions configuration

### Environment and verification status
- Package scripts available: `dev`, `build`, `start`, `postinstall`, `db:push`, and `typecheck`.
- No dedicated lint or test script is defined in `package.json`.
- No package lockfile is present at the repository root, so dependency resolution is not currently pinned reproducibly.
- No `.github/workflows` directory was found on the working branch, and GitHub reports zero workflow runs for this branch.
- GitHub reports the working branch is not protected; the no-merge-to-`main` rule is currently a documented workflow constraint rather than an enforced branch rule.
- Type-check, test, and production-build commands have **not** been executed in a project runtime during this audit. Do not treat the project as build-verified.
- Runtime configuration requires PostgreSQL via `DATABASE_URL` and a Paystack secret for payment flows. The documented delivery fee (₦3,500) and free-delivery threshold (₦75,000) are explicitly placeholders pending owner confirmation.
- Catalogue prices, copy, variants, and images are documented as placeholders; static product data is currently the checkout pricing source of truth.

### Findings to resolve in the appropriate roadmap phases
1. **High — order-page privacy:** `src/app/order/[reference]/page.tsx` renders a customer's full delivery address and order details on a public URL. Treat the reference as a bearer token and reduce exposed personal data; determine whether an additional access mechanism is needed before launch.
2. **High — payment verification completeness:** the return page checks Paystack's transaction status and amount through `markOrderPaid`, but the verification path does not explicitly compare the returned transaction reference and currency to the expected reference and NGN. The webhook handler also does not validate currency. Add these checks and tests in Phase 5.
3. **Medium — malformed checkout items:** checkout checks that `items` is an array but does not validate each entry as a non-null object before reading its properties. Malformed entries can trigger an unhandled server error instead of a controlled 4xx response. Address in Phase 4.
4. **Medium — duplicate checkout submissions:** each submission creates a fresh order reference; no idempotency key or duplicate-submission protection is visible in the checkout route. Define and test retry behaviour in Phase 4.
5. **Medium — test coverage/automation:** no test or lint script and no CI workflow are currently configured. Establish reproducible checks after running the baseline locally; avoid claiming test/build success until evidence exists.
6. **Existing good controls:** checkout recalculates prices and delivery server-side; Paystack webhook signatures are checked against the raw request body with HMAC-SHA512 and timing-safe comparison; payment updates compare the collected amount to the stored order total; failed-state updates only affect pending orders.
7. **Expected later-phase gaps:** no admin authentication or management surface is present in the reviewed schema/files. Do not add admin features before Phase 0 exits and the preceding catalogue, shopping, checkout, and payment phases are addressed.

### Phase 0 exit gate
**Not yet passed.** Static inspection has identified concrete risks, but runtime type-check/build/test results remain outstanding. Next: run the available commands in a development environment, record exact outcomes, and distinguish runtime failures from static-review findings before approving Phase 1 work.
 
## Admin dashboard: work phases (branch `feat/admin-dashboard`)

Split into small phases so each session does one piece. Branch is based on `feat/storefront-development`; do not merge until the owner approves.

| Step | What | Status |
|---|---|---|
| A | Database tables (products, photos, admin users, sessions); admin login/logout; route protection; account page; `npm run admin:create` | Code written. Unit tests pass (password, validation, images, cart). Not run against a real database. |
| B | Admin product management: add, edit, archive/restore, delete-if-never-ordered; sizes, colours, prices; photo upload | Code written. Type-checked only against a stub. |
| C | Storefront and checkout read from the database; cart re-checks prices/availability; demo products gone | Code written. Same caveat. |
| D | **Run it for real** on a dev machine: `npm install`, `npx prisma db push`, `npm run admin:create`, then click through add/edit/archive/delete/upload, a Paystack test checkout, and archived-product rejection. Fix what breaks. | NEXT. Needs the owner's PC (the cloud sandbox cannot reach Prisma's engine download or Google Fonts). |
| E | Independent code review of auth, admin APIs and checkout (an attempted review hit a usage limit and returned nothing) | Not done. |
| F | Hardening: per-IP login rate limit, `npm run lint`/CI, image storage review for production host limits | Not started. |
| G | Optional extras: editable categories, admin order list (Phase 8), low-stock/availability | Not started. |

Sandbox limits seen: `binaries.prisma.sh` and `fonts.googleapis.com` are blocked, so Prisma client generation, `next build` and database queries could not be run there.

## Mandatory working protocol for every development session

1. Confirm the repository and branch are `Bront888/Bworld-interiors` and `feat/storefront-development`.
2. Read this roadmap and identify the current phase and its exit gate.
3. Inspect the relevant existing code before editing; preserve working behaviour.
4. Work only on the current phase unless the user explicitly approves a roadmap change.
5. Make small, reviewable commits on the working branch; never commit secrets.
6. Run the relevant checks and report actual results. Never claim a build/test passed if it was not run.
7. Update the phase control log with evidence and blockers.
8. Ask for or record approval at the gate before proceeding to the next phase.
9. Do not merge into `main`, change branches, or skip phases without explicit user approval.

**Current next action:** Phase 0 — perform and document the repository baseline audit. The visual changes already committed are provisional until the checks in Phase 0 and the review in Phase 1 are completed.
