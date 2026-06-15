export interface ProductIndex {
  id:           string;
  name:         string;
  description:  string;
  category:     string;
  subCategory:  string;
  sellerId:     string;
  sellerName:   string;
  location:     string;
  pincode:      string;
  lat:          number;
  lng:          number;
  shipsTo:      string;   // 'mandal' | 'district' | 'state' | 'national'
  price:        number;   // paise
  originalPrice?: number;
  unit:         string;
  isVerified:   boolean;
  isHandmade:   boolean;
  status:       string;   // only 'active' products appear in search results
  rating:       number;
  images:       string[];
  indexedAt:    string;
}

export interface SellerIndex {
  id:            string;
  name:          string;
  type:          string;
  description?:  string;
  location:      string;
  pincode:       string;
  lat:           number;
  lng:           number;
  deliveryZones: string[];  // ['mandal','district'] etc.
  verified:      boolean;
  indexedAt:     string;
}

export interface SearchResult<T> {
  hits:  T[];
  total: number;
  query: string;
  took:  number;  // milliseconds
}

export interface ProductSearchFilters {
  category?:   string;
  shipsTo?:    string;
  minPrice?:   number;  // paise
  maxPrice?:   number;  // paise
  verified?:   boolean;
  isHandmade?: boolean;
}

export interface SellerSearchFilters {
  type?:     string;
  verified?: boolean;
  zone?:     string;  // delivery zone filter
}
