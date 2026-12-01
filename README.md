This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.

The app uses TypeScript with strict checking. Run `npm run typecheck` to generate Next.js route types and check types, `npm run lint` to lint the code, and `npm run format:check` to check formatting.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Testing ProductService

Tests use Vitest in Node.js with the `@/` alias pointing to `src/`. No UI components or route handlers are involved. Configuration follows the [Vitest configuration guide](https://vitest.dev/config/); coverage uses the [V8 provider](https://vitest.dev/guide/coverage.html).

Use Node.js 22.12+ (22.x), 24.x, or 26+ as required by the installed Vitest version. This suite was verified on Node.js 26.12.0.

| Command                    | Purpose                                                                      |
| -------------------------- | ---------------------------------------------------------------------------- |
| `npm test`                 | Run unit tests once, without credentials or network requests.                |
| `npm run test:watch`       | Watch unit tests during development.                                         |
| `npm run test:coverage`    | Run unit tests with terminal, HTML (`coverage/index.html`) and LCOV reports. |
| `npm run typecheck`        | Check application, test and test configuration types.                        |
| `npm run test:integration` | Explicitly run the live API lifecycle test, including writes.                |

### Unit tests

`tests/unit/ProductService.test.ts` mocks only the shared API client. It verifies request paths, query encoding, methods, bodies, response identity, ID protection, zero stock, inactive retrieval, soft deletion, reactivation, and propagation of authentication, authorization, server and network errors. Mocks reset before every test, and fixtures are created afresh. Coverage is scoped to ProductService because the API client is mocked; it does not measure HTTP or API correctness.

### Live integration test — explicit opt-in

**Run `npm run test:integration` only after explicit authorization to mutate the target API.** Prefer a dedicated test environment. The default, watch and coverage commands include only `tests/unit/`, even when credentials exist. The integration config enables the live test and loads `.env.local` before importing the real API client.

Provide `SURELOCK_API_BASE_URL` and `SURELOCK_API_KEY` in the git-ignored `.env.local`. Never commit or log their values. The loader uses Node's built-in `loadEnvFile`; existing process environment values take precedence, so ensure they point to the intended test environment.

The integration test preserves `ProductService → src/lib/api.ts → Surelock REST API`. Only Next.js's `server-only` build marker is replaced by an empty test module. HTTP calls remain real, with a 10-second per-request timeout to leave time for cleanup.

The lifecycle creates a UUID-named product, retrieves it, searches using lower/upper case, updates price and stock to zero, soft deletes it, checks active/inactive/both filters, reactivates it, and finally soft deletes it again. It checks for a name collision before creating anything and only mutates IDs obtained from exact matches to its unique name. It never intentionally modifies pre-existing products.

Cleanup runs in `finally`, including assertion failures. It attempts to recover the ID by exact name if the creation response was lost, and still attempts known-ID cleanup if that lookup fails. Lifecycle and cleanup errors are both reported. A process kill, unavailable API, or delayed visibility can prevent cleanup; failure messages identify the unique test name for manual follow-up. **Cleanup is a soft delete: test records remain in the database.**

### API assumptions and limitations

- The repository does not define a full product schema. Typed unit fixtures use `id`, `name`, `price`, `quantity` and `is_active`; they are examples, not an authoritative API contract.
- The live test assumes these creation fields are accepted, reads return product arrays with stable string/numeric IDs, prices/quantities are numbers, and `is_active` is boolean. It discovers the created ID through a read, without assuming a POST response shape.
- Search case-insensitivity is the API's responsibility. Unit tests verify unchanged delegation; only the live test can verify actual matching.
- The live test assumes reads reflect writes immediately and `is_active=true`, `false` and `both` have the expected semantics. It does not retry writes.
- The existing API client parses JSON for every successful response, including DELETE. An API that returns `204 No Content` would require a separately agreed client fix; this test suite does not change production behavior.
- Live mutations have not been executed as part of implementing this suite. Real schema, authentication, filtering and lifecycle behavior remain unverified until an authorized integration run.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
