const BASE_URL  = import.meta.env.VITE_API_URL  || 'http://localhost:8080';
const ML_URL    = import.meta.env.VITE_ML_URL   || 'http://0.0.0.0:8000';

// Храним токен в памяти (не в localStorage из соображений безопасности)
let authToken: string | null = null;
export const setToken = (t: string) => { authToken = t; };

async function request<T>(
    baseUrl: string,
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
            ...options.headers,
        },
    });

    if (!res.ok) {
        const error = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(error.message || `HTTP ${res.status}`);
    }

    return res.json();
}

// ── Orders ────────────────────────────────────────────────────────────────
export const ordersApi = {
    getAll: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any[]; total: number }>(BASE_URL, `/api/v1/orders${qs}`);
    },
    create: (body: any) =>
        request(BASE_URL, '/api/v1/orders', { method: 'POST', body: JSON.stringify(body) }),
    updateStatus: (id: string, body: any) =>
        request(BASE_URL, `/api/v1/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
    assign: (id: string, body: any) =>
        request(BASE_URL, `/api/v1/orders/${id}/assign`, { method: 'POST', body: JSON.stringify(body) }),
    getTransitions: (id: string) =>
        request<{ currentStatus: string; allowedTransitions: string[] }>(
            BASE_URL, `/api/v1/orders/${id}/transitions`
        ),
};

// ── Couriers ──────────────────────────────────────────────────────────────
export const couriersApi = {
    getAll: () =>
        request<any[]>(BASE_URL, '/api/v1/couriers'),
    getAvailable: () =>
        request<{ couriers: any[] }>(BASE_URL, '/api/v1/couriers/available'),
    updateLocation: (id: string, body: any) =>
        request(BASE_URL, `/api/v1/couriers/${id}/location`, { method: 'POST', body: JSON.stringify(body) }),
};

// ── Routes ────────────────────────────────────────────────────────────────
export const routesApi = {
    plan: (body: any) =>
        request(BASE_URL, '/api/v1/routes/plan', { method: 'POST', body: JSON.stringify(body) }),
    getById: (id: string) =>
        request(BASE_URL, `/api/v1/routes/${id}`),
};

// ── AI Agent ──────────────────────────────────────────────────────────────
export const aiApi = {
    getRecommendations: (body: any) =>
        request(BASE_URL, '/api/v1/ai/recommendations/reassign', { method: 'POST', body: JSON.stringify(body) }),
    applyReassign: (body: any) =>
        request(BASE_URL, '/api/v1/ai/reassign/apply', { method: 'POST', body: JSON.stringify(body) }),
    demo: () =>
        request(BASE_URL, '/api/v1/ai/demo'),
};

// ── ML ETA ────────────────────────────────────────────────────────────────
export const mlApi = {
    predict: (body: any) =>
        request<{
            eta_minutes: number;
            eta_minutes_low: number;
            eta_minutes_high: number;
            confidence_interval: number;
            estimated_arrival_time: string;
        }>(ML_URL, '/predict', { method: 'POST', body: JSON.stringify(body) }),
    health: () => request(ML_URL, '/health'),
};
