import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useTheme } from '../ThemeContext';

export default function Header() {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();

    return (
        <header className="header">
            <div className="header-content">
                <Link to="/" className="logo">Formix</Link>
                <nav className="nav-links">
                    <Link to="/" className="nav-link">Forms</Link>
                    <Link to="/forms/new" className="nav-link">New Form</Link>
                    <button onClick={toggleTheme} className="btn-icon" title="Toggle theme">
                        {theme === 'dark' ? '☀️' : '🌙'}
                    </button>
                    <span className="text-muted">{user?.email}</span>
                    <button onClick={logout} className="btn btn-secondary btn-small">
                        Logout
                    </button>
                </nav>
            </div>
        </header>
    );
}
