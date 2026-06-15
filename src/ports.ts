// Ports isolate catalog-svc and user-svc calls for the reindex operation.
// Swap in server.ts — zero changes to service.ts.

export interface CatalogPort {
  listActiveProducts(): Promise<Array<{
    id: string; name: string; description: string; category: string; subCategory: string;
    sellerId: string; sellerName: string; location: string; pincode: string;
    lat: number; lng: number; shipsTo: string; price: number; originalPrice?: number;
    unit: string; isVerified: boolean; isHandmade: boolean; status: string;
    rating: number; images: string[];
  }>>;
}

export class FakeCatalogPort implements CatalogPort {
  async listActiveProducts() {
    console.log('[SEARCH] FakeCatalogPort: no products to reindex in dev mode');
    return [];
  }
}

export class HttpCatalogPort implements CatalogPort {
  constructor(private baseUrl: string) {}

  async listActiveProducts() {
    try {
      const res  = await fetch(`${this.baseUrl}/v1/products?status=active`);
      const body = await res.json() as { success: boolean; data: unknown[] };
      return body.success ? (body.data as ReturnType<CatalogPort['listActiveProducts']> extends Promise<infer T> ? T : never) : [];
    } catch {
      return [];
    }
  }
}

export interface UserSvcPort {
  listVerifiedSellers(): Promise<Array<{
    id: string; name: string; type: string; description?: string;
    location: string; pincode: string; lat: number; lng: number;
    deliveryZones: string[]; verified: boolean;
  }>>;
}

export class FakeUserSvcPort implements UserSvcPort {
  async listVerifiedSellers() {
    console.log('[SEARCH] FakeUserSvcPort: no sellers to reindex in dev mode');
    return [];
  }
}

export class HttpUserSvcPort implements UserSvcPort {
  constructor(private baseUrl: string) {}

  async listVerifiedSellers() {
    try {
      const res  = await fetch(`${this.baseUrl}/v1/sellers?verified=true`);
      const body = await res.json() as { success: boolean; data: unknown[] };
      return body.success ? (body.data as ReturnType<UserSvcPort['listVerifiedSellers']> extends Promise<infer T> ? T : never) : [];
    } catch {
      return [];
    }
  }
}
