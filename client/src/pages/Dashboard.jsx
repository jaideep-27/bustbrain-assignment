import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Dashboard() {
    const [forms, setForms] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/api/forms')
            .then(res => setForms(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    const deleteForm = async (id) => {
        if (!confirm('Delete this form?')) return;

        try {
            await api.delete(`/api/forms/${id}`);
            setForms(forms.filter(f => f._id !== id));
        } catch (err) {
            alert('Failed to delete form');
        }
    };

    if (loading) {
        return <div className="container"><div className="loading">Loading forms...</div></div>;
    }

    return (
        <div className="container">
            <div className="flex flex-between mb-4">
                <h1>Your Forms</h1>
                <Link to="/forms/new" className="btn btn-primary">Create Form</Link>
            </div>

            {forms.length === 0 ? (
                <div className="card">
                    <p className="text-muted">No forms yet. Create your first form to get started.</p>
                </div>
            ) : (
                <div>
                    {forms.map(form => (
                        <div key={form._id} className="card">
                            <div className="flex flex-between">
                                <div>
                                    <h3 style={{ marginBottom: 4 }}>{form.title}</h3>
                                    <p className="text-muted">
                                        {form.questions?.length || 0} questions • 
                                        Created {new Date(form.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Link 
                                        to={`/form/${form._id}`} 
                                        className="btn btn-secondary btn-small"
                                        target="_blank"
                                    >
                                        View
                                    </Link>
                                    <Link to={`/forms/${form._id}/responses`} className="btn btn-secondary btn-small">
                                        Responses
                                    </Link>
                                    <Link to={`/forms/${form._id}/edit`} className="btn btn-secondary btn-small">
                                        Edit
                                    </Link>
                                    <button onClick={() => deleteForm(form._id)} className="btn btn-danger btn-small">
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
