import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import FormRenderer from '../components/FormRenderer';

export default function FormView() {
    const { id } = useParams();
    const [form, setForm] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get(`/api/forms/${id}`)
            .then(res => setForm(res.data))
            .catch(() => setError('Form not found'))
            .finally(() => setLoading(false));
    }, [id]);

    const handleSubmit = async (answers) => {
        setSubmitting(true);
        setError('');

        try {
            await api.post(`/api/forms/${id}/submit`, { answers });
            setSubmitted(true);
        } catch (err) {
            const msg = err.response?.data?.errors?.[0]?.message || 
                        err.response?.data?.error || 
                        'Submission failed';
            setError(msg);
        }
        setSubmitting(false);
    };

    if (loading) {
        return <div className="container" style={{ marginTop: 40 }}><div className="loading">Loading form...</div></div>;
    }

    if (error && !form) {
        return (
            <div className="container" style={{ marginTop: 40 }}>
                <div className="card" style={{ textAlign: 'center' }}>
                    <h2 style={{ marginBottom: 8 }}>Oops</h2>
                    <p className="error">{error}</p>
                </div>
            </div>
        );
    }

    if (submitted) {
        return (
            <div className="container" style={{ marginTop: 40 }}>
                <div className="card" style={{ textAlign: 'center' }}>
                    <h2 style={{ marginBottom: 8, color: '#16a34a' }}>✓ Submitted</h2>
                    <p className="text-muted">Your response has been recorded.</p>
                    <button 
                        onClick={() => { setSubmitted(false); }} 
                        className="btn btn-secondary mt-4"
                    >
                        Submit Another Response
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container" style={{ marginTop: 40 }}>
            <div className="card">
                <h1 style={{ marginBottom: 24 }}>{form.title}</h1>
                
                {error && <div className="error mb-4">{error}</div>}

                <FormRenderer
                    questions={form.questions}
                    onSubmit={handleSubmit}
                    submitting={submitting}
                />
            </div>
        </div>
    );
}
