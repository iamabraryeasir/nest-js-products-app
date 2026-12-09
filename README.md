# Products App

A small REST API for a clothing catalog, built with [NestJS](https://nestjs.com) 12 and TypeScript (ESM). It exposes CRUD routes for products plus filtering by category, stock status and price range, with email-and-password authentication and role-based access control.

Products are stored in a PostgreSQL database through [Prisma](https://www.prisma.io) 7: the 10 demo products come from a seed script, and anything you create stays there across restarts. Authentication data (users, sessions, accounts) lives in the same database, managed by [Better Auth](https://www.better-auth.com).

## Requirements

- Node.js 22.22 or newer (the Better Auth NestJS integration requires it)
- PostgreSQL (a Prisma Postgres database, or your own server)
- npm (a `package-lock.json` is committed; the scripts and the Prisma CLI are exercised with npm)

## Getting started

```bash
npm install            # install dependencies (postinstall also runs `prisma generate`)
cp .env.example .env   # then set DATABASE_URL (PowerShell: Copy-Item .env.example .env)

npx auth@latest secret # generate BETTER_AUTH_SECRET and add it to .env

npm run db:deploy      # apply the migrations (first run only)
npm run db:seed        # insert the 10 demo products

npm run start:dev      # watch mode, restarts on file changes
npm run start          # compile and run once
npm run build          # compile to dist/
npm run start:prod     # run the compiled build
```

Other scripts: `npm run db:migrate` (`prisma migrate dev`), `npm run db:generate`, `npm run db:studio`, `npm run auth:create-admin` (first admin), `npm run auth:generate` (regenerate the auth tables after changing plugins), `npm run lint` (oxlint), `npm run format` (Prettier).

## Environment variables

Configuration is read from `.env` at startup, loaded by [`@nestjs/config`](https://docs.nestjs.com/application/configuration.md). The file is gitignored, so each checkout creates its own from the committed template:

```bash
cp .env.example .env              # bash
Copy-Item .env.example .env       # PowerShell
```

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Port the HTTP server listens on |
| `DATABASE_URL` | — (required) | PostgreSQL connection Prisma uses (`postgres://…`, `sslmode=require` for Prisma Postgres) |
| `BETTER_AUTH_SECRET` | — (required) | Signs session cookies; 32+ random bytes from `npx auth@latest secret` |
| `BETTER_AUTH_URL` | `http://localhost:$PORT` | Public URL of the API; must match where the browser reaches it |
| `BETTER_AUTH_TRUSTED_ORIGINS` | `BETTER_AUTH_URL` | Comma-separated browser origins allowed to send session cookies |

The server listens on `http://localhost:3000` by default. Values already set in the environment win over `.env`, so a one-off port change needs no edit:

```bash
$env:PORT=4000; npm run start        # PowerShell
PORT=4000 npm run start              # bash
```

## Authentication

Auth is [Better Auth](https://www.better-auth.com) 1.7 behind the community NestJS integration [`@thallesp/nestjs-better-auth`](https://github.com/ThallesP/nestjs-better-auth) 2. Better Auth owns the `user`, `session`, `account` and `verification` tables (migration `add_better_auth`) and serves every endpoint under `/api/v1/auth`:

| Endpoint | What it does |
| --- | --- |
| `POST /api/v1/auth/sign-up/email` | Create an account (`name`, `email`, `password`) and sign in |
| `POST /api/v1/auth/sign-in/email` | Start a session |
| `GET /api/v1/auth/get-session` | Current session and user (`null` when signed out) |
| `POST /api/v1/auth/sign-out` | Revoke the current session |

Sessions are HTTP-only cookies, valid for 7 days and refreshed at most once a day, so there is no token to manage: send the cookie back on each request. Email verification, social providers and magic links are supported by Better Auth but not enabled here.

### Roles and the first admin

The [Admin plugin](https://www.better-auth.com/docs/plugins/admin) owns `user.role`. Every sign-up gets `customer`; `admin` unlocks the product write routes. Create the first admin with the Better Auth CLI (it hashes the password through the same path as the plugin):

```bash
npx auth@latest create-admin --config src/auth/auth.config.ts --email you@example.com --name "You"
```

It prompts for a password; pass `--password '…'` in scripts. `npm run auth:create-admin` is the same command. Admins can later manage users through the plugin's own `/api/v1/auth/admin/*` endpoints.

### Route protection

`AuthModule` registers a **global** `AuthGuard`: every route requires a session unless it is marked public. Per-route decorators opt out or narrow access:

```ts
import { AllowAnonymous, OptionalAuth, Roles, Session } from '@thallesp/nestjs-better-auth';
import { CurrentUser } from './current-user.decorator.js';

@AllowAnonymous()            // no session needed
@OptionalAuth()              // session when present, anonymous otherwise
@Roles(['admin'])            // user.role must include "admin"
getMe(@CurrentUser() user)   // the session user, no extra query
getSession(@Session() session)
```

So a new controller is private by default, and the catalogue is explicitly public:

| Route | Anonymous | `customer` | `admin` |
| --- | --- | --- | --- |
| `GET /api/v1/products`, `GET /api/v1/products/:id`, `GET /api/v1/products/category/:category` | `200` | `200` | `200` |
| `POST /api/v1/products`, `PATCH /api/v1/products/:id`, `DELETE /api/v1/products/:id` | `401` | `403` | `200`/`201`/`204` |
| `GET /api/v1/me`, `GET /api/v1/session` | `401` | `200` | `200` |

Better Auth rejects state-changing requests that carry no `Origin` header (CSRF protection), so test with curl like this:

```bash
BASE=http://localhost:3000

# sign up; -c stores the session cookie in cookies.txt
curl -c cookies.txt -X POST $BASE/api/v1/auth/sign-up/email \
  -H "Content-Type: application/json" -H "Origin: $BASE" \
  -d '{"name":"Ada","email":"ada@example.com","password":"Password123!"}'

curl -b cookies.txt $BASE/api/v1/me          # the user via @CurrentUser()
curl -b cookies.txt $BASE/api/v1/session     # the full session via @Session()

curl -b cookies.txt -X POST $BASE/api/v1/auth/sign-out -H "Origin: $BASE"
```

`/api/v1/me` and `/api/v1/session` are small Nest wrappers that demonstrate the decorators; Better Auth's own `GET /api/v1/auth/get-session` returns the same data.

## API reference

All routes live under `/api/v1` (global prefix `api`, URI version `1`), including Better Auth's endpoints under `/api/v1/auth`. Request and response bodies are JSON.

| Method | Route | Access | Success | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/products` | public | `200` | List products, optionally filtered by query params |
| `GET` | `/api/v1/products/category/:category` | public | `200` | Products in a category (`[]` when the category is unknown) |
| `GET` | `/api/v1/products/:id` | public | `200` | One product, `404` when the id does not exist |
| `POST` | `/api/v1/products` | admin | `201` | Create a product |
| `PATCH` | `/api/v1/products/:id` | admin | `200` | Partially update a product |
| `DELETE` | `/api/v1/products/:id` | admin | `204` | Delete a product (no response body) |

### `GET /api/v1/products` filters

Every filter is optional and they combine with AND. Query values arrive as strings and are converted by pipes, so a malformed value answers `400`.

| Param | Type | Example | Notes |
| --- | --- | --- | --- |
| `category` | string | `?category=Hoodies` | Case-insensitive exact match; surrounding spaces ignored. One of the seeded categories is `T-Shirts`, `Hoodies`, `Bottoms`, `Outerwear`. |
| `inStock` | boolean | `?inStock=true` | `true`/`false` (also `1`/`0`). Any other value is a `400`. |
| `minPrice` | number | `?minPrice=20` | Inclusive lower bound. Non-numeric values are a `400`. |
| `maxPrice` | number | `?maxPrice=80` | Inclusive upper bound. `minPrice > maxPrice` is a `400`. |

```bash
curl "http://localhost:3000/api/v1/products?category=bottoms&inStock=true&minPrice=50&maxPrice=60"
```

```json
[
  {
    "id": "6",
    "name": "Slim Fit Chino Pants",
    "description": "Stretch cotton twill chinos tailored for a clean modern fit.",
    "price": 59,
    "category": "Bottoms",
    "sizes": ["30", "32", "34", "36"],
    "colors": ["Khaki", "Navy", "Olive"],
    "inStock": true
  }
]
```

### Create a product

Requires an `admin` session; sign in first and reuse the cookie jar (`-b cookies.txt`).

`POST /api/v1/products` expects these fields:

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | yes | |
| `description` | string | yes | |
| `price` | number | yes | |
| `category` | string | yes | Free text, not restricted to the seeded categories |
| `sizes` | string[] | yes | |
| `colors` | string[] | yes | |
| `inStock` | boolean | no | Defaults to `true` |

```bash
curl -b cookies.txt -X POST http://localhost:3000/api/v1/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Merino Crew Neck Sweater",
    "description": "Lightweight merino wool sweater for cooler days.",
    "price": 89.5,
    "category": "Knitwear",
    "sizes": ["S", "M", "L"],
    "colors": ["Oatmeal", "Charcoal"],
    "inStock": true
  }'
```

The response is the stored product, with a generated UUID as `id`.

### Update a product

`PATCH /api/v1/products/:id` takes any subset of the create fields and returns the merged product. Omitted fields keep their current value. Admin only.

```bash
curl -b cookies.txt -X PATCH http://localhost:3000/api/v1/products/1 \
  -H "Content-Type: application/json" \
  -d '{ "price": 19.99, "inStock": false }'
```

### Delete a product

`DELETE /api/v1/products/:id` removes the product and answers `204` with an empty body. Admin only.

## Data model

```ts
interface Product {
  id: string;          // seeded ids are "1"-"10", created ones are UUIDs
  name: string;
  description: string;
  price: number;
  category: string;
  sizes: string[];
  colors: string[];
  inStock: boolean;
}
```

## Errors

Errors use Nest's default body shape:

```json
{ "statusCode": 404, "message": "Product with ID \"999\" not found", "error": "Not Found" }
```

| Status | When |
| --- | --- |
| `400` | A query or path value could not be parsed (`inStock=yes`, `minPrice=cheap`), or `minPrice > maxPrice` |
| `401` | No valid session (protected route, expired or revoked cookie) |
| `403` | Signed in but the role is not allowed (`customer` writing products), or Better Auth's CSRF `Origin` check failed |
| `404` | No product matches the given id |

## Project structure

```
prisma/
  schema.prisma                 Product, User, Session, Account, Verification models
  migrations/                   SQL migrations (applied with db:deploy)
  seed.ts                       the 10 demo products, upserted by id
prisma7.config.ts               Prisma CLI config: schema, migrations, seed, DATABASE_URL
src/
  main.ts                       bootstrap; raw body for Better Auth, CORS, shutdown hooks
  app.module.ts                 root module; loads .env, builds the auth instance, imports ProductsModule
  auth/
    auth-options.ts             shared Better Auth options (email+password, sessions, admin plugin)
    auth.ts                     createAuth(prisma, config): the instance used by Nest
    auth.config.ts              entry point for the Better Auth CLI (schema, create-admin)
    auth.controller.ts          GET /api/v1/me and /api/v1/session wrappers
    current-user.decorator.ts   @CurrentUser() param decorator
  prisma/
    prisma.module.ts            exports PrismaService
    prisma.service.ts           PrismaClient + pg driver adapter, connect/disconnect hooks
  products/
    products.module.ts          wires the controller and service
    products.controller.ts      HTTP routes, query-param pipes, status codes, auth decorators
    products.service.ts         Prisma queries, filtering, 404 mapping
    dto/create-product.dto.ts   product input shape
    dto/update-product.dto.ts   create shape with every field optional
    entities/product.entity.ts  Product interface
  generated/prisma/             generated Prisma client (gitignored)
docs/
  Products App.postman_collection.json
.env.example                    committed template for .env (gitignored)
```

## Postman collection

[docs/Products App.postman_collection.json](<docs/Products App.postman_collection.json>) contains every route, the full filter demo, an **Auth** folder, and a `baseUrl` variable (`http://localhost:5000`, matching `PORT` in `.env`; change it if you use another port). Import it with *File → Import*. Run **Auth → Sign in (admin)** (or *Sign up*), then the Products requests: Postman reuses the session cookie. The sign-in requests carry example accounts; edit them to match the account created with `npm run auth:create-admin`, or move the credentials to a Postman environment so they are not committed.

## Known limitations

- **Input validation is not enforced** — the DTOs carry `class-validator` decorators, but no `ValidationPipe` is registered, so invalid bodies (`price: -5`, missing `sizes`, extra fields) reach the service.
- **No email flows** — email verification and password reset are supported by Better Auth but no mail sender is configured, so accounts are usable immediately.
- **No pagination, sorting or refresh tokens**.
- **No automated tests** in this project; the Postman collection is the way to exercise the API.
