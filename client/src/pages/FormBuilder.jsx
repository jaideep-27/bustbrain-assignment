import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import FieldSelector from '../components/FieldSelector';
import QuestionEditor from '../components/QuestionEditor';

export default function FormBuilder() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditing = !!id;

    const [step, setStep] = useState(isEditing ? 3 : 1);
    const [title, setTitle] = useState('');
    const [baseId, setBaseId] = useState('');
    const [tableId, setTableId] = useState('');
    const [tableName, setTableName] = useState('');
    const [fields, setFields] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [loadingForm, setLoadingForm] = useState(false);
    const [saving, setSaving] = useState(false);
    
    const [bases, setBases] = useState([]);
    const [tables, setTables] = useState([]);
    const [loadingBases, setLoadingBases] = useState(true);
    const [loadingTables, setLoadingTables] = useState(false);
    const [loadingFields, setLoadingFields] = useState(false);

    useEffect(() => {
        if (isEditing) {
            setLoadingForm(true);
            api.get(`/api/forms/${id}`)
                .then(res => {
                    setTitle(res.data.title);
                    setBaseId(res.data.airtableBaseId);
                    setTableId(res.data.airtableTableId);
                    setTableName(res.data.airtableTableName);
                    setQuestions(res.data.questions || []);
                })
                .catch(() => navigate('/'))
                .finally(() => setLoadingForm(false));
        }
    }, [id, isEditing, navigate]);

    useEffect(() => {
        api.get('/api/airtable/bases')
            .then(res => setBases(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoadingBases(false));
    }, []);

    const handleBaseChange = (e) => {
        const newBaseId = e.target.value;
        setBaseId(newBaseId);
        setTableId('');
        setTableName('');
        setTables([]);
        setFields([]);

        if (newBaseId) {
            setLoadingTables(true);
            api.get(`/api/airtable/bases/${newBaseId}/tables`)
                .then(res => setTables(res.data))
                .catch(err => console.error(err))
                .finally(() => setLoadingTables(false));
        }
    };

    const handleTableChange = async (e) => {
        const newTableId = e.target.value;
        const table = tables.find(t => t.id === newTableId);
        setTableId(newTableId);
        setTableName(table?.name || '');

        if (newTableId) {
            setLoadingFields(true);
            try {
                const res = await api.get(`/api/airtable/bases/${baseId}/tables/${newTableId}/fields`);
                setFields(res.data);
            } catch (err) {
                console.error(err);
            }
            setLoadingFields(false);
        }
    };

    const handleSave = async () => {
        if (!title.trim()) {
            alert('Please enter a form title');
            return;
        }

        if (questions.length === 0) {
            alert('Please add at least one question');
            return;
        }

        setSaving(true);

        try {
            if (isEditing) {
                await api.put(`/api/forms/${id}`, { title, questions });
            } else {
                await api.post('/api/forms', {
                    title,
                    airtableBaseId: baseId,
                    airtableTableId: tableId,
                    airtableTableName: tableName,
                    questions
                });
            }
            navigate('/');
        } catch (err) {
            alert('Failed to save form');
        }
        setSaving(false);
    };

    const updateQuestion = (index, updated) => {
        const next = [...questions];
        next[index] = updated;
        setQuestions(next);
    };

    const removeQuestion = (index) => {
        setQuestions(questions.filter((_, i) => i !== index));
    };

    if (loadingForm) {
        return <div className="container"><div className="loading">Loading...</div></div>;
    }

    return (
        <div className="container">
            <h1 style={{ marginBottom: 24 }}>{isEditing ? 'Edit Form' : 'Create New Form'}</h1>

            {step === 1 && (
                <div className="card">
                    <h2 style={{ marginBottom: 16 }}>Step 1: Select Airtable Base & Table</h2>
                    
                    <div className="form-group">
                        <label className="label">Airtable Base</label>
                        {loadingBases ? (
                            <div className="text-muted">Loading bases...</div>
                        ) : (
                            <select className="select" value={baseId} onChange={handleBaseChange}>
                                <option value="">Select a base</option>
                                {bases.map(b => (
                                    <option key={b.id} value={b.id}>{b.name}</option>
                                ))}
                            </select>
                        )}
                    </div>

                    {baseId && (
                        <div className="form-group">
                            <label className="label">Table</label>
                            {loadingTables ? (
                                <div className="text-muted">Loading tables...</div>
                            ) : (
                                <select className="select" value={tableId} onChange={handleTableChange}>
                                    <option value="">Select a table</option>
                                    {tables.map(t => (
                                        <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                </select>
                            )}
                        </div>
                    )}

                    {loadingFields && <div className="text-muted">Loading fields...</div>}
                    
                    {tableId && fields.length > 0 && (
                        <button onClick={() => setStep(2)} className="btn btn-primary mt-4">
                            Next: Select Fields
                        </button>
                    )}
                </div>
            )}

            {step === 2 && (
                <div className="card">
                    <h2 style={{ marginBottom: 16 }}>Step 2: Select Fields</h2>
                    
                    <FieldSelector 
                        fields={fields} 
                        selected={questions} 
                        onChange={setQuestions} 
                    />

                    <div className="flex gap-2 mt-4">
                        <button onClick={() => setStep(1)} className="btn btn-secondary">
                            Back
                        </button>
                        <button 
                            onClick={() => setStep(3)} 
                            className="btn btn-primary"
                            disabled={questions.length === 0}
                        >
                            Next: Configure Questions
                        </button>
                    </div>
                </div>
            )}

            {step === 3 && (
                <div className="card">
                    <h2 style={{ marginBottom: 16 }}>
                        {isEditing ? 'Edit Questions' : 'Step 3: Configure Questions'}
                    </h2>

                    <div className="form-group">
                        <label className="label">Form Title</label>
                        <input
                            className="input"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder="Enter form title"
                        />
                    </div>

                    {questions.length === 0 ? (
                        <p className="text-muted">No questions added yet.</p>
                    ) : (
                        questions.map((q, i) => (
                            <QuestionEditor
                                key={q.questionKey}
                                question={q}
                                allQuestions={questions}
                                onChange={updated => updateQuestion(i, updated)}
                                onRemove={() => removeQuestion(i)}
                            />
                        ))
                    )}

                    <div className="flex gap-2 mt-4">
                        {!isEditing && (
                            <button onClick={() => setStep(2)} className="btn btn-secondary">
                                Back
                            </button>
                        )}
                        <button 
                            onClick={handleSave} 
                            className="btn btn-primary"
                            disabled={saving}
                        >
                            {saving ? 'Saving...' : 'Save Form'}
                        </button>
                        <button onClick={() => navigate('/')} className="btn btn-secondary">
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
