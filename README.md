# Stores Stock App

A stock management web application for the Stores department, built with Next.js, React and TypeScript and designed to integrate with the [Surelock REST API](https://surelock.vercel.app/wiki).

**Current status:** the typed API client, ProductService, Zod validation, App Router API handlers and existing unit tests are implemented. An opt-in live integration test is available. The home page is still the Next.js starter page; stock-management screens have not yet been implemented. Route-handler unit tests are the next step. This is not yet a completed end-user application.

## Project scope

The required application workflow and its current implementation status are:

| Requirement                                             | Current status                                                                              |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Create a product with required name and price           | Service and unit tests implemented; form pending.                                           |
| View active products and search by name                 | Service supports active-only, case-insensitive partial name search; list/search UI pending. |
| Inspect all product details and pictures or image links | Product type includes all documented fields; detail view and image presentation pending.    |
| Edit product details, including stock quantity          | Service and tests implemented, including quantity zero; edit UI pending.                    |
| Soft delete selected products                           | Service sends DELETE requests; selection and confirmation UI pending.                       |
| Provide a clean, responsive desktop/mobile experience   | Stock-management UI, accessibility and responsive workflows pending.                        |

Optional capabilities already supported at the service layer include reactivation, inactive-product retrieval and advanced filters. Runtime form validation, loading states and user-facing error handling remain part of the UI work.

## Technology and architecture

- Next.js App Router and React, with strict TypeScript checking.
- Tailwind CSS for styling.
- Vitest in the Node.js environment, with V8 coverage.
- ESLint and Prettier for code quality and formatting.

The architecture separates the browser from the server-only API integration. Dashed connections and nodes marked **planned** show work still to be implemented.

```mermaid
---
config:
  layout: dagre
---
flowchart TB
 subgraph Browser["Browser"]
        UI["Stock management UI — planned<br>List, search, details, create and edit"]
  end
 subgraph Server["Next.js server"]
        Boundary["App Router API handlers<br>/api/products and /api/products/[id]"]
        Service["ProductService<br>Product types, filters and operations"]
        Client["Shared API client<br>src/lib/api.ts — server-only"]
        Env["Server environment<br>API base URL and Login Key"]
  end
    UI -. User requests .-> Boundary
    Boundary -. "UI data / user-facing errors" .-> UI
    Boundary -- Validated service calls --> Service
    Service -- Typed requests --> Client
    Env -- Configuration --> Client
    Client -- "HTTPS · Bearer token · no-store" --> API["Surelock REST API<br>/api/products"]
    API -- JSON responses / HTTP errors --> Client
    Client -- Parsed data / errors --> Service
    Service -- Results --> Boundary
```

`src/lib/api.ts` is server-only. It constructs URLs, adds the configured Bearer token, defaults Content-Type to `application/json`, preserves custom headers and forces `cache: "no-store"`. Callers cannot override the configured Authorization header or cache policy. It throws for unsuccessful HTTP responses, propagates network failures, and wraps JSON parsing failures as `Invalid JSON response` with the original error as `cause`.

`src/services/ProductService.ts` owns product operations, query serialization and product types. Future client-side UI must access it through a server-side boundary; the API key must stay on the server.

## Setup and running locally

Use npm and a Node.js version supported by the installed Vitest release: Node 22.12+ within 22.x, 24.x, or 26+. Previous local validation used Node 26.12.0. Exact dependency versions are recorded in `package-lock.json`.

From the project directory:

```bash
npm ci
```

Create `.env.local` in the project root:

```dotenv
SURELOCK_API_BASE_URL=https://surelock.vercel.app/api
SURELOCK_API_KEY=replace_with_your_login_key
```

Use the Login Key supplied by Surelock. The client sends it as `Authorization: Bearer <login_key>`. The base URL includes `/api`; ProductService appends `/products`. Environment files are git-ignored. Do not commit credentials or prefix the key with `NEXT_PUBLIC_`.

```bash
npm run dev -- --hostname 127.0.0.1
```

Open [http://localhost:3000](http://localhost:3000). At the current development stage this displays the starter page. Restart the server after changing environment variables: the API client captures them when its module is loaded.

To build and run in production mode:

```bash
npm run build
npm start -- --hostname 127.0.0.1
```

Configure the same server-side environment variables in the deployment environment. The layout uses `next/font/google`, so a build may require network access to download fonts.

## API contract and service behavior

The contract below follows the supplied [Surelock API Wiki](https://surelock.vercel.app/wiki). All operations use `/api/products` and require Bearer authentication; missing or invalid authorization returns `401` according to the wiki.

### Product data

| Field        | Type       | Meaning                        |
| ------------ | ---------- | ------------------------------ |
| `id`         | `number`   | Integer product identifier.    |
| `name`       | `string`   | Product name.                  |
| `price`      | `number`   | Unit price.                    |
| `quantity`   | `number`   | Integer stock count.           |
| `image_urls` | `string[]` | Product image links.           |
| `is_active`  | `boolean`  | Whether the product is active. |
| `created_at` | `string`   | Creation timestamp.            |
| `updated_at` | `string`   | Last update timestamp.         |

`CreateProductData` requires `name` and `price`, as required by the project brief. `quantity` and `image_urls` are optional. `UpdateProductData` allows partial changes to these fields plus `is_active`; it does not expose `id`, which is supplied separately to the service. The outgoing PATCH body places the explicit ID last to protect against an accidental ID override at runtime.

### Operations

| Service method                 | API request and behavior                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `getAll(filters?)`             | GET; returns a product array. The API defaults to active products.                        |
| `search(name)`                 | GET with `name` and `is_active=true`; the API performs case-insensitive partial matching. |
| `getById(id)`                  | GET with numeric `id` and `is_active=both`; returns the first matching product or `null`. |
| `create(data)`                 | POST with a single creation object; returns a product array.                              |
| `update(id, data)`             | PATCH with the ID and supplied fields; returns a product array.                           |
| `updateQuantity(id, quantity)` | PATCH updating stock quantity, including zero.                                            |
| `softDelete(id)`               | DELETE with `[id]`; returns an array of soft-deleted products.                            |
| `reactivate(id)`               | PATCH setting `is_active=true`; returns a product array.                                  |

Soft deletion marks a product inactive rather than removing its database record. The API also accepts batch creation/updates and single-ID or array DELETE bodies; this service intentionally exposes single-product mutation methods.

### Supported filters

Filters can be combined for API-side AND matching. Undefined values are omitted and query values are URL-encoded. Numeric range tuples are serialized as comma-separated values: `getAll({ price: [5, 100] })` requests `/products?price=5%2C100`. Date ranges remain comma-separated strings.

| Filter                     | Service input                                     | API matching                                                                   |
| -------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------ |
| `id`                       | Number                                            | Exact integer ID.                                                              |
| `name`                     | String                                            | Case-insensitive partial name.                                                 |
| `price`                    | Number or two-number tuple, e.g. `[5, 100]`       | Inclusive lower bound or inclusive range.                                      |
| `quantity`                 | Number or two-number tuple, e.g. `[0, 12]`        | Inclusive lower bound or inclusive range; whole integers required.             |
| `created_at`, `updated_at` | Date/datetime string or two comma-separated dates | Inclusive lower bound or range; wiki formats are `YYYY-MM-DD` or ISO datetime. |
| `is_active`                | `"true"`, `"false"` or `"both"`                   | Active, inactive, or all products; API default is `"true"`.                    |

For example, `getAll({ name: "screw", quantity: 12 })` requests products whose names contain “screw” and whose quantity is **at least 12**, not exactly 12.

## Application API routes

These are the Next.js application's endpoints, backed by ProductService. Success responses contain a raw product array for collection GET and a single product object for all other endpoints. Every response uses JSON and `Cache-Control: no-store`.

| Endpoint                  | Request                                                           | Success                                                                          |
| ------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `GET /api/products`       | Optional documented query filters                                 | `200`, product array; omitted `is_active` preserves the upstream active default. |
| `POST /api/products`      | JSON `{ "name": "M6 Screw", "price": 3.95, "quantity": 10 }`      | `201`, created product.                                                          |
| `GET /api/products/42`    | Positive integer path ID                                          | `200`, product, including inactive products; `404` if absent.                    |
| `PATCH /api/products/42`  | Partial JSON, e.g. `{ "quantity": 0 }` or `{ "is_active": true }` | `200`, updated product. `id` in the body is rejected.                            |
| `DELETE /api/products/42` | Positive integer path ID; no body needed                          | `200`, soft-deleted product with `is_active=false`. No permanent deletion.       |

Numeric URL parameters use plain decimal syntax, not hexadecimal, exponent notation, whitespace or empty strings. For example, `?price=3,5&quantity=0,20` is parsed into numeric tuples before schema validation. Numeric strings in JSON bodies are not coerced. Duplicate and unsupported query parameters are rejected. Date/name/status parameters remain strings; percent-encode `+` in timezone offsets as `%2B`. Outgoing Surelock query serialization remains entirely in ProductService.

PATCH and DELETE check existence through `getById` before mutation, including inactive products. If a mutation returns an empty array, a follow-up read confirms absence before returning `404`; otherwise the empty result is an upstream shape failure. These checks are not atomic with the subsequent write. Mutations are never retried automatically.

Errors use a consistent envelope:

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Invalid product input.",
    "details": [
      { "path": ["price"], "code": "too_small", "message": "Invalid value." }
    ]
  }
}
```

Validation details are optional and do not include submitted values. Invalid input or malformed JSON returns `400`; confirmed missing products return `404`; identifiable malformed upstream response shapes return `502`. Unexpected errors return a generic `500`. Responses do not expose raw upstream error messages, credentials, configuration or stack traces. Documented response fields are validated and projected before returning them; extra upstream fields are discarded.

**Error-classification limitation:** the existing API client throws plain errors for upstream HTTP failures, network failures and invalid JSON. Handlers do not infer status codes by parsing those messages, so these failures currently return sanitized `500` responses. Proposed separate follow-up: introduce a typed `UpstreamApiError` carrying a failure kind and optional HTTP status in the shared client, wrap transport/HTTP/JSON failures there, and map that type to `502` in routes. Configuration/internal failures should remain `500`. That client change is not part of this implementation.

### Access control before deployment

These routes do **not** implement authentication or authorization. Keeping the Surelock key server-side does not prevent visitors from calling mutation endpoints. Keep the app bound to localhost, or behind a trusted authenticated access proxy/private network, until application access controls are implemented. Do not expose it publicly in its current form.

Before public deployment, add staff authentication, authorization for reads/writes, CSRF protection appropriate to the session mechanism, request-size limits and rate limiting. Client-supplied authorization headers are not forwarded upstream, query/body credentials are not accepted, and no endpoint supports arbitrary upstream URL forwarding. API destinations come only from server configuration.

## Project structure

```text
src/app/                         Next.js layout, starter page and global styles
src/app/api/products/            Collection and product-ID route handlers
src/lib/api.ts                   Shared server-only HTTP client
src/lib/product-query.ts         HTTP query parsing before schema validation
src/lib/product-route.ts         JSON/error responses and upstream shape checks
src/services/ProductService.ts   Product types, filters and operations
tests/unit/api.test.ts           API-client tests with mocked fetch
tests/unit/ProductService.test.ts Service tests with mocked API client
tests/integration/               Opt-in live product lifecycle test
tests/support/                   Integration setup and server-only marker stub
vitest.config.mts                Unit-test configuration
vitest.integration.config.mts    Separate live-test configuration
```

The `@/` import alias points to `src/` in both TypeScript and Vitest.

## Product input validation

`src/schemas/product.schema.ts` exports standalone Zod schemas. They import no server-only modules and can be used in future client forms or server boundaries. Use `.safeParse(input)` for structured errors or `.parse(input)` to throw a Zod error. Validation does not perform HTTP requests or automatically run inside ProductService. Route handlers explicitly parse HTTP query syntax and invoke the schemas before calling the service.

| Schema                 | Rules                                                                                                                                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `productIdSchema`      | Positive safe integer; no numeric-string coercion.                                                                                                                                                                                      |
| `createProductSchema`  | Required trimmed, non-empty name and finite non-negative price. Optional non-negative integer quantity and array of HTTP/HTTPS image URLs.                                                                                              |
| `updateProductSchema`  | Same editable fields, all optional, plus boolean `is_active`. At least one defined editable value is required; `0`, `false` and `[]` count. Unknown fields, including `id`, are rejected.                                               |
| `productFiltersSchema` | Optional ID/name; numeric lower bounds or exactly two numeric bounds for price/quantity; ordered inclusive ranges; integer quantity bounds; `true`, `false`, `both` strings for `is_active`; validated date/datetime bounds and ranges. |

Application-level assumptions beyond the wiki:

- All object schemas reject unknown fields. Names, including name filters, are trimmed and cannot be blank. Empty filters `{}` are valid; an empty search term should be omitted rather than sent as `name: ""`.
- Prices and quantities, including filter bounds, must be non-negative. Prices are not rounded or restricted to two decimal places. Integer validation uses JavaScript's safe integer range. No values are coerced and no optional-field defaults are added.
- Image arrays may be empty to clear images. Only HTTP/HTTPS URLs are accepted; validation checks syntax and protocol, not resource existence or image content.
- Date filters accept real calendar dates (`YYYY-MM-DD`) and timezone-qualified ISO datetimes (`Z` or an explicit offset), including fractional seconds. Ranges use two comma-separated values with no surrounding whitespace and may mix dates and datetimes. Date-only bounds mean UTC midnight for ordering; datetime ordering accounts for offsets and sub-millisecond precision. Inputs retain their original strings for API serialization.
- Equal range endpoints are valid. Reversed numeric/date ranges, malformed tuples, null values and updates containing only `undefined` are rejected. Strict creation also rejects `is_active`, which the wiki documents only for updates.
- Type-compatibility tests use `z.infer` and type-only service imports to check outputs against the existing service interfaces. Schemas validate inputs, not API response bodies. Query-string conversion remains a separate future concern.

## Tests and development commands

| Command                 | Purpose                                                                      |
| ----------------------- | ---------------------------------------------------------------------------- |
| `npm test`              | Run all unit tests once. No credentials or HTTP requests needed.             |
| `npm run test:watch`    | Watch unit tests.                                                            |
| `npm run test:coverage` | Run unit tests and report service/schema coverage.                           |
| `npm run typecheck`     | Generate Next.js types and check application, tests and configuration types. |
| `npm run lint`          | Run ESLint.                                                                  |
| `npm run format`        | Format project files with Prettier.                                          |
| `npm run format:check`  | Check formatting without changing files.                                     |

VS Code workspace settings enable Prettier on save. Install the recommended **Prettier – Code formatter** extension to use this integration.

### Unit-test scope

ProductService tests mock the shared API client and cover typed product fixtures, required-only creation, image URLs, filter serialization, encoding and immutability, inactive retrieval, missing products, PATCH ID protection, zero stock, soft deletion, reactivation and original-error propagation.

API-client tests mock global `fetch` and use real `Response` and `Headers` objects where appropriate. They cover URL normalization, missing configuration, headers, request options, cache protection, parsed JSON, unsuccessful HTTP responses, network-error identity and JSON-error causes. Tests reload the API module after changing environment variables and restore global/environment mocks between tests.

Default coverage includes ProductService and the product input schemas. Reports are written to `coverage/`, including `coverage/index.html` and LCOV output. To inspect API-client coverage separately:

```bash
npx vitest run tests/unit/api.test.ts --coverage --coverage.include=src/lib/api.ts
```

Unit coverage measures local behavior with mocks; it does not establish that the remote API matches the wiki. Run the commands above for current results rather than relying on a fixed test count in this README.

### Opt-in live integration test

**Only run this after explicit authorization to mutate the configured API:**

```bash
npm run test:integration
```

This command uses a separate configuration, loads credentials from `.env.local` before importing the API client, and performs real requests. Existing process environment values take precedence over `.env.local`; confirm the intended target environment. Default unit, watch and coverage commands do not include this test.

The lifecycle is:

```text
Create → Retrieve → Search → Update → Soft Delete → Verify Filters → Reactivate → Cleanup
```

It uses a UUID-named product, checks for an exact-name collision before creation, and only mutates IDs associated with that test product. It checks name matching in both cases, price changes, zero stock, active/inactive/both filters and reactivation. The real service and API client are retained; only Next.js's `server-only` marker is stubbed. Each real HTTP request has a 10-second timeout in the test setup.

Cleanup runs in `finally`, including after assertion failures. It tries to recover the created ID if a POST response is lost and reports both lifecycle and cleanup failures. API outages, delayed read visibility or process termination can prevent cleanup; failure messages include the unique name for manual follow-up. **Cleanup is a soft delete, so test records remain in the database.** The existing live integration test has passed successfully, as reported by the project owner. It was not rerun when adding input validation.

## Assumptions, trade-offs and remaining work

- The wiki examples show non-null fields. Nullability and defaults for omitted creation fields are not explicitly documented; types follow the illustrated shapes without inventing defaults.
- Input schemas provide runtime validation when explicitly called. ProductService itself does not automatically invoke them; route handlers invoke them, while client-side form integration is still pending.
- Dates remain API timestamp strings. Currency, price rounding and display timezone are not specified by the brief or supplied wiki and remain presentation decisions.
- Responses are typed as documented product arrays, but there is no runtime response-schema validation. Search and filter semantics are delegated to the API rather than emulated locally.
- The client expects JSON for successful responses, consistent with the wiki examples. An empty or malformed successful response raises `Invalid JSON response`. It has no production timeout or automatic retry; the integration timeout applies only to tests.
- The service supports single-product mutations. Batch operations, pagination and sorting are not implemented; pagination/sorting parameters are not described in the supplied wiki.
- The integration test assumes reads immediately reflect writes. Its prior successful run does not guarantee every invalid-input behavior; application validation choices are documented below.
- Complete the list/search, detail/image, create/edit, quantity and soft-delete workflows, then validate desktop/mobile usability, accessibility and user-facing failure states before submission.

## Submission

The brief requests a GitHub repository link, ideally public, or a ZIP containing the project and setup/run instructions. Submit the chosen artifact to `faisal.hoque@surelock.co.uk` or `fortune.udoh@staffordbridge.com`, with a short summary of assumptions, trade-offs and discovered edge cases.

Include source files, tests, `package.json` and `package-lock.json`. Exclude `.env.local`, Login Keys, `node_modules`, `.next` and generated coverage reports. Before presenting the app as complete, finish the pending workflows and record current validation results and any authorized live-test findings. No repository publication or email submission is performed by these instructions.
