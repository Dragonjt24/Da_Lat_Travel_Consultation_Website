export interface Category {
  id: string;
  name: string;
  description?: string | null;
}

export interface LocationImage {
  id: string;
  location_id: string;
  image_url: string;
  alt_text?: string | null;
  is_primary: boolean;
  is_ai_generated: boolean;
  display_order: number;
  created_at: string;
}

export interface ProviderServiceItem {
  id: string;
  supplier_id: string;
  location_id?: string | null;
  name: string;
  description?: string | null;
  price: number;
  unit: string;
  is_active: boolean;
  created_at: string;
}

export interface Location {
  id: string;
  supplier_id?: string | null;
  name: string;
  short_description?: string | null;
  address: string;
  district?: string | null;
  description?: string | null;
  price_min?: number | null;
  price_max?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  opening_time?: string | null;
  closing_time?: string | null;
  phone?: string | null;
  website_url?: string | null;
  status: string;
  is_featured: boolean;
  is_sample: boolean;
  image_url?: string | null;
  avg_rating: number;
  review_count: number;
  categories: Category[];
  created_at: string;
  updated_at: string;
}

export interface ReviewItem {
  id: string;
  tourist_id: string;
  tourist_name: string;
  location_id: string;
  location_name?: string | null;
  rating: number;
  comment?: string | null;
  status: string;
  is_sample: boolean;
  created_at: string;
}

export interface LocationDetail extends Location {
  images: LocationImage[];
  services: ProviderServiceItem[];
  reviews: ReviewItem[];
  is_bookmarked: boolean;
  supplier_name?: string | null;
}

export interface BookmarkItem {
  id: string;
  location_id: string;
  created_at: string;
  location: Location;
}

export interface PlanDetailItem {
  id: string;
  plan_id: string;
  location_id: string;
  location_name: string;
  location_address: string;
  visit_date: string;
  start_time?: string | null;
  end_time?: string | null;
  note?: string | null;
  cost: number;
  description?: string | null;
  order_index: number;
}

export interface Plan {
  id: string;
  tourist_id: string;
  name: string;
  start_date: string;
  end_date: string;
  total_cost: number;
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  created_at: string;
  updated_at: string;
  details: PlanDetailItem[];
}

export interface AccountProfile {
  id: string;
  email: string;
  status: string;
  roles: string[];
  full_name?: string | null;
  phone?: string | null;
  address?: string | null;
  language?: string | null;
  supplier_status?: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface ConsultationRequestPayload {
  start_date?: string | null;
  duration_days: number;
  budget: number;
  preferences: string[];
  number_of_people: number;
  companion_type?: string | null;
  transport?: string | null;
  time_of_day?: string | null;
  priority_location_ids?: string[];
  departure_point?: string | null;
}

export interface RecommendationItem {
  location_id: string;
  location_name: string;
  location_address: string;
  day: number;
  session_period: string;
  start_time?: string | null;
  end_time?: string | null;
  estimated_cost: number;
  transport_note?: string | null;
  reason: string;
  score: number;
}

export interface RecommendationOutput {
  consultation_id?: string | null;
  provider_used: string;
  summary: string;
  proposals: RecommendationItem[];
}

export interface ConsultationHistoryItem {
  id: string;
  question: string;
  response?: string | null;
  model_name?: string | null;
  created_at: string;
  proposals: RecommendationItem[];
}

export interface SupplierProfile {
  id: string;
  account_id: string;
  name: string;
  contact_email?: string | null;
  phone?: string | null;
  description?: string | null;
  website_url?: string | null;
  status: string;
  created_at: string;
}

export interface SupplierOverview {
  total_locations: number;
  active_locations: number;
  pending_locations: number;
  hidden_locations: number;
  total_services: number;
  active_services: number;
  total_reviews: number;
  avg_rating: number;
  total_bookmarks: number;
  rating_breakdown: Record<string, number>;
}

export interface AdminStats {
  total_accounts: number;
  total_tourists: number;
  total_suppliers: number;
  pending_suppliers: number;
  total_locations: number;
  active_locations: number;
  pending_locations: number;
  total_reviews: number;
  reported_reviews: number;
  total_plans: number;
  total_ai_consultations: number;
}

export interface AuditLogItem {
  id: string;
  actor_account_id?: string | null;
  action: string;
  target_type: string;
  target_id?: string | null;
  metadata_json?: Record<string, unknown> | null;
  created_at: string;
}

export interface PreferenceData {
  id?: string;
  preferred_cuisine?: string | null;
  budget?: number | null;
  duration_days?: number | null;
  number_of_people?: number | null;
  travel_type?: string | null;
  preferred_activities: string[];
  preferred_categories: string[];
}

export interface StarterAccountHint {
  role: 'ADMIN' | 'SUPPLIER' | 'TOURIST' | string;
  email: string;
  exists: boolean;
}

export interface BootstrapStatusResponse {
  has_admin: boolean;
  requires_secret: boolean;
  accounts: StarterAccountHint[];
}

export interface AdminChartPoint {
  label: string;
  count: number;
}

export interface AdminCategorySummary {
  id: string;
  name: string;
  description?: string | null;
  location_count: number;
}

export interface AdminPlanSummary {
  id: string;
  name: string;
  tourist_name: string;
  tourist_email: string;
  start_date: string;
  end_date: string;
  total_cost: number;
  status: string;
  stop_count: number;
  created_at: string;
}

export interface AdminAiConsultationSummary {
  id: string;
  question: string;
  response?: string | null;
  model_name?: string | null;
  proposal_count: number;
  created_at: string;
}

export interface AdminOverview {
  stats: AdminStats;
  by_category: AdminChartPoint[];
  by_district: AdminChartPoint[];
  categories: AdminCategorySummary[];
  recent_plans: AdminPlanSummary[];
  recent_consultations: AdminAiConsultationSummary[];
}

