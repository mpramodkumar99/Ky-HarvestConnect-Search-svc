# search-svc Implementation Guide

## Overview
Provides product and seller search with zone-aware delivery filtering, free-text matching, and faceted filters for HarvestConnect. Can crawl catalog-svc and user-svc to rebuild its index. Runs on **port 3008**.

---

## Stack
| Item | Version |
|------|---------|
| Fastify | ^5.8.5 |
| Zod | ^4.4.3 |
| TypeScript | ^6.0.3 |

---

## Architecture

```
routes.ts  →  service.ts  →  repository.ts (InMemorySearchRepository)
                          →  ports.ts (CatalogPort | UserSvcPort)
```

search-svc maintains its own index (denormalized from catalog-svc + user-svc). Events or a `/v1/search/reindex` call populate it.

---

## Key Design Decisions

### Zone Hierarchy
```
national (4) ⊃ state (3) ⊃ district (2) ⊃ mandal (1)
```

`ZONE_RANK` maps zone type to a numeric rank. `coversZone(productZone, requestedZone)` returns `true` when `productZone rank >= requestedZone rank`. A national product appears everywhere; a mandal product only appears in its own mandal search.

### Free-Text Matching
`matchesText(index, q)` does a case-insensitive substring check on `name` and `description`. No stemming or tokenization in the in-memory implementation — swap for Elasticsearch in production.

### Product Search Filters
- `q` — free text
- `category` — exact match
- `zone` — delivery coverage filter (coversZone)
- `minPrice` / `maxPrice` — price range in paise
- `verified` — only verified sellers' products
- `isHandmade` — handmade flag

Results sorted by `rating` descending.

### Seller Search Filters
- `q` — free text on name + description
- `zone` — seller's delivery zone covers requested zone
- `category` — seller type matches
- `verified` — only verified sellers

### Index Events
External services push index updates via:
- `POST /v1/search/index/product` (202)
- `POST /v1/search/index/seller` (202)
- `DELETE /v1/search/index/product/:id` (204)
- `POST /v1/search/reindex` (202) — full crawl of catalog-svc + user-svc

---

## API Routes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v1/search/products` | Search products |
| GET | `/v1/search/sellers` | Search sellers |
| POST | `/v1/search/index/product` | Upsert product in index |
| POST | `/v1/search/index/seller` | Upsert seller in index |
| DELETE | `/v1/search/index/product/:id` | Remove product from index |
| POST | `/v1/search/reindex` | Crawl all services and rebuild index |

---

## SearchResult Envelope
```json
{
  "success": true,
  "data": {
    "hits": [ ... ],
    "total": 3,
    "query": "organic",
    "took": 2
  }
}
```

---

## Environment Variables

| Var | Default | Effect |
|-----|---------|--------|
| `CATALOG_SVC_URL` | _(unset)_ | When set, `reindex()` crawls catalog-svc |
| `USER_SVC_URL` | _(unset)_ | When set, `reindex()` crawls user-svc |
| `PORT` | `3008` | Listening port |

---

## Files & Responsibilities

| File | Responsibility |
|------|----------------|
| `src/types.ts` | `ProductIndex`, `SellerIndex`, `SearchResult<T>`, filter types |
| `src/schemas.ts` | `indexProductSchema`, `indexSellerSchema` |
| `src/errors.ts` | `AppError` hierarchy |
| `src/ports.ts` | `CatalogPort`, `UserSvcPort` + Fake/Http impls |
| `src/repository.ts` | `InMemorySearchRepository` — ZONE_RANK, coversZone, matchesText, searchProducts, searchSellers |
| `src/service.ts` | `SearchService` — reindex, index/remove |
| `src/routes.ts` | Route registration + `handleError` |
| `src/server.ts` | Dependency wiring, port 3008 |

---

## Changes Required When Real Services Are Available

### Search Engine Available (Elasticsearch / OpenSearch)
| File | Change |
|------|--------|
| `src/repository.ts` | Replace `InMemorySearchRepository` with an ES client implementation |
| `src/server.ts` | Wire `ELASTICSEARCH_URL` env var → ES client |

The `searchProducts` / `searchSellers` method signatures stay the same — only the implementation changes.

### Catalog-svc / User-svc Available
| File | Change |
|------|--------|
| `src/server.ts` | Set `CATALOG_SVC_URL` and `USER_SVC_URL` env vars — `reindex()` will automatically crawl them |

### Event-Driven Index Updates (Kafka / SQS)
| File | Change |
|------|--------|
| `src/server.ts` | Add a consumer loop that listens for `product.updated` / `seller.updated` events and calls `service.indexProduct()` / `service.indexSeller()` |
| No changes to | `routes.ts`, `service.ts`, `repository.ts` |
