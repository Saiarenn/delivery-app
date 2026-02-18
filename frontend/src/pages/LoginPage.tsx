import React, { useState } from 'react';
import { login } from '../api/auth';
import type { AuthUser } from '../api/auth';

interface Props { onLogin: (user: AuthUser) => void; }

const DEMO_USERS = [
    { label: '🧑‍💼 Диспетчер', email: 'dispatcher@demo.com', password: 'demo123' },
    { label: '🚴 Курьер',      email: 'courier@demo.com',    password: 'demo123' },
    { label: '👑 Админ',       email: 'admin@demo.com',      password: 'demo123' },
];

const LoginPage: React.FC<Props> = ({ onLogin }) => {
    const [email, setEmail]       = useState('dispatcher@demo.com');
    const [password, setPassword] = useState('demo123');
    const [loading, setLoading]   = useState(false);
    const [error, setError]       = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const user = await login(email, password);
            onLogin(user);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100
                    flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">

                <div className="text-center mb-8">
                    <span className="text-5xl">🚚</span>
                    <h1 className="text-2xl font-bold text-gray-900 mt-3">DeliveryApp</h1>
                    <p className="text-gray-500 text-sm mt-1">Система управления доставкой</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label className="text-sm font-medium text-gray-700">Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5
                         text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-700">Пароль</label>
                        <input
                            type="password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5
                         text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>

                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2
                            text-sm text-red-600">
                            ❌ {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400
                       text-white font-medium py-2.5 rounded-lg transition-colors"
                    >
                        {loading ? '⏳ Входим...' : 'Войти'}
                    </button>
                </form>

                {/* Быстрый вход для демо */}
                <div className="mt-6">
                    <p className="text-xs text-gray-400 text-center mb-3">Быстрый вход (демо)</p>
                    <div className="grid grid-cols-3 gap-2">
                        {DEMO_USERS.map(u => (
                            <button
                                key={u.email}
                                onClick={() => { setEmail(u.email); setPassword(u.password); }}
                                className="text-xs border border-gray-200 rounded-lg py-2 px-1
                           hover:bg-gray-50 transition-colors text-gray-600 text-center"
                            >
                                {u.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Сид демо-пользователей */}
                <div className="mt-4 text-center">
                    <button
                        onClick={() => fetch(`${import.meta.env.VITE_API_URL}/api/v1/auth/seed`)}
                        className="text-xs text-gray-400 hover:text-gray-600 underline"
                    >
                        Создать демо-аккаунты
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
