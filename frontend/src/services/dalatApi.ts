import { apiRequest } from './apiClient';
import type {
  AccountProfile,
  AdminOverview,
  AdminStats,
  AuditLogItem,
  BookmarkItem,
  Category,
  ConsultationHistoryItem,
  ConsultationRequestPayload,
  Location,
  LocationDetail,
  LocationImage,
  Plan,
  PreferenceData,
  ProviderServiceItem,
  RecommendationOutput,
  ReviewItem,
  SupplierOverview,
  SupplierProfile,
} from '../types/api';

export interface LocationFilterParams {
  search?: string;
  type_id?: string;
  district?: string;
  supplier_id?: string;
  min_price?: number;
  max_price?: number;
  featured_only?: boolean;
  sort?: string;
  limit?: number;
  offset?: number;
}

export interface LocationWritePayload {
  name: string;
  short_description?: string | null;
  address: string;
  district?: string | null;
  description?: string | null;
  price_min?: number | null;
  price_max?: number | null;
  opening_time?: string | null;
  closing_time?: string | null;
  phone?: string | null;
  website_url?: string | null;
  category_ids: string[];
}

export const locationsApi = {
  categories: () => apiRequest<Category[]>('/api/v1/location/categories'),
  districts: () => apiRequest<string[]>('/api/v1/location/districts'),
  list: (params: LocationFilterParams = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return apiRequest<Location[]>(`/api/v1/location${qs ? `?${qs}` : ''}`);
  },
  detail: (locationId: string) => apiRequest<LocationDetail>(`/api/v1/location/${locationId}`),
  create: (payload: LocationWritePayload) =>
    apiRequest<Location>('/api/v1/location', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (locationId: string, payload: Partial<LocationWritePayload>) =>
    apiRequest<Location>(`/api/v1/location/${locationId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  hide: (locationId: string) =>
    apiRequest<void>(`/api/v1/location/${locationId}`, { method: 'DELETE' }),
  removePermanently: (locationId: string) =>
    apiRequest<void>(`/api/v1/location/${locationId}?permanent=true`, { method: 'DELETE' }),
  restore: (locationId: string) =>
    apiRequest<Location>(`/api/v1/location/${locationId}/restore`, { method: 'POST' }),
  uploadImage: (locationId: string, file: File, altText?: string, isPrimary = true) => {
    const formData = new FormData();
    formData.append('file', file);
    if (altText) formData.append('alt_text', altText);
    formData.append('is_primary', String(isPrimary));
    return apiRequest<LocationImage>(`/api/v1/location/${locationId}/images`, {
      method: 'POST',
      body: formData,
    });
  },
};

export const bookmarksApi = {
  list: () => apiRequest<BookmarkItem[]>('/api/v1/bookmarks'),
  add: (locationId: string) =>
    apiRequest<BookmarkItem>(`/api/v1/bookmarks/${locationId}`, { method: 'POST' }),
  remove: (locationId: string) =>
    apiRequest<void>(`/api/v1/bookmarks/${locationId}`, { method: 'DELETE' }),
};

export const reviewsApi = {
  recent: (limit = 6) => apiRequest<ReviewItem[]>(`/api/v1/reviews/recent?limit=${limit}`),
  byLocation: (locationId: string) =>
    apiRequest<ReviewItem[]>(`/api/v1/reviews/location/${locationId}`),
  create: (payload: { location_id: string; rating: number; comment?: string }) =>
    apiRequest<ReviewItem>('/api/v1/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  remove: (reviewId: string) =>
    apiRequest<void>(`/api/v1/reviews/${reviewId}`, { method: 'DELETE' }),
};

export const plansApi = {
  list: () => apiRequest<Plan[]>('/api/v1/plans'),
  get: (planId: string) => apiRequest<Plan>(`/api/v1/plans/${planId}`),
  create: (payload: { name: string; start_date: string; end_date: string; status?: string }) =>
    apiRequest<Plan>('/api/v1/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (
    planId: string,
    payload: { name?: string; start_date?: string; end_date?: string; status?: string },
  ) =>
    apiRequest<Plan>(`/api/v1/plans/${planId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (planId: string) =>
    apiRequest<void>(`/api/v1/plans/${planId}`, { method: 'DELETE' }),
  addItem: (
    planId: string,
    payload: {
      location_id: string;
      visit_date: string;
      start_time?: string | null;
      end_time?: string | null;
      note?: string | null;
      cost: number;
      description?: string | null;
      order_index?: number;
    },
  ) =>
    apiRequest<Plan>(`/api/v1/plans/${planId}/items`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  removeItem: (planId: string, itemId: string) =>
    apiRequest<Plan>(`/api/v1/plans/${planId}/items/${itemId}`, { method: 'DELETE' }),
};

export const preferencesApi = {
  get: () => apiRequest<PreferenceData>('/api/v1/preferences'),
  update: (payload: PreferenceData) =>
    apiRequest<PreferenceData>('/api/v1/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const aiApi = {
  consult: (payload: ConsultationRequestPayload) =>
    apiRequest<RecommendationOutput>('/api/v1/ai/consult', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  history: () => apiRequest<ConsultationHistoryItem[]>('/api/v1/ai/history'),
  savePlan: (consultationId: string, name: string, start_date: string) =>
    apiRequest<Plan>(`/api/v1/ai/consultations/${consultationId}/save-plan`, {
      method: 'POST',
      body: JSON.stringify({ name, start_date }),
    }),
};

export const supplierApi = {
  overview: () => apiRequest<SupplierOverview>('/api/v1/providers/overview'),
  me: () => apiRequest<SupplierProfile>('/api/v1/providers/me'),
  updateMe: (payload: Partial<SupplierProfile>) =>
    apiRequest<SupplierProfile>('/api/v1/providers/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  locations: () => apiRequest<Location[]>('/api/v1/providers/locations'),
  services: () => apiRequest<ProviderServiceItem[]>('/api/v1/providers/services'),
  createService: (payload: {
    location_id?: string | null;
    name: string;
    description?: string | null;
    price: number;
    unit: string;
    is_active?: boolean;
  }) =>
    apiRequest<ProviderServiceItem>('/api/v1/providers/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateService: (
    serviceId: string,
    payload: {
      location_id?: string | null;
      name?: string;
      description?: string | null;
      price?: number;
      unit?: string;
      is_active?: boolean;
    },
  ) =>
    apiRequest<ProviderServiceItem>(`/api/v1/providers/services/${serviceId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteService: (serviceId: string) =>
    apiRequest<void>(`/api/v1/providers/services/${serviceId}`, { method: 'DELETE' }),
  reviews: () => apiRequest<ReviewItem[]>('/api/v1/providers/reviews'),
  reportReview: (reviewId: string) =>
    apiRequest<ReviewItem>(`/api/v1/providers/reviews/${reviewId}/report`, { method: 'POST' }),
};

export const adminApi = {
  stats: () => apiRequest<AdminStats>('/api/v1/admin/stats'),
  overview: () => apiRequest<AdminOverview>('/api/v1/admin/overview'),
  accounts: () => apiRequest<AccountProfile[]>('/api/v1/admin/accounts'),
  createAccount: (payload: {
    email: string;
    password: string;
    full_name: string;
    role: 'TOURIST' | 'SUPPLIER' | 'ADMIN';
    phone?: string;
  }) =>
    apiRequest<AccountProfile>('/api/v1/admin/accounts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAccountStatus: (accountId: string, status: string) =>
    apiRequest<AccountProfile>(`/api/v1/admin/accounts/${accountId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  suppliers: () => apiRequest<SupplierProfile[]>('/api/v1/admin/suppliers'),
  moderateSupplier: (supplierId: string, status: string) =>
    apiRequest<SupplierProfile>(`/api/v1/admin/suppliers/${supplierId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  locations: () => apiRequest<Location[]>('/api/v1/admin/locations'),
  moderateLocation: (locationId: string, status: string, is_featured?: boolean) =>
    apiRequest<Location>(`/api/v1/admin/locations/${locationId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, is_featured }),
    }),
  createCategory: (name: string, description?: string) =>
    apiRequest<Category>('/api/v1/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    }),
  updateCategory: (categoryId: string, name: string, description?: string) =>
    apiRequest<Category>(`/api/v1/admin/categories/${categoryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name, description }),
    }),
  deleteCategory: (categoryId: string) =>
    apiRequest<void>(`/api/v1/admin/categories/${categoryId}`, { method: 'DELETE' }),
  reviews: () => apiRequest<ReviewItem[]>('/api/v1/admin/reviews'),
  moderateReview: (reviewId: string, status: string) =>
    apiRequest<ReviewItem>(`/api/v1/admin/reviews/${reviewId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  auditLogs: () => apiRequest<AuditLogItem[]>('/api/v1/admin/audit-logs'),
};
