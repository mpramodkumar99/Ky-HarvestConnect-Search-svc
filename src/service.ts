import type { SearchRepository } from './repository.js';
import type { CatalogPort, UserSvcPort } from './ports.js';
import type { ProductIndex, SellerIndex, SearchResult, ProductSearchFilters, SellerSearchFilters } from './types.js';

export class SearchService {
  constructor(
    private repo:        SearchRepository,
    private catalogPort: CatalogPort,
    private userPort:    UserSvcPort,
  ) {}

  indexProduct(doc: ProductIndex): void {
    this.repo.indexProduct(doc);
  }

  indexSeller(doc: SellerIndex): void {
    this.repo.indexSeller(doc);
  }

  deleteProduct(id: string): void {
    this.repo.deleteProduct(id);
  }

  searchProducts(q: string, filters: ProductSearchFilters): SearchResult<ProductIndex> {
    return this.repo.searchProducts(q, filters);
  }

  searchSellers(q: string, filters: SellerSearchFilters): SearchResult<SellerIndex> {
    return this.repo.searchSellers(q, filters);
  }

  async reindex(): Promise<{ products: number; sellers: number }> {
    // Pull fresh data from upstream services and rebuild the entire index
    const [products, sellers] = await Promise.all([
      this.catalogPort.listActiveProducts(),
      this.userPort.listVerifiedSellers(),
    ]);

    this.repo.clearProducts();
    for (const p of products) {
      this.repo.indexProduct({ ...p, indexedAt: new Date().toISOString() });
    }

    this.repo.clearSellers();
    for (const s of sellers) {
      this.repo.indexSeller({ ...s, indexedAt: new Date().toISOString() });
    }

    return { products: products.length, sellers: sellers.length };
  }
}
