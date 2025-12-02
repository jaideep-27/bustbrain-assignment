import { useState } from 'react';
import api from '../api';

export default function Login() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const params = new URLSearchParams(window.location.search);
    const urlError = params.get('error');

    const handleLogin = async () => {
        setLoading(true);
        setError('');

        try {
            const res = await api.get('/api/auth/airtable');
            window.location.href = res.data.url;
        } catch (err) {
            setError('Failed to initiate login');
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ marginTop: 100 }}>
            <div className="card" style={{ maxWidth: 420, margin: '0 auto', textAlign: 'center' }}>
                <h1 style={{ marginBottom: 8, fontSize: 32 }}>Formix</h1>
                <p className="text-muted" style={{ marginBottom: 32, fontSize: 15 }}>
                    Build dynamic forms connected to Airtable
                </p>

                {(error || urlError) && (
                    <div className="error" style={{ marginBottom: 20 }}>
                        {error || urlError}
                    </div>
                )}

                <button 
                    onClick={handleLogin} 
                    className="btn btn-primary" 
                    disabled={loading}
                    style={{ width: '100%', padding: '14px 24px' }}
                >
                    {loading ? 'Redirecting...' : 'Continue with Airtable'}
                </button>
            </div>
        </div>
    );
}
