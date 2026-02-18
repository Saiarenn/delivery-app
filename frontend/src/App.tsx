import { useState, useEffect } from 'react';
import Dashboard  from './pages/Dashboard';
import LoginPage  from './pages/LoginPage';
import { restoreSession, logout, type AuthUser } from './api/auth';
import './index.css';

function App() {
    const [user, setUser] = useState<AuthUser | null>(null);

    useEffect(() => {
        const saved = restoreSession();
        if (saved) setUser(saved);
    }, []);

    if (!user) {
        return <LoginPage onLogin={setUser} />;
    }

    return (
        <Dashboard
            currentUser={user}
            onLogout={() => { logout(); setUser(null); }}
        />
    );
}

export default App;
