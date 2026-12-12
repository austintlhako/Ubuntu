export type Role = 'SELLER' | 'RUNNER';

export type DemoRoleKey = 'SELLER' | 'RUNNER_1' | 'RUNNER_2';

export type DeliveryStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface UserSummary {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: Role;
  store_name: string | null;
}

export interface AuthResponse {
  access_token: string;
  user: UserSummary;
}

export interface DeliveryEvent {
  id: string;
  delivery_id?: string;
  status: DeliveryStatus;
  note: string;
  actor_id?: string | null;
  created_at: string;
}

export interface Delivery {
  id: string;
  tracking_code: string;
  qr_token: string;
  seller_id: string;
  runner_id: string | null;
  buyer_name: string;
  buyer_phone: string;
  delivery_address: string;
  suburb: string;
  city: string;
  package_description: string;
  price_zar: string | number;
  status: DeliveryStatus;
  current_latitude: number | null;
  current_longitude: number | null;
  created_at: string;
  updated_at: string;
  delivered_at: string | null;
  seller?: UserSummary;
  runner?: UserSummary | null;
  events: DeliveryEvent[];
}

export interface RunnerOption {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
}

export interface PublicTrackingData {
  tracking_code: string;
  status: DeliveryStatus;
  package_description: string;
  store_name: string;
  buyer_name: string;
  buyer_phone: string;
  delivery_area: string;
  suburb: string;
  city: string;
  runner_name: string | null;
  current_latitude: number | null;
  current_longitude: number | null;
  created_at: string;
  updated_at: string;
  delivered_at: string | null;
  events: DeliveryEvent[];
}

export interface CreateDeliveryPayload {
  buyer_name: string;
  buyer_phone: string;
  delivery_address: string;
  suburb: string;
  city?: string;
  package_description: string;
  price_zar: number;
}

export interface UpdateStatusPayload {
  status: DeliveryStatus;
  note?: string;
  current_latitude?: number;
  current_longitude?: number;
}
