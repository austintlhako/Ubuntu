import type {
  AuthResponse,
  CreateDeliveryPayload,
  Delivery,
  DemoRoleKey,
  PublicTrackingData,
  RunnerOption,
  UpdateStatusPayload,
  UserSummary,
} from '../types/delivery';

export const TOKEN_STORAGE_KEY = 'ubuntu_access_token';
export const USER_STORAGE_KEY = 'ubuntu_auth_user';
export const UNAUTHORIZED_EVENT = 'ubuntu:unauthorized';

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://localhost:4000/api';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

export function clearStoredSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { skipAuth = false, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has('Content-Type') && rest.body) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      requestHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
  });

  if (response.status === 401 && !skipAuth) {
    clearStoredSession();
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? ((await response.json()) as unknown) : null;

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    if (payload && typeof payload === 'object' && 'message' in payload) {
      const rawMessage = (payload as { message: string | string[] }).message;
      message = Array.isArray(rawMessage) ? rawMessage.join(', ') : rawMessage;
    }
    throw new ApiError(response.status, message);
  }

  return payload as T;
}

export const authApi = {
  login(email: string, password: string): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
  },

  demoLogin(role: DemoRoleKey): Promise<AuthResponse> {
    return apiRequest<AuthResponse>(`/auth/demo/${role}`, {
      method: 'POST',
      skipAuth: true,
    });
  },

  me(): Promise<UserSummary> {
    return apiRequest<UserSummary>('/auth/me');
  },
};

export const deliveriesApi = {
  list(): Promise<Delivery[]> {
    return apiRequest<Delivery[]>('/deliveries');
  },

  getById(id: string): Promise<Delivery> {
    return apiRequest<Delivery>(`/deliveries/${id}`);
  },

  create(payload: CreateDeliveryPayload): Promise<Delivery> {
    return apiRequest<Delivery>('/deliveries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  assignRunner(deliveryId: string, runnerId: string): Promise<Delivery> {
    return apiRequest<Delivery>(`/deliveries/${deliveryId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ runner_id: runnerId }),
    });
  },

  updateStatus(
    deliveryId: string,
    payload: UpdateStatusPayload,
  ): Promise<Delivery> {
    return apiRequest<Delivery>(`/deliveries/${deliveryId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  confirmByQr(deliveryId: string, qrToken: string): Promise<Delivery> {
    return apiRequest<Delivery>(`/deliveries/${deliveryId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ qr_token: qrToken }),
    });
  },

  listRunners(): Promise<RunnerOption[]> {
    return apiRequest<RunnerOption[]>('/runners');
  },
};

export const trackingApi = {
  getPublic(trackingCode: string): Promise<PublicTrackingData> {
    return apiRequest<PublicTrackingData>(
      `/track/${encodeURIComponent(trackingCode.trim().toUpperCase())}`,
      { skipAuth: true },
    );
  },
};
