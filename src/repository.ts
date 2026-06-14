import type { ProductIndex, SellerIndex, SearchResult, ProductSearchFilters, SellerSearchFilters } from './types.js';

// Zone coverage hierarchy: national ⊃ state ⊃ district ⊃ mandal
const ZONE_RANK: Record<string, number> = { mandal: 1, district: 2, state: 3, national: 4 };

function coversZone(productZone: string, requestedZone: string): boolean {
  return (ZONE_RANK[productZone] ?? 0) >= (ZONE_RANK[requestedZone] ?? 0);
}

function matchesText(doc: { name: string; description: string }, q: string): boolean {
  const lower = q.toLowerCase();
  return doc.name.toLowerCase().includes(lower) || doc.description.toLowerCase().includes(lower);
}

export interface SearchRepository {
  indexProduct(doc: ProductIndex): void;
  indexSeller(doc: SellerIndex): void;
  deleteProduct(id: string): void;
  deleteSeller(id: string): void;
  searchProducts(q: string, filters: ProductSearchFilters): SearchResult<ProductIndex>;
  searchSellers(q: string, filters: SellerSearchFilters): SearchResult<SellerIndex>;
  clearProducts(): void;
  clearSellers(): void;
}

export class InMemorySearchRepository implements SearchRepository {
  private products = new Map<string, ProductIndex>();
  private sellers  = new Map<string, SellerIndex>();

  indexProduct(doc: ProductIndex): void {
    this.products.set(doc.id, { ...doc, indexedAt: new Date().toISOString() });
  }

  indexSeller(doc: SellerIndex): void {
    this.sellers.set(doc.id, { ...doc, indexedAt: new Date().toISOString() });
  }

  deleteProduct(id: string): void { this.products.delete(id); }
  deleteSeller(id: string):  void { this.sellers.delete(id);  }
  clearProducts():           void { this.products.clear(); }
  clearSellers():            void { this.sellers.clear();  }

  searchProducts(q: string, filters: ProductSearchFilters): SearchResult<ProductIndex> {
    const start = Date.now();
    let results = [...this.products.values()].filter(p => p.status === 'active');

    if (q)                       results = results.filter(p => matchesText(p, q));
    if (filters.category)        results = results.filter(p => p.category === filters.category);
    if (filters.shipsTo)         results = results.filter(p => coversZone(p.shipsTo, filters.shipsTo!));
    if (filters.minPrice != null) results = results.filter(p => p.price >= filters.minPrice!);
    if (filters.maxPrice != null) results = results.filter(p => p.price <= filters.maxPrice!);
    if (filters.verified != null) results = results.filter(p => p.isVerified === filters.verified);
    if (filters.isHandmade != null) results = results.filter(p => p.isHandmade === filters.isHandmade);

    results.sort((a, b) => b.rating - a.rating);

    return { hits: results, total: results.length, query: q, took: Date.now() - start };
  }

  searchSellers(q: string, filters: SellerSearchFilters): SearchResult<SellerIndex> {
    const start = Date.now();
    let results = [...this.sellers.values()];

    if (q)                results = results.filter(s => matchesText({ name: s.name, description: s.description ?? '' }, q));
    if (filters.type)     results = results.filter(s => s.type === filters.type);
    if (filters.verified != null) results = results.filter(s => s.verified === filters.verified);
    if (filters.zone)     results = results.filter(s => s.deliveryZones.some(z => coversZone(z, filters.zone!)));

    return { hits: results, total: results.length, query: q, took: Date.now() - start };
  }
}
