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

## Cloudflare deployment-readiness workstream — Phases 1–5

This is a separate deployment-readiness track; it does not advance or replace the numbered product phases above. Public deployment and production credentials remain out of scope.

### Phase 1 — Read-only baseline (complete)
- Verified working branch `feat/storefront-development`, clean initial tree, and matching origin head. Rollback point: `cffe4d63f6e1b6c5a2c01182ef0281b8a429e781`.
- Baseline stack: Next.js 15.5.28 App Router, React 19.1.0, Prisma 6.19.3, PostgreSQL, Supabase customer auth, Paystack, existing Node middleware.
- Reviewed dependencies, current scripts/tests, security-sensitive routes and environment variable use. No branch CI run was available to rely on.

### Phase 2 — Compatibility implementation (implemented; runtime verification pending)
- Selected OpenNext Cloudflare to retain the existing Next.js architecture (rather than migrating to vinext). Added Worker compatibility setup and Node compatibility; Prisma uses the PostgreSQL driver adapter and request-scoped client on Cloudflare Hyperdrive, with `maxUses: 1`.
- Refactored existing Prisma consumers to retrieve the request-scoped client. No schema changes beyond Prisma client engine configuration.
- Added the Cloudflare `cf-connecting-ip` address path for proxy-aware throttling and replaced the rate-limit HMAC key dependency on raw `DATABASE_URL` with a dedicated `RATE_LIMIT_SECRET`.
- Added the documented OpenNext deployment script. The local preview remains intentionally loopback-only and refuses a real `DATABASE_URL`.

### Phase 3 — Isolated preview (configuration prepared; disposable database unavailable)
- Added local-only Wrangler config, `.dev.vars.example`, preview runner, generated type declarations, and static asset headers. Preview runner rejects `DATABASE_URL`, requires a `sk_test_` Paystack key, uses a loopback-only disposable DB target (`bworld_preview`), and overrides auth/site/delivery settings to safe preview values. `.dev.vars` and generated Worker output are ignored.
- Never use the existing `.env` database target for preview. No isolated PostgreSQL service was available at `127.0.0.1:5432`; do not proceed with route tests until a disposable database is created there and schema is applied.

### Phase 4 — Checks and evidence (partial; deployment-readiness gate NOT MET)
- Passed after adapter changes: `npm run typecheck`; `npm test` (36/36); `npm run test:payment` (7/7); `npx prisma validate`; `npx prisma generate`; Wrangler type generation against the local config.
- Not run: production/OpenNext build, Wrangler local Worker startup, routes/auth/catalogue/images, checkout/webhook/security/rate-limit runtime checks. The checkout has an active Next dev server and its dependency tree has stale missing nested files after package installation; avoid changing its `.next` output or mutating `node_modules` while that server is active. Reinstall cleanly after stopping it, then repeat the outstanding checks.
- No Cloudflare account, database, Paystack live mode, or public deployment was accessed or configured. Paystack test key is required only in a user-created untracked `.dev.vars`.

### Phase 5 — Production launch handoff (preparation in progress; no deployment performed)
- Owner changed the target on 2026-10-23: deploy the public site using the existing Supabase production database, without a separate database. This authorizes the deployment plan, but no database connection, query, schema write, Cloudflare resource creation, or public deployment has occurred in this preparation turn.
- Supabase-to-Cloudflare connection plan: create a Cloudflare Hyperdrive binding using the Supabase **direct** PostgreSQL connection (not a Supavisor pooled URI), then place its binding ID in `wrangler.jsonc`. Do not paste a connection string into Git or Worker vars. Prefer a dedicated least-privilege database role; do not grant the Worker `postgres` superuser rights. Check the production schema read-only before deciding whether any Prisma DDL is needed; do not run `db:push` or migrations on production without separately reviewing and approving the exact change.
- Cloudflare Workers Builds should use the committed OpenNext adapter (not automatic vinext): build `npm run deploy` for a single-step path, or `npx opennextjs-cloudflare build` plus `npx opennextjs-cloudflare deploy` as the separate build/deploy commands. Configure build-time public variables `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_DELIVERY_FEE`, and `NEXT_PUBLIC_FREE_DELIVERY_OVER`; configure runtime secrets `PAYSTACK_SECRET_KEY` and a newly generated high-entropy `RATE_LIMIT_SECRET`. Set runtime variable `TRUST_PROXY_IP_HEADERS=true` only when requests arrive directly through Cloudflare Workers, which supplies `CF-Connecting-IP`. Never use `DATABASE_URL` as the rate-limit secret or add its production value to Worker settings.
- The prior Paystack test-mode-only constraint remains in effect: do not configure a live key or claim live checkout readiness unless the owner explicitly changes that instruction. A public deployment with a test key is not a live-commerce launch.
- Remaining gates: finish checks from Phase 4; confirm deployed database tables match `prisma/schema.prisma` without writes; configure Hyperdrive and environment values in the Cloudflare dashboard; confirm the intended domain/Workers URL and branch/build integration; deploy only with the owner on the Cloudflare tab. No deployment-ready claim until these gates and route checks are complete.
- Rollback code point: baseline `cffe4d63f6e1b6c5a2c01182ef0281b8a429e781`; current preparation commit before this follow-up: `f5f9cbba92c3bccd6b0482ef7ec4ca553b6b5cca`. Cloudflare rollback will be to the previous Worker version in the dashboard; do not change or delete the Supabase production data when rolling back code.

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
- On product selection pages, provide exactly two order actions: “Continue to order” (add the selected variant and proceed to checkout) and “Or add to cart and keep shopping” (add the selected variant and remain browsing). Keep WhatsApp ordering and cart-level order actions on the cart page only.
- Allow the same product to appear in multiple cart lines when its selected variant combination differs. Cart identity includes the product slug and every currently modeled variant dimension (size and colour); identical combinations merge quantities, while different combinations remain independent.
- Products without a size or colour dimension keep that dimension null and use the catalogue base price; do not create a required or synthetic option.
- Reconcile persisted lines against the current catalogue on load: validate the product and every selected option, recompute the product name and unit price, discard stale/invalid lines without falling back to a default option or base price, merge duplicate valid combinations, and enforce the per-line quantity cap.
- Verify cart behaviour on refresh, across navigation, and on narrow screens.
- Check unavailable/invalid product and empty-cart states.
- Ensure the client-side cart is treated as convenience state, never as a trusted source for prices or payment totals.

**Acceptance criteria:**
- One product can have multiple cart lines, one for each unique combination of product slug and selected variant dimensions. Adding the same combination again merges quantity; adding a different size or colour preserves a separate line.
- Each line retains its selected options and current catalogue price. Quantity edits and removal affect only the targeted combination; totals reflect all lines.
- Missing dimensions remain null for products that do not define them. Invalid, removed, or stale options are rejected during add/hydration; no other option or base price is silently substituted.
- On cart hydration, valid saved combinations survive navigation and refresh with catalogue-derived names/prices. Duplicate valid combinations merge and quantities stay within the per-line cap; invalid products/options are discarded.
- The customer can browse, select valid variants, manage the cart, and see coherent totals without console/runtime errors. Checkout independently recalculates trusted prices and totals server-side.

**Exit gate:** Acceptance criteria above are met in the storefront; cart persistence/reconciliation behavior has reviewable regression coverage or explicitly recorded tests to add in Phase 10.

### Phase 3 variant/cart test plan

This repository currently has no configured test runner or test script. The UI cases below were manually exercised in the live preview on 2026-10-13; persisted-data edge cases were inspected in `CartProvider` and remain candidates for automated regression coverage in Phase 10.

| ID | Test | Expected result | Status |
|---|---|---|---|
| UI-VAR-01 | On Classic Cotton Bedsheet Set, add Single/Blush ×2, King/Sage ×1, and Single/Cream ×1; revisit the product and add Single/Blush ×1. | Three bedsheet lines remain; Single/Blush merges to quantity 3; King/Sage and Single/Cream stay separate with their size-specific prices. | VERIFIED manually |
| UI-VAR-02 | Increase then remove only King/Sage; remove the other test combinations. | Only the selected combination changes/removes; sibling lines and an unrelated existing product line retain their quantities/totals. | VERIFIED manually |
| UI-VAR-03 | Add Decor Book Stack: Classics, which has no size or colour dimensions, then refresh. | No size/colour choices are required; one line uses its ₦11,000 catalogue base price and survives refresh. | VERIFIED manually |
| UI-VAR-04 | Navigate away and back, then refresh with multiple valid variant combinations present. | All selected combinations and quantities restore; recomputed cart totals match the lines. | VERIFIED manually |
| UI-CTA-01 | Inspect product selection and cart order actions. | Product page has only the two requested order-action buttons; Continue to order adds the selected line then navigates to checkout, Add to cart stays on the product, and cart remains the sole page with WhatsApp ordering. | Labels/visibility verified live; handlers source-reviewed (checkout click not exercised to avoid changing the existing cart) |
| DATA-01 | Hydrate a saved line with a current slug/valid options but forged `key`, name, and unit price. | Ignore client-supplied identity/display/price fields; rebuild the key and current name/unit price from the catalogue. | Code reviewed; automated case pending |
| DATA-02 | Hydrate saved lines with unknown slugs, removed size/colour options, missing required dimensions, or stale dimensions on a product without them. | Discard each invalid line; never select a default variant or fall back to base price. | Code reviewed; automated case pending |
| DATA-03 | Hydrate duplicate saved entries for the same valid combination and quantities above the line cap. | Merge identical combinations and cap their combined quantity at 20; distinct combinations remain separate. | Code reviewed; automated case pending |
| DATA-04 | Add products with size only, colour only, and neither dimension. | Validate only dimensions the product defines; preserve null for absent dimensions and price from the current catalogue. | Source-reviewed; UI matrix pending |

When a test runner is introduced, cover UI-VAR cases at the product/cart component level and DATA cases against cart normalization/hydration. Any future variant dimension must be added to line identity, catalogue validation, persisted reconciliation, and these cases before storefront use.

## Phase 4 — Checkout and delivery rules

**Purpose:** Collect customer details and calculate a trustworthy order total.

Tasks:
- Audit checkout validation and Nigerian address/state handling.
- Confirm delivery-fee and free-delivery thresholds with the business owner before treating current values as final policy.
- Recalculate prices, variants, quantities, subtotal, delivery fee, and total on the server.
- Handle duplicate submissions, malformed requests, stale products, and service/database errors safely.
- Review customer-data minimisation and logging; do not expose personal information in public responses or logs.

**Exit gate:** Server-side checkout validation and pricing are verified with success and failure cases; delivery policy is explicitly confirmed or clearly marked configurable.

### Phase 4 execution notes — 2026-10-13

- Checkout now rejects malformed root/customer/item values, overlong fields, invalid Nigerian states/phone numbers, stale products/options, and duplicate variant quantities above 20. It recomputes product prices, subtotal, and delivery server-side.
- Checkout retries use a UUID idempotency key. The order stores the key and Paystack authorization URL; same-request retries return the existing URL, conflicting payload reuse is rejected, and concurrent inserts are handled by the unique constraint.
- Customer PII is no longer sent as Paystack metadata or written to checkout/payment-verification logs. The public order page no longer displays a customer name or delivery address; new order references use 128 random bits.
- Delivery fee and free-delivery threshold can be configured with NEXT_PUBLIC_DELIVERY_FEE and NEXT_PUBLIC_FREE_DELIVERY_OVER. Defaults (₦3,500 and ₦75,000) remain placeholders pending owner confirmation.
- Verified: Prisma Client generation; Prisma schema validation; npm run typecheck; malformed JSON-root and null-item POSTs to the live dev route both returned HTTP 400. No order or Paystack transaction was created during these checks.
- Verified on 2026-10-13: Supabase-backed checkout persisted a fake-customer order using a Paystack test key and a server-derived total. Replaying the exact body with the same UUID idempotency key returned the same authorization URL; the database contained one order for that key. The test payment was not completed. Prisma schema validation and TypeScript passed. Delivery fee and threshold remain configurable placeholders pending owner confirmation. No production build was run.
- Reverified 2026-10-15: the first checkout and exact replay both returned HTTP 200 with matching authorization URL and reference. Supabase contained exactly one order for that idempotency key (5 orders total); it remains PENDING. No payment was completed.

### Customer account scope decision

Customer accounts are optional; **every customer who chooses to create an account must be able to authenticate and use the account securely**, while guest checkout remains available throughout. Account creation and sign-in use email and password with email verification, secure password recovery, and secure server-managed sessions/cookies. Authenticated customers may view only orders explicitly owned by their verified account; guest orders remain independent, and any guest-order linking requires a separately reviewed proof-of-ownership flow. Use generic responses and appropriate rate limits and abuse detection to resist account enumeration, brute force, and credential stuffing. Enforce ownership and role checks server-side on every page, API, and data operation. Keep customer identity and authorization strictly separate from admin authentication, roles, sessions, routes, and permissions; a customer account must never grant admin access.

**Initiation decision:** After the Phase 5 payment/order-integrity gate passes and the Phase 5A read-only audit findings are reviewed, triaged, and approved for the next work, implement customer authentication in Phase 6 before exposing customer order history or launching publicly. Decide the session approach, safe guest-order linking policy, and any schema migration/backfill before implementation. No customer authentication is part of Phase 4.

## Phase 5 — Payment and order lifecycle integrity

**Status: COMPLETE — 2026-10-15.**

**Purpose:** Ensure orders reflect verified payment outcomes.

Tasks:
- Review Paystack initialization, secret management, callback verification, webhook signature validation, and amount/currency/reference checks.
- Treat the signed webhook and/or server-side Paystack verification as authoritative—not the browser redirect alone.
- Make payment processing idempotent and safe under retries or out-of-order events.
- Define permitted order/payment states and transitions, including pending, paid, failed, and any later fulfilment states.
- Verify mismatched amounts, invalid signatures, duplicate events, unknown references, and payment-provider failures.
- Ensure an order is never displayed as paid without verified evidence.

**Exit gate:** Automated/manual test cases demonstrate safe payment confirmation, correct totals, idempotency, and failure handling.

### Phase 5 execution notes — 2026-10-15

- The return page now treats redirects as prompts to verify and checks Paystack status, reference, NGN currency, and exact expected amount before changing order state. The webhook validates the signature and successful-event status/currency/amount shape. Shared payment checks reject mismatched order evidence; conditional updates keep PAID idempotent and allow valid success evidence to recover a previously FAILED order.
- Added the test:payment npm script with seven no-dependency checks for status, reference, currency, exact/safe amount, and failed-result matching. TypeScript and all seven focused tests passed.
- Live local-route checks: invalid signature returned 401; a signed wrong-amount success event and its duplicate were acknowledged without changing the existing test order; wrong currency returned 400; an unknown signed reference was acknowledged without creating or changing an order. The test order remained PENDING and the database count remained one for its key.
- **Verified 2026-10-15 in Paystack test mode using the existing Phase 4 test order.** The hosted test checkout returned to the storefront order page, which showed “Payment received” for the expected ₦17,500 total. No live funds moved and no new order was created.
- Replayed the same correctly signed charge.success webhook twice: both requests returned HTTP 200 and acknowledged receipt. The database retained exactly one order for the existing idempotency key with status PAID and total ₦17,500.
- Failure and out-of-order checks: invalid signature returned 401; wrong-amount success replay did not change the order; wrong currency returned 400; unknown signed reference was acknowledged without mutation; a signed charge.failed event arriving after payment was acknowledged without downgrading the PAID order. A Paystack test-mode verification lookup for a fabricated nonexistent reference returned HTTP 400 and no success result. Network-timeout fault injection was not run.
- npm run test:payment passed all 7 checks. Combined with the manual return-page, duplicate-webhook, mismatch, and provider-error checks, the Phase 5 exit gate is met.


## Phase 5A — Security alert response, audit, and remediation gate

### Phase 5A remediation log — 2026-10-22

- Owner reviewed and approved the recorded audit findings and authorized remediation on `feat/storefront-development`, including queries and defensive database hardening on the configured Bworld Supabase project. Do not merge to `main` or deploy as part of this remediation.
- **Implemented in code:** `getClientAddress` no longer trusts `X-Real-IP` or `X-Forwarded-For` by default. Both admin and customer authentication rate limiters share this helper, so the default is a single `unknown` bucket until the host trust boundary is verified. This prevents trivial spoofed-header rotation, but one client can consume the shared budget; it is a conservative interim posture, not the final deployment configuration.
- **Host-dependent opt-in:** `TRUST_PROXY_IP_HEADERS=true` enables validated IP-header parsing. Do not enable it until the chosen host is confirmed to overwrite client-supplied headers and block direct origin access. The environment example defaults it to false. After deployment, test header spoofing and direct-origin reachability before opting in.
- **Tests added and verified:** `tests/admin-rate-limit.test.ts` covers default fail-closed behavior and explicit opt-in parsing. On 2026-10-22, `npm test` passed 36/36, `npm run test:payment` passed 7/7, and `npm run typecheck` passed in the target repository runtime.
- **Supabase verification and hardening — 2026-10-22:** The `.env` database connection was matched to the Bworld project ID recorded in this roadmap; no connection string or secret was emitted. Read-only catalog queries found eight public application tables. RLS is enabled on all eight, and `anon`, `authenticated`, and `service_role` have no table CRUD grants. The connection role is `postgres`; direct server-side Prisma access is separate from Data API RLS. `npm run db:harden` successfully applied `prisma/harden-public-tables.sql`; a follow-up query confirmed current-table RLS and no Data API CRUD grants remain. PostgreSQL default Data API grants for objects created as `postgres` were revoked. Defaults belonging to `supabase_admin` remain, and the current `postgres` role is not a member/superuser and cannot change them. No customer/order/product rows were queried or modified. This is partial database hardening, not a complete DB gate.
- **Still open:** remove and verify `supabase_admin` future-object API grants with an authorized role; obtain backup/restore evidence; approve a retention/deletion/privacy-request policy; verify customer/admin session isolation, cross-account order ownership, recovery email delivery, and session invalidation; verify global security headers, proxy sanitization, and direct-origin blocking on the deployed host; verify the rotated Paystack test key's installation and test-mode status without exposing its value; obtain CSP browser review/enforcement and public order-reference policy decisions; review deployment controls.
- **Owner decision required before launch:** decide whether the public high-entropy order reference may continue to reveal order items and totals. Current page does not display customer name, email, phone, or address. Do not change this behavior without an explicit product decision.
- The initial repository audit was read-only. Later owner-approved code remediation and defensive Supabase hardening are recorded separately below. No deployment or credential settings were changed.
- **Target-branch handoff — 2026-10-22:** Ported global response headers and regression tests to `C:\Users\test_user\Aegis\Bworld-interiors` on `feat/storefront-development`. Existing target-branch proxy-header fail-closed implementation and environment-based tests were retained; they already cover default denial and explicit opt-in. Post-change checks: `npm test` 36/36, `npm run test:payment` 7/7, and `npm run typecheck` passed. The CSP is report-only; no deployed-host/browser compatibility check was performed. Exact local rerun commands: `git status --short --branch`; `git branch --show-current`; `npm test`; `npm run test:payment`; `npm run typecheck`; `npx prisma validate`; `git diff --check`.
- **Supabase connector limitation — 2026-10-22:** The connected Supabase `get_project`/advisor tools returned permission denied for `ylovovgazmdeltaotabu`; the database itself was reached through the configured Prisma connection after the owner explicitly authorized querying and writing. Project dashboard metadata/advisors and backup state were not available through the connector. The current local Paystack secret variable is present, but safe prefix metadata did not confirm test-mode format; its value was never printed.
- **Gate result:** Phase 5A remains OPEN. Current application-table RLS and Data API grants have been checked and hardened, but `supabase_admin` future grants, backup/restore, rotated test-key status, hosting proxy/direct-origin controls, privacy/retention approval, CSP review/enforcement, public order-reference policy, and deployment controls remain unverified or undecided. No deployment or credential settings were changed.

**Status: IN PROGRESS — owner reviewed and approved the findings on 2026-10-22; first code-level remediation recorded below. Deployment and live database gates remain open.**

**Purpose:** Respond to the concerns raised by the two uploaded warning videos by establishing an evidence-based security baseline before implementing broader identity/admin surfaces or approving a production launch. Video content is a source of risk leads, not proof that a vulnerability exists; independently verify each concern and record what the evidence supports.

**Execution policy:** The initial audit is strictly read-only: inspect and record evidence without changing code, configuration, database state, secrets, or deployment settings. Report evidence, uncertainty, and severity first. Do not remediate or make other implementation changes until the findings have been reviewed and the owner explicitly approves the remediation scope. If an urgent exposure is confirmed, report it promptly with containment options for approval; do not claim containment until evidence shows it occurred.

**Audit scope:**
- Secrets: environment handling, ignored files, repository history, client bundles, API responses and logs. Treat the previously exposed Paystack test key as compromised. The user confirmed the key was rotated on 2026-10-16; do not record or print the key value. Verify that the rotated key is installed in the local and deployment environments before payment testing. Never use live credentials during development.
- Checkout and Paystack: server-side price/variant/quantity validation, idempotency and concurrency, transaction reference/amount/currency verification, webhook signature validation, duplicate/replayed/out-of-order events, failure recovery, and separation of payment status from browser redirects.
- Prisma/PostgreSQL/Supabase: database privileges and Data API grants, connection configuration, schema/migration safety, exposed APIs and Row Level Security where applicable; verify customer-to-order ownership and prevent anonymous, customer, or admin cross-access; review backups and restore procedures.
- Privacy and data handling: guest-order retrieval, customer-order ownership, data minimisation, collection purpose, retention/deletion, privacy-request handling, and logs for checkout, authentication, APIs, and admin actions (including access, sensitive fields, retention, and exposure).
- Identity and access separation: customer and admin authentication/authorization as distinct trust boundaries; session/cookie security, password storage/recovery, email verification, server-side order ownership and role checks, and privilege-escalation paths. Inspect account enumeration, brute-force and credential-stuffing exposure across login, recovery, and other sensitive endpoints.
- Application/API: validation, injection, CSRF protections where applicable, automated login/API abuse, rate limits and abuse controls, security headers, safe errors, and sensitive-data leakage.
- Dependencies/deployment: vulnerable or unsupported dependencies, lockfile/reproducibility, deployment configuration and environment variables, HTTPS, build/release controls, monitoring, incident response, and recovery.
- Legal/operations: assess applicable Nigerian data-protection duties, including the Nigeria Data Protection Act 2023 and relevant NDPC requirements, plus privacy notice, terms, refunds/cancellations, delivery policy, processors, retention, and breach response. Record the review and open questions; this is not a legal-compliance certification, so obtain qualified advice where needed.

**Triage, approval, and response sequence:**
1. Record each observation with source, date, evidence/location, affected asset or data, exploitability, impact, confidence, and whether it is a confirmed vulnerability, control gap, or unverified concern. Do not include secret values or unnecessary personal data.
2. Assign severity consistently: **Critical** means likely severe compromise or broad sensitive-data/payment/admin impact; **High** means material compromise of customer data, account access, checkout/payment integrity, or admin privileges; **Medium** means meaningful but constrained risk or a substantial missing safeguard; **Low** means limited impact or difficult exploitation; **Informational** means context or hardening advice without a demonstrated vulnerability. Record rationale and prioritize urgent exposure separately for prompt owner review.
3. Present the findings and proposed order of work for owner review. Record explicit approval before code, configuration, schema, credential, or deployment remediation begins. Approval must identify the accepted scope and any risk the owner elects to defer.
4. For each approved fix, define a verification method and regression cases before implementation. After the fix, record the exact commands/scenarios, environment, results, evidence, and remaining limitations. Never mark a control or test verified without that evidence.

**Deliverables:**
- Findings ranked Critical, High, Medium, Low or Informational.
- Evidence and affected file/line where available; exploitability and impact.
- Clear distinction between confirmed vulnerabilities, roadmap gaps and items needing verification.
- Prioritized remediation plan and regression-test plan.

**Acceptance criteria:**
- Critical and High findings are resolved and retested before production release, or explicitly reviewed and accepted by an authorized decision-maker where appropriate.
- No secrets are emitted in browser bundles, public API responses or logs; exposed credentials are rotated and contained.
- Checkout/Paystack integrity, customer order ownership, customer/admin separation, and admin authorization have documented verification cases and evidence.
- Dependency/configuration, logging and retention, backup/recovery, and Nigeria Data Protection Act 2023/NDPC privacy review results and open actions are recorded.
- Security checks are reproducible and actual results are documented; unrun checks are never reported as passed.

**Remediation gate:** The audit report and severity rationale have been reviewed; remediation priorities and scope are explicitly approved; each approved action has an owner and verification plan. No code or configuration change is authorized before this review and approval.

**Production-launch gate:** Launch remains blocked until all Critical and High findings are resolved or explicitly accepted by an authorized decision-maker with documented rationale, all release-blocking findings have evidence-backed retests, customer and admin access separation and order ownership are verified, required privacy/NDPA/NDPC review actions are recorded, and the owner documents the launch decision. No roadmap status or plan alone proves a control or test passed.

**Relationship to authentication:** Phase 6 identity work follows Phase 5 and Phase 5A review, triage, and owner approval of the next implementation scope. Customer accounts and admin access use distinct authentication and server-side authorization boundaries; guest checkout remains available. Complete customer authentication before launch.

### Phase 5A read-only evidence — 2026-10-19

No application code, configuration, credentials, database records, or deployment settings were changed during this review.

| Severity / status | Finding and evidence | Follow-up |
|---|---|---|
| High upstream advisories; app impact unassessed | `npm audit` reported 6 vulnerable package entries (5 High, 1 Moderate). Installed affected packages include `next@15.5.28` with `postcss@8.4.31` and `sharp@0.34.5`, and `prisma@6.19.3` with `@prisma/config@6.19.3` / `deepmerge-ts@7.1.5`. Advisory ranges affect PostCSS below 8.5.23, Sharp below 0.35.5 (multiple upstream advisories), and deepmerge-ts below 8.0.0. The application-specific reachability and upgrade compatibility have not been assessed. No upgrades were made. | Review exact advisories and affected execution paths; owner to approve a compatible upgrade/remediation plan, then retest. |
| Medium / deployment-dependent control gap — code mitigation committed 2026-10-22 | The original `getClientAddress` trusted `x-real-ip`, then the first `x-forwarded-for` address. The helper now defaults to `unknown` unless `TRUST_PROXY_IP_HEADERS=true`; admin and customer auth share the helper. Automated tests were added but have not yet been executed in a repository runtime. | Run tests/typecheck. Verify trusted proxy behavior and direct-origin blocking on the selected host before enabling proxy headers. |
| Medium / unverified database control | `prisma/harden-public-tables.sql` documents revocation of Data API roles and RLS hardening for application tables. The live Bworld Supabase database could not be inspected: the connected Supabase tool listed a different project, and its safety review rejected querying the unverified project ID. No alternate access path was used. | Confirm the correct project through the authorized Supabase connection, then inspect grants, RLS, backups, and restore evidence. |
| Medium / open privacy operations | Orders store customer name, email, phone, address, city, state, delivery note, item details, and payment totals. No owner-approved retention/deletion schedule or privacy-request process was verified in the repository. This is an operational/privacy review gap, not a finding of unlawful processing. | Owner to confirm purpose, retention/deletion, privacy-request handling, processors, and qualified NDPA/NDPC review. |
| Low / hardening gap | `next.config.ts` applies no-store, frame denial, nosniff, same-origin referrer, and noindex headers to admin routes only. A global CSP, HSTS, and Permissions-Policy are not configured in this file; whether the production host supplies any of these is unverified. | Review host-level headers and decide whether global application headers are appropriate. |
| Informational / prior finding stale | The public order-reference page now displays order reference, status, line items, and totals, but not the customer's name, email, phone, address, city, state, or note. The reference remains a bearer lookup for limited order details. | The stale Phase 0 note is corrected below; decide whether the remaining reference-based details need stronger access before launch. |
| Informational / secret scan | `.env` exists, is ignored, and is not tracked at HEAD. `.env.example` contains placeholders only. A high-confidence scan of tracked HEAD and reachable Git history emitted no credential values or high-confidence credential matches; the one current match is the `.env.example` placeholder. The user's earlier key rotation is recorded, but local and deployment installation of the rotated key was not verified. | Verify credential presence/rotation in authorized environments without printing values; keep all secret values out of logs and reports. |

**Checks run:** `npm test` passed 23/23; `npm run test:payment` passed 7/7; `npm run typecheck` passed. No production build was run because the development server is active. These checks do not verify live database privileges, customer ownership across distinct accounts, production proxy trust, backup recovery, email delivery, or production headers.

**Disposition (updated 2026-10-22):** This remains an incomplete Phase 5A audit, not a production security certification. The owner reviewed findings and authorized code remediation and database queries/hardening on `feat/storefront-development`; proxy trust remains fail-closed by default and global report-only CSP/security headers are present. Current public application tables were verified and hardened through the configured database connection as recorded above. The connected Supabase dashboard/advisor tools remain permission-denied, so project backup state and dashboard evidence are unavailable. Keep the gate open until all evidence and owner decisions above are recorded.


## Phase 6 — Customer authentication and admin access/security foundation

**Status: IN PROGRESS — customer account flows and schema are implemented; live authentication and the complete security gate remain pending.**

**Purpose:** Add optional, secure customer accounts while completing the existing admin security foundation. Guest checkout stays available. Customer and admin accounts, sessions, roles, routes, and authorization policies remain separate.

Tasks:
- Complete the reviewed identity design for customer accounts and admin access as separate authentication/authorization domains; document session, account-recovery, verification, and migration choices.
- Customer accounts: support email/password registration and sign-in, verified email, secure password recovery, and secure session creation, renewal, and invalidation. Use safe password hashing and secure cookie/session settings appropriate to deployment.
- Authorize customer order-history reads for the authenticated account only, after server-verified ownership checks. Keep guest checkout and guest-order handling intact; do not expose or link guest orders without a reviewed proof-of-ownership flow.
- Protect customer and admin sign-in, recovery, and sensitive APIs against enumeration, brute force, credential stuffing, and automated abuse with appropriately designed rate limits, safe responses, and monitoring.
- Keep admin authentication, roles, sessions, and authorization separate from customer identities; deny customer-to-admin escalation and unauthorized admin/customer/order access server-side.

**Exit gate:** Evidence-backed tests show email verification and secure recovery/session behaviour; customers can read only their own orders; guest checkout remains usable; enumeration, brute-force, and credential-stuffing protections behave as designed; and customer accounts cannot access admin routes, data, or actions. Unauthenticated and non-admin access is denied server-side. Record actual test evidence and limitations; no control is complete by assertion alone.

### Phase 6 integration notes — 2026-10-19

- Admin sign-in now has an atomic PostgreSQL-backed per-IP attempt budget (10 attempts per 15-minute window), uses keyed hashes rather than storing raw IP addresses, returns generic credential failures, rejects oversized inputs, and handles database failures without exposing error details to the user.
- Added the `AdminLoginRateLimit` Prisma table and applied the additive schema change to the configured Bworld Supabase test database. RLS is enabled and anon/authenticated/service_role CRUD grants are revoked for this table and the existing `AdminUser`, `AdminSession`, `Order`, `Product`, and `ProductImage` tables.
- Verified on 2026-10-19: Prisma schema validation and TypeScript type-check passed; the focused admin rate-limit tests passed (4/4); a database-backed throttle check allowed attempts 1–10 and denied attempt 11, then deleted its temporary test row; unauthenticated and forged-cookie admin product API requests returned 401; unauthenticated `/b/admin` redirected to `/b/admin/login`; the live database privilege queries confirmed RLS enabled and no anon/authenticated/service_role CRUD privileges on all six tables.
- The complete existing test suite has 17 passing tests and one unrelated failure: `tests/cart.test.ts` expects the former `duvet|Queen|Ivory` line key while the implementation returns the current JSON tuple `["duvet","Queen","Ivory"]`. No build was run. Prisma client regeneration could not replace its Windows engine file while the active development server held it open; the new throttle uses raw Prisma queries, and schema push intentionally used `--skip-generate`.
- Admin foundation verification is partial: live denial and the shared throttle are verified, but admin session rotation/invalidation and production proxy IP-header trust still need evidence. The configured network proxy must overwrite the client-IP header before the throttle is suitable for production.
- Implemented optional Supabase Auth email/password registration, email confirmation callback, sign-in, recovery, password update, cookie-backed sessions, and a private account order list. Checkout links an order only after server-verifying the customer; guest orders remain unlinked. Customer identities do not authorize admin access.
- Added the nullable `Order.customerId` field and `CustomerAuthRateLimit` table; `npx prisma db push --skip-generate` applied the additive schema to the configured Bworld Supabase database. `npm run db:harden` executed successfully to enable RLS and revoke Supabase Data API role privileges on the auth throttle table.
- Verified 2026-10-19: Prisma schema validation passed; TypeScript passed; all 20 tests passed. The active local development server returned 200 for `/account/login`, `/account/register`, and `/account/recover`; unauthenticated `/account/update-password` and an unconfigured `/auth/callback` correctly redirected (307). No production build was run.
- Verified 2026-10-19: the owner's dedicated test account was already present in Supabase Auth. In the existing Chrome session, `/account` rendered the signed-in account page; this route requires an email-confirmed Supabase user, so email verification and customer session creation are confirmed. That account currently has no linked orders. In a separate unauthenticated in-app-browser session, `/account` redirected to sign-in, and `/checkout` rendered its empty-cart state; no order or payment was created.
- Source review confirmed the admin panel layout and admin APIs validate a database-backed `AdminSession`; customer auth uses a distinct Supabase cookie and identity. Added three regression checks for cookie-name and middleware-gate separation. These checks establish that a customer cookie alone cannot pass the admin middleware gate, but they do not replace a live customer-only browser test.
- The `/b/admin` live check remains inconclusive for customer-to-admin isolation: the Chrome profile used for the customer session also had an active admin session, and the admin dashboard loaded. A clean customer-only browser session is needed to verify denial without disturbing the existing admin session. Account-order ownership still needs separate-user test data; recovery email delivery, session renewal/invalidation, and admin session rotation/invalidation remain unverified. Production proxy IP-header trust also remains unverified.
- `npm test` passed all 23 tests and `npm run typecheck` passed on 2026-10-19. The local dev server is reachable in the browser; command-line localhost checks were unavailable from the execution shell. No production build was run.
- **Local revalidation — 2026-10-22:** On the target `feat/storefront-development` checkout, `npm test` passed 36/36, `npm run test:payment` passed 7/7, `npm run typecheck` and `npx prisma validate` passed after the global response-header change. `git diff --check` passed. These checks do not establish live customer/admin separation, cross-account ownership, recovery delivery, session invalidation, admin authorization on live routes, or production proxy trust. Live database evidence and the authorized hardening are recorded in Phase 5A above.
- **Source review — 2026-10-22:** Customer recovery responses are generic; password changes require a short-lived recovery cookie plus a server-verified confirmed Supabase user, and successful changes revoke the Supabase global session. Middleware keeps the customer Supabase cookie separate from the admin cookie; admin routes require the admin cookie, and the server-side admin/session guards remain independently enforced. These source checks are not live recovery-delivery, customer-only admin-denial, cross-account ownership, or session invalidation evidence.
- **Phase 6 remains IN PROGRESS.** The required isolated-account live checks and Phase 5A external gates are not evidenced as complete. Phase 5A findings were reviewed and approved by the owner on 2026-10-22; code remediation and targeted database hardening are recorded there. Phase 7 was started on 2026-10-19 by explicit owner direction while these gates remain open.
## Phase 7 — Admin catalogue and inventory management

**Status: IN PROGRESS — owner-directed start on 2026-10-19; Phase 5A and Phase 6 exit evidence remain open.**

**Purpose:** Let authorized staff maintain what the storefront sells.

Tasks:
- Build an admin overview and product/category management workflow.
- Support create, view, edit, publish/unpublish, and archive/deactivate operations as appropriate.
- Manage variants, prices, images, descriptions, categories, and availability/stock if stock policy is defined.
- Add validation and safeguards against invalid slugs, negative prices, accidental destructive actions, and inconsistent variants.
- Connect the storefront to the approved catalogue source of truth.

**Exit gate:** Authorized admin changes persist and are reflected accurately on the storefront; unauthorized mutations are blocked.

### Phase 7 initial implementation note — 2026-10-19

- The repository already contains a database-backed admin product list, create/edit form, status filters, archive/restore, guarded deletion, variant and price validation, and product-image upload/reordering. Storefront catalogue reads accept only `ACTIVE` products. These paths were source-reviewed; live persistence/reflection was not tested in this turn.
- Fixed a malformed archive/restore API body edge case: JSON `null`, arrays, primitives, missing status, and unknown statuses now receive controlled validation rather than throwing while accessing `body.status`. Added pure regression coverage in `tests/catalogue-validate.test.ts`.
- Verification: `npm test` passed 24/24 and `npm run typecheck` passed. No database writes or live product changes were made.
- This phase was started by explicit owner instruction while Phase 5A review and Phase 6 live verification remain incomplete. This records a scope override only; it does not mark either prior gate complete or indicate production readiness.
- Live admin verification on 2026-10-19: created `QA Temporary Product - Phase 7`, edited its price from ₦1 to ₦2, and confirmed the saved change was live on the shop. Added a `QA Sample` size at ₦2 and verified it appeared on the product page; archiving removed the item from the Decoration Novels listing, and restoring returned it. The item was archived again and confirmed hidden from the storefront. No photo, order, or payment was created.
- Clean-session authorization check on 2026-10-19: an unauthenticated same-origin PATCH targeting the archived QA product returned HTTP 401. A subsequent authenticated admin view confirmed the item remained archived, at ₦2, with its original description. This confirms the admin mutation guard blocks a caller without an admin session.
- Replaced the archive action's browser-native confirmation with an in-page accessible confirmation dialog. The prompt, cancel option, and confirm action were exercised in the live admin UI; the product ended archived and hidden. The permanent-delete action was not triggered.
- Final verification after the UI change: `npm test` passed 24/24 and `npm run typecheck` passed. Product photo upload/reordering was not exercised because no real product photo was supplied; existing upload validation and implementation were source-reviewed. The temporary QA record remains archived and hidden from shoppers; it was not permanently deleted.
- **Phase 7 exit gate passed 2026-10-19.** Authorized create/edit/archive/restore changes persisted and were reflected on the storefront, and an unauthorized mutation was rejected. This does not close the separately open Phase 5A or Phase 6 gates, and it does not indicate production readiness.

## Phase 8 — Admin order operations

**Status: COMPLETE — Phase 8 exit gate passed 2026-10-19.**

**Purpose:** Make orders actionable after checkout.

Tasks:
- Build a protected order list and detail view with search/filtering and useful status information.
- Display customer, delivery, item, total, payment, and timestamp information only to authorized staff.
- Separate payment status from fulfilment status.
- Define allowed operational transitions, record status changes, and prevent accidental overwrites of payment evidence.
- Provide clear handling for pending, paid, failed, cancelled, and fulfilled orders as the final business workflow requires.
- Never let a manual admin action silently forge a successful payment.

**Exit gate:** Staff can reliably locate and process orders, status transitions are controlled, and sensitive order data remains private.

### Phase 8 execution notes — 2026-10-19

- Added the protected `/b/admin/orders` list with search by order reference, customer name, email, and phone, plus separate payment and fulfilment filters. The list is newest-first and capped at 100 rows; search narrows older orders.
- Added a protected order detail page with customer/delivery information, items and variant details, totals, payment timestamps, and fulfilment history. Admin authorization is enforced by the existing panel session guard; the mutation endpoint independently validates the database-backed admin session and same-origin request.
- Added a separate fulfilment status and append-only admin audit events. Allowed transitions are unfulfilled → processing → fulfilled for paid orders, or unfulfilled → cancelled for failed-payment orders. Pending orders cannot be cancelled while payment may still complete. Paid orders cannot be manually cancelled; payment status and evidence remain exclusively controlled by Paystack verification.
- Synced the additive Prisma schema to the configured Supabase database and applied the existing RLS hardening script to the new audit table. Read-only metadata and Prisma checks confirmed the fulfilment column is queryable and RLS is enabled. No order/customer rows were changed.
- Automated transition cases added. Final verification: `npm test` passed 27/27; `npm run typecheck`, `npx prisma validate`, and `git diff --check` passed. A read-only Prisma query confirmed an existing row defaults to `UNFULFILLED`; it printed no customer/order details. No production build was run while the active dev server was in use.
- First live route review exposed a stale Prisma client retained by the already-running Next.js process: the runtime validator did not recognize `fulfillmentStatus`, although the database and generated client files were current. Added a `predev` generation hook so a clean dev-server restart always regenerates the client. The production `postinstall` hook already does the same before deployment. After the owner restarted the dev server, the paid-order filtered list and a paid test-order detail page both rendered successfully; no order was changed. No production deployment/build was run.
- Owner verified the fulfilment transition flow in the browser on a paid test order: UNFULFILLED → PROCESSING → FULFILLED. The history records both admin actions and payment remains PAID. This passed the Phase 8 exit gate. The order was test data; no production build or deployment was performed.

## Phase 9 — WhatsApp ordering and store configuration

**Purpose:** Support the alternative ordering path without confusing it with a confirmed online order.

Tasks:
- Verify WhatsApp number configuration and generated messages on product and cart pages.
- Clearly state that WhatsApp orders are requests until staff confirms availability, delivery, and payment details.
- Move business-specific settings (WhatsApp number, delivery rules, public site URL, and similar settings) into documented configuration.
- Confirm links and fallback behaviour when WhatsApp is not configured.
- Confirm the store's contact, delivery, returns/refunds, privacy, and terms copy with the owner before publishing policy claims.

**Exit gate:** WhatsApp links work with the real configured number; customer expectations and business policies are clear and accurate.

### Phase 9 continuation — 2026-10-22

- Added `/store-information` and a footer link covering contact, delivery, returns/refunds, privacy, and terms. Because business wording remains unconfirmed, every affected section clearly identifies itself as provisional and asks customers to confirm details before payment; no delivery area, turnaround time, return entitlement, or legal term was invented.
- The local WhatsApp configuration is present and normalizes to an accepted Nigerian number format. The number itself was not printed, sent, or opened in WhatsApp. The configured public site URL is local, not a production hostname.
- `npm run typecheck` passed and `git diff --check` passed. No browser visual check or outgoing WhatsApp message was performed.
- **Phase 9 remains IN PROGRESS.** The owner must confirm the actual policy/contact details and production hostname before the provisional content can be replaced and this phase can pass its exit gate.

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

### Phase 10 continuation — 2026-10-28

- Updated the pinned OpenNext Cloudflare adapter to 1.20.9 and Wrangler to 4.154.0; the lockfile resolves Next.js 16.4.3. `npm audit` reports 0 vulnerabilities. No force upgrade was used.
- Migrated `src/middleware.ts` to `src/proxy.ts` and renamed the exported function to `proxy`, following the Next.js 16 convention. This removes the deprecation warning seen in the initial build; route matching and request handling logic were preserved.
- Verification on this branch: `npm test` passed 39/39; `npm run test:payment` passed 7/7; `npm run typecheck`, `npx prisma validate`, `npm audit`, `git diff --check`, and `npm run build` passed. The successful build used Next.js 16.4.3 and generated the storefront, account, checkout, admin, order, and store-information routes. Node emitted a non-failing module-type warning during the focused payment test.
- No lint script is configured. There is no checked-in `prisma/migrations` history; schema validation passed, but a production migration/deployment was not attempted. Environment variable names were inspected without printing values; `.env` is ignored and the tracked environment example files contain placeholders. This was not a full historical-secret scan.
- A live local review initially exposed a development-only database selection bug: `getDb()` always used Wrangler's placeholder loopback Hyperdrive URL instead of `.env`'s configured database. `src/lib/db.ts` now uses `DATABASE_URL` only when `NODE_ENV=development`; deployed Workers continue using the Hyperdrive binding. The local `/shop` route then returned HTTP 200 and catalogue results; search for “curtains” returned the three matching products. At 390×844, the registration and shop pages were visually reviewed; the shop document had no horizontal overflow and the browser reported no errors. The compact mobile header showed icon-only branding and cart. The desktop shop layout was also reviewed. No login, order, payment, or database write was performed.
- The shop category links now remain expanded on desktop and use a native disclosure control on mobile, showing “All” by default. Opening it reveals the category choices; selecting a category updates the label and collapses the menu. Verified at 390×844; desktop filter visibility was confirmed unchanged.
- After the development-only fix, `npm test` passed 39/39, `npm run test:payment` passed 7/7, `npm run typecheck`, `git diff --check`, and `npm run build` passed. The production build compiled with the Hyperdrive production binding path intact. `npm audit` remains at 0 vulnerabilities.
- **Phase 10 remains IN PROGRESS.** Comprehensive keyboard/contrast/reduced-motion checks, failure-path checkout verification, full admin/customer acceptance scenarios, backup/deployment evidence, and a full secret-history scan remain outstanding. No production deployment or payment was performed. Phase 9 and Phases 5A/6 remain open under their existing exit gates.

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
| 0 — Baseline audit | COMPLETE | Baseline audit verified 2026-10-13 on `feat/storefront-development`; working tree was clean. TypeScript passed and an isolated production build passed on Next.js 15.5.0, generating 33 static pages without touching the live preview output. No dedicated lint/test scripts, lockfile, or CI workflows are configured; the build completed its lint/type validation steps. Configuration findings and critical defects remain documented below for their owning phases. |
| 1 — Brand and foundation | COMPLETE | Brand and responsive review completed 2026-10-13 at desktop and 390×844 mobile: supplied wordmark renders correctly; DM Serif Display/DM Sans, palette, and layout align with the direction; header/navigation and responsive rules were reviewed. Focus-visible outlines and reduced-motion handling are present. Title, description, and theme colour are defined. The supplied icon-only BlueBG SVG was selected for favicon metadata; no new brand image was created. No broken assets or obvious accessibility regressions were observed. |
| 2 — Catalogue | COMPLETE (Phase 2 exit gate) | Catalogue-specific gate verified 2026-10-13: rules documented; 26 products across 11 populated categories; no integrity errors; size base prices match lowest variants. Search, filtering, product details, related items, and size-price updates were verified in the live preview. Metadata/image-path guardrails were added, and assigned images render with a category-tinted CSS fallback layer. No real product photos were supplied or invented; prices and copy remain placeholders, and no stock is treated as authoritative. TypeScript and isolated production build passed; the active preview output was left untouched. Phases 0 and 1 are complete. |
| 3 — Shopping experience | COMPLETE (manual Phase 3 acceptance verified) | Multi-variant UI matrix verified 2026-10-13 in the live preview: Classic Cotton Bedsheet Set retained Single/Blush ×3, King/Sage ×1, and Single/Cream ×1 as three lines; the duplicate combination merged, prices were ₦14,000/₦29,000 as catalogued, and a King/Sage quantity edit/removal left sibling lines independent. The same cart survived refresh. Decor Book Stack: Classics required no size/colour selection, used its ₦11,000 base price, and survived refresh. Existing unrelated cart data was preserved. Broader desktop/390×844 browse-to-cart review, quantity cap, totals, hydration gating, and empty state were also verified; TypeScript passed and the live dev routes compiled without a runtime overlay. Persisted malformed/stale-data cases are documented in the Phase 3 test plan; implementation was source-reviewed, but those automated cases remain pending Phase 10 because no test runner is configured. Product selection now presents only “Continue to order” and “Or add to cart and keep shopping”; the cart retains checkout and WhatsApp ordering. The updated labels/actions were verified without changing cart contents. |
| 4 — Checkout and delivery | COMPLETE (Phase 4 exit gate) | Verified 2026-10-13: test-mode Paystack checkout with fake customer data created one database-backed order using server-calculated pricing and delivery; exact replay with the same UUID idempotency key returned the same authorization URL, and the database count was one. Earlier malformed-root/null-item requests returned HTTP 400. TypeScript and Prisma schema validation passed. Delivery fee/threshold remain configurable placeholders pending owner confirmation; the test payment was not completed. See Phase 4 execution notes. |
| 5 — Payment and order lifecycle | COMPLETE (2026-10-15) | Test-mode payment, duplicate/invalid webhook handling, amount/currency checks, and the seven focused checks are recorded in Phase 5 execution notes. |
| 6 — Customer authentication/admin security | IN PROGRESS | Customer account flows and additive schema are implemented. Earlier live checks confirmed a verified test account session, unauthenticated account redirect, and guest checkout empty-cart behavior; they did not verify cross-account ownership or clean customer-only admin denial. Target-branch regression tests now pass 36/36; payment tests 7/7 and typecheck pass (2026-10-22). Source review confirms separate cookie/auth boundaries and server-side admin guards; these do not replace live customer/admin isolation, cross-account ownership, recovery delivery, session invalidation, or abuse-control evidence. Current database table grants/RLS were checked and hardened as noted in Phase 5A. Supabase dashboard/advisor connector access remains denied. Phase 7 was started on 2026-10-19 by explicit owner direction despite the open Phase 5A/6 gates. |
| 7 — Admin catalogue/inventory | COMPLETE (Phase 7 exit gate, 2026-10-19) | Source review and prior validation hardening are recorded above. Live admin create/edit/variant/archive/restore persistence and storefront reflection were verified with a temporary product; the item remains archived and hidden. An unauthenticated same-origin PATCH returned HTTP 401, and the admin view confirmed no data changed. The in-page archive confirmation was exercised. `npm test` passed 24/24 and `npm run typecheck` passed. Photo upload/reordering was not exercised because no real product photo was supplied. Phases 5A and 6 remain open; Phase 7 completion does not change their status or indicate production readiness. |
| 8 — Admin order operations | COMPLETE (Phase 8 exit gate, 2026-10-19) | Protected order list/detail, payment/fulfilment separation, controlled transitions, admin audit history, Supabase RLS, and runtime safeguards verified. Owner confirmed the paid test-order transition to PROCESSING then FULFILLED; the browser showed both history events and payment remained PAID. `npm test` passed 27/27; TypeScript and Prisma schema validation passed. See Phase 8 execution notes. |
| 9 — WhatsApp/configuration | IN PROGRESS | 2026-10-19/20: WhatsApp parsing, encoded messages, and empty fallback are implemented; previous live review confirmed WhatsApp links on the paid order-help page and footer, with no message sent. The cart remains the only order-initiation page with WhatsApp; its copy says availability, delivery, and payment need staff confirmation. 2026-10-22: Added a provisional `/store-information` page and footer link for contact, delivery, returns/refunds, privacy, and terms. Local WhatsApp value is configured and format-valid (value not disclosed); the public site URL is local, not a production hostname. Typecheck and `git diff --check` passed; no visual browser review or outgoing WhatsApp message was performed. Owner confirmation of policy wording and production URL is still required, so Phase 9 is not complete. |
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
- `npm run typecheck` passed 2026-10-13. An isolated `npm run build` passed with Next.js 15.5.0 and generated 33 static pages; the build used a source snapshot and did not touch the active dev server `.next` directory. No dedicated lint or test script is configured, and no automated test suite is present.
- Runtime configuration requires PostgreSQL via `DATABASE_URL` and a Paystack secret for payment flows. The documented delivery fee (₦3,500) and free-delivery threshold (₦75,000) are explicitly placeholders pending owner confirmation.
- Catalogue prices, copy, variants, and images are documented as placeholders; static product data is currently the checkout pricing source of truth.

### Findings to resolve in the appropriate roadmap phases
1. **Historical concern — order-page privacy:** The 2026-10-12 baseline note reported that `src/app/order/[reference]/page.tsx` rendered a customer's full delivery address on a public URL. The 2026-10-19 source review found that the current page displays the order reference, status, items, and totals, but no customer name, email, phone, address, city, state, or delivery note. The earlier full-address finding is stale for current source. The reference remains a bearer lookup for limited order details; decide whether that is acceptable before launch.
2. **High — payment verification completeness:** the return page checks Paystack's transaction status and amount through `markOrderPaid`, but the verification path does not explicitly compare the returned transaction reference and currency to the expected reference and NGN. The webhook handler also does not validate currency. Add these checks and tests in Phase 5.
3. **Medium — malformed checkout items:** checkout checks that `items` is an array but does not validate each entry as a non-null object before reading its properties. Malformed entries can trigger an unhandled server error instead of a controlled 4xx response. Address in Phase 4.
4. **Medium — duplicate checkout submissions:** each submission creates a fresh order reference; no idempotency key or duplicate-submission protection is visible in the checkout route. Define and test retry behaviour in Phase 4.
5. **Medium — test coverage/automation:** no test or lint script and no CI workflow are currently configured. Establish reproducible checks after running the baseline locally; avoid claiming test/build success until evidence exists.
6. **Existing good controls:** checkout recalculates prices and delivery server-side; Paystack webhook signatures are checked against the raw request body with HMAC-SHA512 and timing-safe comparison; payment updates compare the collected amount to the stored order total; failed-state updates only affect pending orders.
7. **Expected later-phase gaps:** no admin authentication or management surface is present in the reviewed schema/files. Do not add admin features before Phase 0 exits and the preceding catalogue, shopping, checkout, and payment phases are addressed.

### Phase 0 exit gate
**Passed 2026-10-13.** The baseline report and critical findings are recorded; TypeScript and the isolated production build passed, and missing lint/test automation is explicitly documented. Outstanding security, checkout, and payment issues remain assigned to their later roadmap phases.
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

**Current state:** Phases 0–5 — including payment and order lifecycle integrity — are recorded complete. Phase 5A remains open after targeted code remediation and authorized Supabase hardening; `supabase_admin` defaults, backups, deployment/proxy evidence, key mode, and owner decisions remain outstanding. Phase 6 remains in progress: source-level identity boundaries are present, but live customer/admin isolation, cross-account ownership, recovery delivery, and session invalidation are still unverified. Phase 7 admin catalogue/inventory is complete as of 2026-10-19 after passing its live persistence/storefront and unauthenticated mutation checks. Phase 8 admin order operations passed its exit gate on 2026-10-19 after the owner verified a paid test order through processing to fulfilled while payment remained paid. This does not close Phase 5A or Phase 6 and does not indicate production readiness.

## Cloudflare deployment-readiness handover — 2026-10-23

**Checkpoint: NOT DEPLOYMENT-READY. Do not connect the main Supabase database, run migrations, configure live Paystack, change DNS, or deploy publicly.** The owner wants to review database access, backups/recovery, and migration planning together before the main database is connected. No Cloudflare Worker has been created.

Verified implementation commit pushed to `feat/storefront-development`: `65eb28dba326bfac828959b8a2c52920ce97e2ed`. This commit did not trigger a Cloudflare deployment; the authenticated account had no Workers & Pages projects at verification time.

### Five-phase execution record

| Work phase | Status | Evidence |
|---|---|---|
| 1 — Verify repository and deployment state | COMPLETE | Inspected `Bront888/Bworld-interiors`, branch `feat/storefront-development`; local and remote were at `b8b58fd7c49bb4d2ec83247e2ca35c790f48d307`, with a clean tree before this work. Rollback/source baseline: `cffe4d63f6e1b6c5a2c01182ef0281b8a429e781`. No `.github` workflow directory or workflow configuration is present in the checked-out branch. The authenticated Cloudflare account’s Workers & Pages overview showed “No projects found”; the Create an app wizard was left untouched. Thus this account currently has no Workers Build configured for this repository. Recheck GitHub and Cloudflare immediately before any future push or deployment. |
| 2 — Resolve TypeScript errors | COMPLETE | `FulfillmentControl.tsx` now treats response JSON as `unknown`, checks the object shape and server error, and accepts a status only if it is in the known fulfillment-status list. `npm run typecheck` passes. Middleware-generated admin denials now receive site security headers, `Cache-Control: no-store, max-age=0`, and `X-Robots-Tag: noindex, nofollow`; local runtime checks verified the 401/redirect headers. |
| 3 — OpenNext and Worker compatibility | PARTIAL — build passes, runtime gate fails | Next `15.5.28` was rejected by OpenNext as unsupported. In an isolated temporary checkout, Next `16.4.2`, React/React DOM `19.3.1`, OpenNext Cloudflare `1.20.13`, and node-postgres `8.16.3` were tested. The existing Prisma/PostgreSQL architecture was retained. `pg-cloudflare` is now listed in `serverExternalPackages`, which resolved the adapter bundling error; the manual `open-next.config.ts` remains in use. The OpenNext build and Wrangler dry run passed. The local Worker started only with a simulator-supported date override (`2026-10-13`); the checked-in date remains `2026-10-23`. A database-backed `/shop` request fails in the local Worker with a missing Prisma `query_compiler_bg.wasm` file (`/bundle/node_modules/.prisma/client/query_compiler_bg.wasm`). This remains unresolved; no product query or database-backed runtime behavior is verified. OpenNext warns that Windows is not fully supported. WSL is not installed in the working environment. |
| 4 — Verification | PARTIAL — automated checks pass, integration gates remain | On the working checkout with a loopback-only placeholder database URL: `npm run typecheck` passed; `npm test` passed 36/36; `npm run test:payment` passed 7/7; `npx prisma validate` passed; `git diff --check` passed. In the isolated checkout with fake values only: `npx opennextjs-cloudflare build` passed; `npx wrangler deploy --dry-run --outdir .wrangler-dry-run` passed and did not deploy. Local Worker smoke tests: `/cart`, `/checkout`, `/store-information`, and `/b/admin/login` returned 200; unauthenticated `/api/admin/products` returned 401; unauthenticated `/b/admin/orders` redirected (307); malformed `/api/checkout` returned 400; unsigned `/api/paystack/webhook` returned 401. Security headers were verified on storefront and middleware denial responses after the fix. `/shop` returned 500 due to the Prisma WASM runtime error. Real catalogue/images, authenticated customer/admin/fulfillment, rate-limit persistence, successful order creation, Paystack API test transaction/webhook, and database-backed checkout were not verified because there is no isolated PostgreSQL test service or valid Paystack test credential. The fake `sk_test_placeholder_only` was not used against Paystack. |
| 5 — Handover and deployment checkpoint | INCOMPLETE | This record captures the known config, evidence, risks, and resume sequence. The explicit deployment-ready gate is withheld until the Prisma Worker runtime is fixed and database-backed tests are run against disposable test resources. The verified implementation commit is pushed; no Cloudflare Worker or public deployment was created. |

### Changes in this work

- Added `open-next.config.ts` with the Cloudflare OpenNext adapter; retained Next.js rather than switching to vinext.
- Updated dependency declarations and lockfile to the tested Next/OpenNext/React versions; pinned `pg` to `8.16.3`, the version documented by Cloudflare for Hyperdrive.
- Externalized `pg-cloudflare` for the Worker's conditional runtime package.
- Fixed safe validation of the fulfillment API response and added security headers to admin middleware early-return responses.
- No Supabase connection was made and no schema, migration, DNS, Cloudflare project, production environment, or Paystack configuration was changed.

### Current Cloudflare configuration and required settings

- `wrangler.jsonc` points to `.open-next/worker.js`, names the Worker `bworld-interiors`, sets `workers_dev: false`, binds `.open-next/assets`, and defines `WORKER_SELF_REFERENCE`.
- The `HYPERDRIVE` binding ID is deliberately all zeroes and is not deployable. Its local connection string points only to `127.0.0.1` and a disposable placeholder database. Do not replace either until the database access review is complete.
- Cloudflare Workers Builds should use the manual adapter build `npx @opennextjs/cloudflare build`; do not accept automatic framework conversion to vinext. Do not set a public deployment command or connect a custom domain until the owner approves the deployment session.
- Build-time public configuration names: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_DELIVERY_FEE`, and `NEXT_PUBLIC_FREE_DELIVERY_OVER`.
- Runtime secrets/variables: keep `PAYSTACK_SECRET_KEY` in test mode (`sk_test_…`), generate a high-entropy `RATE_LIMIT_SECRET`, and keep `TRUST_PROXY_IP_HEADERS=false` until Cloudflare header behavior and origin isolation are verified. Never set a production database URL as the rate-limit key. The app uses the `HYPERDRIVE` binding for database access; no production `DATABASE_URL` should be exposed to the Worker.
- Custom domain: do not add a domain or change DNS now. In the later session, verify domain ownership, HTTPS/TLS, Worker route, redirect/canonical URL, and rollback before activation.
- Hyperdrive/Supabase: first review the exact Supabase project, direct Postgres host/connection mode, least-privilege role, network access, expected workload, and connection limits together. Cloudflare’s Hyperdrive guidance requires a compatible direct Postgres connection and supported driver setup; do not use the Supabase pooler by assumption. No connection string or credential is recorded here.
- Backups/recovery: before any main-database connection or migration, create/verify a fresh Supabase backup or export, confirm point-in-time recovery/retention availability, agree on restoration steps and recovery owner, and rehearse recovery against an isolated copy. Inspect every proposed migration and its rollback/forward-fix plan together. No production migration has run; no `prisma/migrations` directory exists in this branch.

### Risks, blockers, and rollback

- **Blocking runtime issue:** local Worker requests using Prisma cannot load `query_compiler_bg.wasm`; catalog/database-backed paths are therefore unverified. Fix and reproduce this in a supported Linux/Cloudflare local runtime before declaring readiness. The Windows machine reports OpenNext compatibility limitations, and WSL is absent; do not infer production success from the successful bundle or dry run.
- **Database and payment checks pending:** no disposable PostgreSQL service was available, and no valid Paystack test secret was provided. Main Supabase was not touched. Payment logic unit tests are not equivalent to a Paystack test-mode transaction and signed webhook.
- **Placeholder binding:** the all-zero Hyperdrive ID prevents a real deploy by design. Do not connect it to the main database before the owner-led review.
- **Configuration decisions pending:** custom domain/site URL, delivery fee/threshold, WhatsApp number, Supabase Auth redirect URLs, proxy trust, admin bootstrap, and recovery/monitoring need confirmation in the deployment session.
- **Rollback reference:** source baseline is `cffe4d63f6e1b6c5a2c01182ef0281b8a429e781`; latest verified branch baseline before these edits was `b8b58fd7c49bb4d2ec83247e2ca35c790f48d307`. Use a normal revert of the deployment commit rather than a history rewrite. If a Worker is later deployed, use Cloudflare’s prior-version rollback only after confirming its database compatibility; a code rollback does not reverse schema changes.

### Exact next session sequence

1. Recheck the latest `feat/storefront-development` SHA, working tree, Cloudflare Workers & Pages projects/Build settings, and GitHub triggers; do not assume today’s state remains current.
2. Resolve and reproduce the Prisma WASM issue in a supported Linux/Cloudflare local runtime, then run the OpenNext build and Worker runtime against a disposable PostgreSQL database. Verify catalogue, images, auth/admin/fulfillment, rate limits, checkout, and webhook.
3. Review the Cloudflare Worker bindings and build/deploy commands together. Keep Paystack on test credentials and use non-public preview behavior only after the owner confirms.
4. Before a main Supabase connection, review its exact endpoint/role, backup and recovery evidence, schema diff/migration plan, and rollback together. Do not connect or migrate until this explicit review is complete.
5. Enter secrets in the Cloudflare dashboard together; do not send secrets in chat or commit them. Confirm custom-domain and DNS changes separately. Deploy publicly only after a separate explicit owner approval.
6. At the deployment session, perform smoke tests and verify the selected Cloudflare version/rollback route; stop immediately if the database, runtime, payment, or security evidence diverges from this record.

Official implementation references reviewed: [Cloudflare OpenNext adapter](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/), [OpenNext database/Prisma guidance](https://opennext.js.org/cloudflare/howtos/db), [Cloudflare Hyperdrive and PostgreSQL](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/), and [Cloudflare Prisma ORM/Hyperdrive guidance](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/prisma-orm/).


## Security remediation follow-up — 2026-10-23

**Working branch:** `feat/storefront-development` only. No changes were made to `main`; no deployment or production database operation was performed.

### Source changes implemented

- Added admin account lockout: five failed password attempts lock the account for 15 minutes. Failure increments and lock state are updated in one PostgreSQL statement; a successful login uses a conditional update so a concurrent lock cannot be silently cleared after password verification. A successful login resets the counter and lock.
- Changed trusted client-IP resolution to return no address when proxy trust is disabled or no valid trusted IP is available. It prefers Cloudflare's `CF-Connecting-IP` when present and rejects an invalid value rather than falling back to a different, potentially spoofable header.
- Removed the shared `unknown` IP rate-limit bucket. Sharing one bucket could allow one visitor to deny service to all customers/admins. When no trusted IP is available, IP-based application throttles are skipped; therefore this is **not** a launch-safe production configuration.
- Added a PostgreSQL-backed checkout throttle of 20 attempts per trusted IP per 15 minutes. It uses the existing `CustomerAuthRateLimit` storage table with a distinct HMAC scope; raw IP addresses are not stored. Checkout fails with HTTP 503 if the throttle storage/configuration fails after a trusted address is identified, and HTTP 429 when the budget is exceeded. Checkout idempotency behavior is retained.
- Documented the dedicated production `RATE_LIMIT_SECRET`. It must be high entropy, separate from database credentials, and configured only in the runtime secret store.
- Added unit tests for lockout policy, trusted proxy parsing, and checkout budget boundaries.

### Verification status

- **Not run in this session:** `npm test`, `npm run typecheck`, production build, or live integration tests. GitHub repository editing tools were used to commit the source changes; they do not execute the repository test suite. Do not treat the added tests as passing until they run in the working development environment.
- CSP remains `Content-Security-Policy-Report-Only`. Enforcing it without a production-like browser compatibility run could break Next.js hydration, Supabase authentication, images, or payment navigation. Promotion to an enforced CSP remains a deliberate gate, not a completed protection.
- The checkout throttle reuses an existing rate-limit table and introduces no Prisma schema change. Confirm the existing table exists in the target database before enabling trusted-IP throttling there.
- The current source still does not prove the hosting edge overwrites spoofable headers, blocks direct-origin access, or has `TRUST_PROXY_IP_HEADERS=true` configured. Do not enable that setting until these conditions are verified.
- Production secret configuration, live security headers, database grants/RLS, backups/recovery, Cloudflare runtime compatibility, and production payment behavior remain unverified. No production keys or secrets were accessed.

### Required next verification gate

1. On `feat/storefront-development`, run `npm test`, `npm run typecheck`, `npm run test:payment`, `npx prisma validate`, and the supported OpenNext/Worker build checks.
2. In an isolated test database, exercise five failed admin logins, lock duration/expiry, success reset, concurrent attempts, checkout attempt 20/21, and legitimate idempotent retries.
3. Verify Cloudflare sanitizes `CF-Connecting-IP` and direct origin is unreachable before setting `TRUST_PROXY_IP_HEADERS=true`; use a dedicated high-entropy `RATE_LIMIT_SECRET`.
4. Run a browser smoke test in the supported Cloudflare runtime, review CSP violation reports, and only then decide whether to enforce CSP.
5. Keep the deployment-readiness gate closed until the Prisma Worker runtime, database-backed routes, payment integration, and recovery checks are verified. Do not merge to `main` without explicit owner authorization.
### Hyperdrive binding update — 2026-10-23

- The owner created a Cloudflare Hyperdrive configuration for the main Bworld Interiors Supabase PostgreSQL database. Configuration ID: `623d586f123b48f6bc74f6cf8ec65fd6`.
- Updated `wrangler.jsonc` on the review branch `chore/cloudflare-hyperdrive-binding` so the `HYPERDRIVE` binding references this real configuration ID instead of the all-zero placeholder.
- The local-only `localConnectionString` remains pointed at `127.0.0.1` / `bworld_preview`; it is for local preview only and is not the production database URL.
- No schema changes, migrations, database queries, role changes, DNS changes, or Worker deployment were performed by this repository edit. Creating the Hyperdrive configuration stores the database connection settings in Cloudflare, but the application has not been deployed using the binding.
- The Prisma WASM runtime failure affecting `/shop` remains unresolved. Do not treat this config edit as proof that database-backed routes work.
- This change is isolated on `chore/cloudflare-hyperdrive-binding`; it has not been merged into `feat/storefront-development`. Review the diff and check Cloudflare build triggers before promoting it, because a commit to the configured build branch may initiate deployment automatically.


### Wrangler runtime configuration alignment — 2026-10-24

- Created branch `chore/runtime-wrangler-config` from `main`; no merge or deployment was performed.
- Updated `wrangler.jsonc` to set `workers_dev: true`, matching the owner's currently working `workers.dev` URL, and added the known canonical runtime `NEXT_PUBLIC_SITE_URL=https://bworld-interiors.chinedumjideofor.workers.dev` plus `TRUST_PROXY_IP_HEADERS=false` under `vars`.
- Never put `RATE_LIMIT_SECRET`, `PAYSTACK_SECRET_KEY`, database credentials, or other secrets in `wrangler.jsonc` or source control. Set secrets separately in the Cloudflare runtime environment or with `wrangler secret put <NAME>` for the correct Worker/environment. Confirm they exist in Production runtime settings after deployment.
- Dashboard-only runtime values are not automatically captured by Git. Before promoting this branch, reconcile the non-secret runtime variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, delivery values, and any other variables actually read by server code) with the intended `wrangler.jsonc` `vars` block. Use the exact non-secret values already configured; do not use placeholders, and keep build-time `NEXT_PUBLIC_*` values aligned with runtime values where the code reads them in both contexts.
- No production secrets were read or written by this repository change; no database, schema, role, migration, or deployment actions were performed. Verify config and review the diff before any merge/deploy.

### Delivery policy confirmed and display/charge mismatch fixed — 2026-11-06

- **Owner decision:** flat delivery fee ₦3,000; free delivery at or above a ₦60,000 subtotal. These are now the defaults in `src/lib/config.ts` (`CONFIRMED_DELIVERY_FEE`, `CONFIRMED_FREE_DELIVERY_OVER`) and the single source of truth.
- **Defect fixed:** `NEXT_PUBLIC_*` values are inlined into the browser bundle at build time, while `wrangler.jsonc` `vars` exist only at Worker runtime. Production's Workers Build had no delivery variables, so the browser used the old ₦3,500 / ₦75,000 fallbacks while the server charged the ₦3,000 runtime var. The threshold var was also misnamed `NEXT_PUBLIC_DELIVERY_OVER` (introduced in `ee11aad`, no consumers), so ₦60,000 was never applied anywhere. Removed both runtime delivery vars from `wrangler.jsonc`, removed the placeholder values from the example env files and preview script, and updated README.
- **Guard:** `tests/delivery.test.ts` covers the confirmed values, the ₦59,999 / ₦60,000 boundary, malformed overrides, and fails if `wrangler.jsonc` reintroduces `NEXT_PUBLIC_DELIVERY_*` runtime vars.
- **Verification:** `npx tsc --noEmit` passed; `npm test` 44/44; `npm run test:payment` 7/7; `git diff --check` passed. OpenNext build passed. The built browser chunk contains the 3000 / 60000 defaults. In a local `wrangler dev` Worker against a disposable PostgreSQL database, a ₦58,000 cart stored delivery ₦3,000 and a ₦72,000 cart stored delivery ₦0. Paystack is unreachable from that sandbox, so those orders were correctly marked FAILED; no payment was attempted.
- **Not yet in production:** production builds from `main` only (Workers Builds → Production branch `main`, confirmed by the owner's dashboard screenshot). This change is on `feat/storefront-development` and reaches production only after an owner-approved merge. After deploy, the two runtime delivery variables shown in the Cloudflare dashboard disappear because `wrangler deploy` replaces plaintext runtime vars with `wrangler.jsonc`. Remove any local `.env` delivery values copied from the old example (3500 / 75000), or local dev will show the old policy.

### Accounts required for every order, 24-hour inactivity sign-out, short order references — 2026-11-10

Owner decisions (2026-11-10): every order must be personalised and traceable, so **guest checkout is removed**: customers must sign in or create an account (email-verified) to check out. Visitors land on the shop. Customers are signed out after 24 hours of inactivity. Sign-up gains optional address, city and state fields that pre-fill checkout (editable, filled only from the customer's own sign-up data). Order references are short for easy reading out on WhatsApp/phone. Nothing price- or secret-related is trusted from the browser.

- **Homepage:** `/` redirects to `/shop` (previously `/account/register`).
- **Sign-in required:** `/checkout` redirects signed-out visitors to `/account/login?next=/checkout`; `/api/checkout` returns 401 `sign_in_required` before reading the request. The cart is kept in the browser, so it survives sign-in and email confirmation on the same device. Login and register carry a safe `next` destination (`/account*`, `/checkout`, `/order/<reference>` only).
- **Ownership:** the order's `customerId` is written in the same insert that creates it (replacing the separate follow-up `UPDATE`). Idempotent replays must come from the same account (`sameRequest` checks `customerId`). The order page shows an order only to the customer who placed it; anyone else gets 404, and signed-out visitors are sent to sign in. Staff still see all orders in the admin dashboard. **Existing guest orders** (no `customerId`) are no longer viewable from their order link by customers; admins still see them.
- **Short references:** `BW-` + 6 characters from a 31-character alphabet without 0/O/1/I/L (≈887 million combinations, e.g. `BW-F3AKBF`), generated with `crypto.randomInt`. The database unique index on `Order.reference` enforces uniqueness; checkout retries up to 5 times on a collision. Typed references are case- and space-insensitive. Older long references keep working.
- **24-hour inactivity:** `src/lib/customer-activity.ts`. The proxy now runs on every page and API (except static files, product images and the Paystack webhook) and refreshes an httpOnly `bworld-customer-active` cookie (Max-Age 24 h) for signed-in customers. A customer session without a valid, recent activity cookie is revoked with Supabase (`signOut` local scope), its cookies are cleared, and account/checkout pages redirect to `/account/login?expired=1`. Sign-in and email-link sessions start the clock. Guests skip the Supabase call entirely. Existing sessions from before this change are signed out once. Admin sessions are unchanged (7 days absolute).
- **Sign-up profile:** optional address (5–200 chars), city (≤80) and state (from the Nigerian states list) are validated server-side and stored in Supabase user metadata only when filled. `profileFromMetadata` re-validates everything it reads; checkout pre-fills editable fields and the server re-validates the submitted order as before.
- **Server-side authority (unchanged, now covered by tests):** the browser sends only slug/size/colour/quantity; unit prices come from the database catalogue, delivery from `src/lib/config.ts`, and totals are computed on the server. A tampered request claiming ₦1 items and ₦0 delivery was stored and charged at the real ₦58,000 + ₦3,000. A scan of the built browser assets found no secret keys, secret variable names or database URLs.

**Verification (2026-11-10):**
- `npx tsc --noEmit` passed.
- `npm test`: 58/58, including the new `tests/accounts-and-orders.test.ts`.
- `npm run test:payment`: 7/7.
- OpenNext build passed.
- Local `wrangler dev` Worker against disposable PostgreSQL and a stand-in Supabase Auth server (real Supabase is unreachable from the sandbox):
  - `/` → `/shop`.
  - Signed-out `/checkout` → login with `next`; signed-out `/api/checkout` → 401.
  - Session with no activity cookie, or one idle 25 h → revoked at Supabase, cookies cleared, redirect to `/account/login?expired=1&next=/checkout`.
  - Active session → 200, with the activity cookie refreshed (HttpOnly, Max-Age 86400).
  - Pre-fill carried the sign-up name, email, phone, address, city and state. A customer who skipped the address got blank address fields.
  - The order stored the owner and a short reference; another account got 404 on it and 409 when replaying its request key.
  - The account page lists only the customer's own orders.
  - Signed webhook on a short reference → PAID; admin orders page and fulfilment update work.
- Paystack is unreachable from the sandbox, so live payment needs the owner's test checkout on the deployed site.

### Pending order page updates itself — 2026-11-10

- **Owner requirement:** the "Awaiting payment confirmation" page must switch to "Payment received" without the customer reloading it.
- **Change:** `src/components/PaymentStatusRefresher.tsx` is rendered only while the order is PENDING. It re-runs the order page on the server with `router.refresh()`. That re-verifies the payment with Paystack and re-reads the order, without a full page reload.
- **Schedule** (`src/lib/payment-polling.ts`): every 10 s for the first minute, every 30 s until 5 minutes, then every 10 minutes (the owner's interval) for as long as the page is open. A hidden tab waits and checks as soon as it becomes visible again. When the status becomes PAID or FAILED, the server renders the page without the refresher, so checking stops. The pending copy now says the page checks automatically and shows the last check time.
- **Verification:**
  - `npx tsc --noEmit` passed; `npm test` 62/62 (new `tests/payment-polling.test.ts`); `npm run test:payment` 7/7; OpenNext build passed.
  - In real headless Chrome against the local Worker: a pending order showed "Awaiting payment confirmation" with the auto-check note. A signed Paystack webhook then marked it PAID with no customer action. At 12.3 s the open page showed "Payment received" with no reload (one page load in total), the auto-check note was gone, and the database status was PAID.

## 2026-11-11 — Town dropdown, tailored shop, button layout

- **State → town → area**: choosing a state fills a town (LGA) dropdown (`src/lib/nigeria-lgas.ts`, 774 LGAs incl. 6 FCT councils); customers then type their own area. Used at sign-up (optional) and checkout (required). The server re-checks that the town belongs to the state. The order's existing `city` column stores "area, town", so there is no database change.
- **Checkout sign-in screens** show a calming, personal message when the customer arrives from checkout.
- **Picked for you**: views, add-to-cart and purchases are remembered in the customer's own browser only (`src/lib/interests.ts`, localStorage, no personal data, nothing sent to the server) and used to show a "Picked for you" row on the unfiltered shop. Cross-device or admin-visible tracking would need new database tables (additive migration, owner approval) and a privacy notice; not built.
- **Buttons**: product page is now Add to cart (primary) → Continue to order → Get back to the shop; cart page is Keep shopping (primary) → Continue to order online → WhatsApp. Primary/secondary colours swapped as requested.
