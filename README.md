# Products App

A small REST API for a clothing catalog, built with [NestJS](https://nestjs.com) 12 and TypeScript (ESM). It exposes CRUD routes for products plus filtering by category, stock status and price range.

Products are stored in a PostgreSQL database through [Prisma](https://www.prisma.io) 7: the 10 demo products come from a seed script, and anything you create stays there across restarts.

## Requirements

- Node.js 20 or newer
- PostgreSQL (a Prisma Postgres database, or your own server)
- npm (a `package-lock.json` is committed; `bun` works too)

## Getting started

```bash
npm install            # install dependencies (postinstall also runs `prisma generate`)
cp .env.example .env   # then set DATABASE_URL (PowerShell: Copy-Item .env.example .env)

npm run db:deploy      # apply the migrations (first run only)
npm run db:seed        # insert the 10 demo products

npm run start:dev      # watch mode, restarts on file changes
npm run start          # compile and run once
npm run build          # compile to dist/
npm run start:prod     # run the compiled build
```

Other scripts: `npm run db:migrate` (`prisma migrate dev`), `npm run db:generate`, `npm run db:studio`, `npm run lint` (oxlint), `npm run format` (Prettier).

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

The server listens on `http://localhost:3000` by default. Values already set in the environment win over `.env`, so a one-off port change needs no edit:

```bash
$env:PORT=4000; bun run start        # PowerShell
PORT=4000 bun run start              # bash
```

## API reference

All routes are relative to the base URL. Request and response bodies are JSON.

| Method | Route | Success | Description |
| --- | --- | --- | --- |
| `GET` | `/products` | `200` | List products, optionally filtered by query params |
| `GET` | `/products/category/:category` | `200` | Products in a category (`[]` when the category is unknown) |
| `GET` | `/products/:id` | `200` | One product, `404` when the id does not exist |
| `POST` | `/products` | `201` | Create a product |
| `PATCH` | `/products/:id` | `200` | Partially update a product |
| `DELETE` | `/products/:id` | `204` | Delete a product (no response body) |

### `GET /products` filters

Every filter is optional and they combine with AND. Query values arrive as strings and are converted by pipes, so a malformed value answers `400`.

| Param | Type | Example | Notes |
| --- | --- | --- | --- |
| `category` | string | `?category=Hoodies` | Case-insensitive exact match; surrounding spaces ignored. One of the seeded categories is `T-Shirts`, `Hoodies`, `Bottoms`, `Outerwear`. |
| `inStock` | boolean | `?inStock=true` | `true`/`false` (also `1`/`0`). Any other value is a `400`. |
| `minPrice` | number | `?minPrice=20` | Inclusive lower bound. Non-numeric values are a `400`. |
| `maxPrice` | number | `?maxPrice=80` | Inclusive upper bound. `minPrice > maxPrice` is a `400`. |

```bash
curl "http://localhost:3000/products?category=bottoms&inStock=true&minPrice=50&maxPrice=60"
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

`POST /products` expects these fields:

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
curl -X POST http://localhost:3000/products \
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

`PATCH /products/:id` takes any subset of the create fields and returns the merged product. Omitted fields keep their current value.

```bash
curl -X PATCH http://localhost:3000/products/1 \
  -H "Content-Type: application/json" \
  -d '{ "price": 19.99, "inStock": false }'
```

### Delete a product

`DELETE /products/:id` removes the product and answers `204` with an empty body.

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
| `404` | No product matches the given id |

## Project structure

```
prisma/
  schema.prisma                 Product model, generator and datasource
  migrations/                   SQL migrations (applied with db:deploy)
  seed.ts                       the 10 demo products, upserted by id
prisma7.config.ts               Prisma CLI config: schema, migrations, seed, DATABASE_URL
src/
  main.ts                       bootstrap; listens on PORT (3000 by default)
  app.module.ts                 root module; loads .env, imports ProductsModule
  prisma/
    prisma.module.ts            exports PrismaService
    prisma.service.ts           PrismaClient + pg driver adapter, connect/disconnect hooks
  products/
    products.module.ts          wires the controller and service
    products.controller.ts      HTTP routes, query-param pipes, status codes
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

[docs/Products App.postman_collection.json](<docs/Products App.postman_collection.json>) contains every route, the full filter demo, and a `baseUrl` variable (default `http://localhost:3000`). Import it with *File → Import*.

## Known limitations

- **Input validation is not enforced** — the DTOs carry `class-validator` decorators, but no `ValidationPipe` is registered, so invalid bodies (`price: -5`, missing `sizes`, extra fields) reach the service.
- **No authentication, pagination or sorting**.
- **No automated tests** in this project; the Postman collection is the way to exercise the API.
