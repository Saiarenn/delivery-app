import { setToken } from './client';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export interface AuthUser {
    id: string; email: string; role: string; fullName: string;
}

export async function login(email: string, password: string): Promise<AuthUser> {
    const res = await fetch(`${BASE}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error('Неверный логин или пароль');
    const data = await res.json();
    setToken(data.access_token);
    localStorage.setItem('token', data.access_token);
    localStorage.setItem('user',  JSON.stringify(data.user));
    return data.user;
}

export function logout() {
    setToken('');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
}

export function restoreSession(): AuthUser | null {
    const token = localStorage.getItem('token');
    const user  = localStorage.getItem('user');
    if (token && user) {
        setToken(token);
        return JSON.parse(user);
    }
    return null;
}
