export type Location ={
    id: string;
    supplier_id: string;
    name: string;
    address: string;
    description?: string;
    price_min?: number;
    price_max?: number;
    latitude?: number;
    longitude?: number;
    opening_time?: string; // Format: HH:MM
    closing_time?: string; // Format: HH:MM
    phone?: string;
    website_url?: string;
    image_url?: string | null;
    status?: string;
    created_at?: string; // ISO 8601 format
    updated_at?: string; // ISO 8601 format
}
