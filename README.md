# Stores Stock App

A stock-management application for the Stores department, using Next.js, React, TypeScript and the [Surelock REST API](https://surelock.vercel.app/wiki).

## Features

- Browse active stock and search by product name.
- Filter active, inactive or all products.
- Create products with a required name and price, optional quantity and image links.
- View all product details, timestamps and links to product images.
- Edit details and quantities, including zero stock.
- Confirm soft deletion, keeping the record available for reactivation.
- Receive field validation, pending states and sanitized failure messages.

The interface uses responsive layouts; stock tables scroll horizontally on narrow screens. The stock list displays lazy-loaded thumbnails from product image URLs, trying the next image if one fails and hiding the preview if none load. Product details also provide links that open the original images separately. External image requests are made by the browser without the Surelock API key.

## Simple architecture

Server Components read directly from ProductService. Forms use Server Actions, which validate inputs with the existing Zod schemas before calling the same service. There is no application REST API layer or browser-side API client.

```mermaid
flowchart TD
    Pages["Server Components: stock list and product details"] --> Service["ProductService"]
    Forms["Client forms and confirmation controls"] --> Actions["Server Actions: validate with Zod"]
    Actions --> Service
    Actions --> Refresh["Revalidate pages and redirect"]
    Service --> Client["Shared API client: server-only"]
    Config["Server environment: Login Key and API URL"] --> Client
    Client -->|"HTTPS + Bearer token"| API["Surelock REST API"]
```

The API key never enters browser code. Client components import Server Action references and product types only. The previous `/api/products` route handlers, HTTP parsing/response helpers and their tests have been removed.

## Run locally

Use npm with Node.js 22.12+ within 22.x, 24.x, or 26+. Exact dependency versions are in `package-lock.json`.

```bash
npm ci
cp .env.example .env.local
```

Set these values in `.env.local`:

```dotenv
SURELOCK_API_BASE_URL=https://surelock.vercel.app/api
SURELOCK_API_KEY=your_login_key_here
```

Use your Surelock Login Key. Never commit real credentials, and never prefix the key with `NEXT_PUBLIC_`. The shared client adds `/products` to the base URL and captures configuration at module initialization, so restart after changing environment values.

```bash
npm run dev -- --hostname 127.0.0.1
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build
npm start -- --hostname 127.0.0.1
```

The current layout uses Google Geist fonts through `next/font/google`; builds may need network access to download fonts. Keep the app local or behind authenticated access restrictions until access controls are implemented.

## Pages and workflows

| Page             | Purpose                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| `/`              | List/search stock; active by default. Name and status filters are reflected in the URL.                  |
| `/products/new`  | Create a product.                                                                                        |
| `/products/[id]` | View/edit a product, open image links, deactivate or reactivate it. Inactive products remain accessible. |

Price is displayed without a currency symbol because the brief and wiki do not define a currency. Image URLs use individual fields with Add/Remove controls; removing all links clears the images. Blank quantity is omitted, allowing the API's creation default or preserving the existing quantity during an update.

Successful actions refresh the affected pages and navigate to the saved product or inactive stock list. Unconfirmed writes show a message asking the user to check the current record before retrying, because a request may have committed even if its response was lost. Actions never retry mutations automatically.

## API contract

`Product` includes numeric `id`, `name`, numeric `price` and `quantity`, `image_urls`, boolean `is_active`, and `created_at`/`updated_at` timestamp strings.

| Method                         | Behavior                                                                 |
| ------------------------------ | ------------------------------------------------------------------------ |
| `getAll(filters?)`             | GET product array; API defaults to active products.                      |
| `search(name)`                 | Case-insensitive partial name matching among active products.            |
| `getById(id)`                  | GET with `is_active=both`; returns the product or `null`.                |
| `create(data)`                 | POST a product; name and price required.                                 |
| `update(id, data)`             | PATCH supplied fields; explicit ID cannot be overridden by payload data. |
| `updateQuantity(id, quantity)` | PATCH quantity, including zero.                                          |
| `softDelete(id)`               | DELETE `[id]`, marking the product inactive.                             |
| `reactivate(id)`               | PATCH `is_active=true`.                                                  |

Mutation responses are product arrays. The service intentionally handles one product at a time, though the API supports batch operations.

The service also supports advanced filters: numeric IDs; partial names; price/quantity lower bounds or `[minimum, maximum]` tuples; date lower bounds or comma-separated date ranges; and `is_active` strings `true`, `false` or `both`. Filters combine with AND matching. Undefined values are omitted, zero is retained and tuple bounds serialize to comma-separated query strings. The UI exposes name, status, price, quantity, created-at and updated-at filters. Numeric fields accept a lower bound or comma-separated inclusive range; date filters use native date pickers for From and optional To bounds. A From date is required when To is set. Date-only bounds use midnight UTC, so To does not include the rest of that day. Existing date/ISO datetime URL filters remain supported. Blank fields are omitted.

## Validation and errors

`src/schemas/product.schema.ts` contains shared Zod schemas with no server-only imports. Server Actions explicitly invoke them; ProductService remains responsible for API operations.

- IDs are positive safe integers.
- Names are trimmed and non-empty; prices are finite and non-negative.
- Quantities are non-negative integers. Images are optional arrays of HTTP/HTTPS URLs.
- Updates allow editable fields and `is_active`, reject unknown fields including `id`, and require at least one defined value.
- Numeric ranges contain exactly two ordered values; quantity bounds must be integers. Equal endpoints are valid.
- Date filters accept real calendar dates and timezone-qualified ISO datetimes, including ordered two-value ranges. Date-only bounds use UTC midnight when comparing; timestamps retain their original strings and sub-millisecond precision is considered.

Non-negative bounds, strict unknown-field rejection, name trimming, safe integer limits and HTTP/HTTPS-only image links are application policies beyond the wiki examples. Prices are not rounded on submission. URL validation does not check image existence. Nullability and defaults for omitted creation fields are not fully specified in the wiki; types follow its examples.

The shared client preserves custom headers, forces configured Bearer authentication and `cache: "no-store"`, and wraps invalid JSON with its original cause. Errors shown in the UI are generic and do not include credentials, stack traces or upstream messages. The client still has no typed upstream error classification or production request timeout. There is no runtime validation of full API response shapes; actions check the mutation ID/status before claiming success.

## Tests and development

| Command                 | Purpose                                                              |
| ----------------------- | -------------------------------------------------------------------- |
| `npm test`              | Run unit tests with mocked service/API calls. No real HTTP requests. |
| `npm run test:watch`    | Watch unit tests.                                                    |
| `npm run test:coverage` | Report ProductService and schema coverage.                           |
| `npm run typecheck`     | Generate Next.js types and check TypeScript.                         |
| `npm run lint`          | Run ESLint.                                                          |
| `npm run format`        | Format with Prettier.                                                |
| `npm run format:check`  | Check formatting.                                                    |

Tests cover the shared client, ProductService, validation schemas and Server Actions. Action tests exercise form conversion, errors, ID protection, confirmations and revalidation/redirects without making real requests. VS Code formats on save when the recommended Prettier extension is installed.

### Live integration test

The existing live ProductService lifecycle test previously passed, as reported by the project owner. It was not rerun for this architecture change. After explicit authorization to mutate the configured API, run:

```bash
npm run test:integration
```

This separate opt-in suite loads `.env.local` and checks creation, retrieval, partial/case-insensitive search, numeric filters, image updates, stock updates, soft deletion and reactivation. It creates a UUID-named product, tracks exact-name ownership and attempts cleanup in `finally`. It preserves lifecycle and cleanup failures through AggregateError. It does not intentionally modify pre-existing products.

**Cleanup is a soft delete: test records remain in the database.** Outages, process termination or delayed read visibility can prevent cleanup. Default unit-test commands do not run the integration suite. Existing process environment values override `.env.local`.

## Access control and remaining limitations

**Assessment use only: run locally or behind authenticated access restrictions. Do not deploy this application as a publicly accessible stock-management service without adding access control.**

Server Actions are network-accessible mutations even though there are no custom REST endpoints. The application currently has no staff authentication or authorization. Keep it on localhost or behind a trusted authenticated proxy/private network. Add authorization checks inside actions and protect reads before any public deployment; hiding the Login Key is not access control.

Next.js provides Server Action origin checks and request-size limits, but these do not replace authentication. The deactivation confirmation is a UX safeguard, not authorization.

Other limitations: no pagination or bulk operations, no concurrency/version conflict handling, and no end-to-end browser tests. Service tests and action tests do not verify real browser behavior. Dates are shown as recorded by the API; currency and display timezone remain unspecified.

## Submission

Submit a GitHub repository link (ideally public), or a ZIP with source files and this README, to `faisal.hoque@surelock.co.uk` or `fortune.udoh@staffordbridge.com`. Include a short summary of assumptions, trade-offs, edge cases and validation results.

Include `package.json` and `package-lock.json`; exclude `.env.local`, actual Login Keys, `node_modules`, `.next` and generated coverage reports. No publication or email submission is performed automatically.
