import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function AuthCallback() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { login } = useAuth();
    const [error, setError] = useState('');

    useEffect(() => {
        const token = searchParams.get('token');
        const err = searchParams.get('error');

        if (err) {
            setError(err);
            return;
        }

        if (token) {
            login(token)
                .then(() => navigate('/'))
                .catch(() => setError('Login failed'));
        } else {
            setError('No token received');
        }
    }, [searchParams, login, navigate]);

    if (error) {
        return (
            <div className="container" style={{ marginTop: 100 }}>
                <div className="card" style={{ maxWidth: 400, margin: '0 auto', textAlign: 'center' }}>
                    <h2 style={{ marginBottom: 16 }}>Login Failed</h2>
                    <p className="error">{error}</p>
                    <button onClick={() => navigate('/login')} className="btn btn-primary mt-4">
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container" style={{ marginTop: 100 }}>
            <div className="loading">Completing login...</div>
        </div>
    );
}
