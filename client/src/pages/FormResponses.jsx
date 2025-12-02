import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';

const statusBadge = {
    submitted: 'badge-warning',
    synced: 'badge-success',
    updated: 'badge-success',
    deletedInAirtable: 'badge-danger'
};

export default function FormResponses() {
    const { id } = useParams();
    const [form, setForm] = useState(null);
    const [responses, setResponses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [webhookStatus, setWebhookStatus] = useState(null);

    useEffect(() => {
        Promise.all([
            api.get(`/api/forms/${id}`),
            api.get(`/api/forms/${id}/responses`)
        ])
            .then(([formRes, responsesRes]) => {
                setForm(formRes.data);
                setResponses(responsesRes.data);
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [id]);

    const enableWebhook = async () => {
        setWebhookStatus('Webhooks require HTTPS. Deploy to production to enable sync.');
    };

    const refreshResponses = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/api/forms/${id}/responses`);
            setResponses(res.data);
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    if (loading) {
        return <div className="container"><div className="loading">Loading...</div></div>;
    }

    if (!form) {
        return <div className="container"><div className="card">Form not found</div></div>;
    }

    return (
        <div className="container">
            <div className="flex flex-between mb-4">
                <div>
                    <h1>{form.title}</h1>
                    <p className="text-muted">{responses.length} responses</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={refreshResponses} className="btn btn-secondary">
                        Refresh
                    </button>
                    <Link to={`/form/${id}`} className="btn btn-secondary" target="_blank">
                        View Form
                    </Link>
                    <Link to="/" className="btn btn-secondary">Back</Link>
                </div>
            </div>

            {webhookStatus && (
                <div className="card" style={{ marginBottom: 16 }}>
                    <p className="text-muted">{webhookStatus}</p>
                </div>
            )}

            {responses.length === 0 ? (
                <div className="card">
                    <p className="text-muted">No responses yet.</p>
                </div>
            ) : (
                <div className="card" style={{ overflowX: 'auto' }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Status</th>
                                <th>Preview</th>
                                <th>Submitted</th>
                            </tr>
                        </thead>
                        <tbody>
                            {responses.map(r => (
                                <tr key={r.id}>
                                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>
                                        {r.id.slice(-8)}
                                    </td>
                                    <td>
                                        <span className={`badge ${statusBadge[r.status] || ''}`}>
                                            {r.status}
                                        </span>
                                    </td>
                                    <td className="text-muted" style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {r.answersPreview}
                                    </td>
                                    <td className="text-muted">
                                        {new Date(r.submittedAt).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
