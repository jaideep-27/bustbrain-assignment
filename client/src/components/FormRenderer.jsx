import { useState } from 'react';
import { shouldShowQuestion } from '../formUtils';

export default function FormRenderer({ questions, onSubmit, submitting }) {
    const [answers, setAnswers] = useState({});
    const [errors, setErrors] = useState({});

    const updateAnswer = (key, value) => {
        setAnswers(prev => ({ ...prev, [key]: value }));
        if (errors[key]) {
            setErrors(prev => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        
        const validationErrors = {};
        for (const q of questions) {
            if (!shouldShowQuestion(q.conditionalRules, answers)) continue;
            if (!q.required) continue;

            const val = answers[q.questionKey];
            if (val === undefined || val === null || val === '' || 
                (Array.isArray(val) && val.length === 0)) {
                validationErrors[q.questionKey] = `${q.label} is required`;
            }
        }

        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        onSubmit(answers);
    };

    const renderField = (question) => {
        const value = answers[question.questionKey] || '';
        const error = errors[question.questionKey];

        switch (question.type) {
            case 'singleLineText':
                return (
                    <input
                        className="input"
                        type="text"
                        value={value}
                        onChange={e => updateAnswer(question.questionKey, e.target.value)}
                        placeholder={question.label}
                    />
                );

            case 'multilineText':
                return (
                    <textarea
                        className="input"
                        rows={4}
                        value={value}
                        onChange={e => updateAnswer(question.questionKey, e.target.value)}
                        placeholder={question.label}
                        style={{ resize: 'vertical' }}
                    />
                );

            case 'singleSelect':
                return (
                    <select
                        className="select"
                        value={value}
                        onChange={e => updateAnswer(question.questionKey, e.target.value)}
                    >
                        <option value="">Select an option</option>
                        {(question.options || []).map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                        ))}
                    </select>
                );

            case 'multipleSelects':
                const selected = Array.isArray(value) ? value : [];
                return (
                    <div>
                        {(question.options || []).map(opt => (
                            <div key={opt} className="checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={selected.includes(opt)}
                                    onChange={e => {
                                        if (e.target.checked) {
                                            updateAnswer(question.questionKey, [...selected, opt]);
                                        } else {
                                            updateAnswer(question.questionKey, selected.filter(s => s !== opt));
                                        }
                                    }}
                                    id={`${question.questionKey}-${opt}`}
                                />
                                <label htmlFor={`${question.questionKey}-${opt}`}>{opt}</label>
                            </div>
                        ))}
                    </div>
                );

            case 'multipleAttachments':
                return (
                    <div>
                        <input
                            className="input"
                            type="text"
                            value={value}
                            onChange={e => updateAnswer(question.questionKey, e.target.value ? [e.target.value] : [])}
                            placeholder="Enter file URL"
                        />
                        <span className="text-muted">Enter a public URL for the attachment</span>
                    </div>
                );

            default:
                return <div className="text-muted">Unsupported field type: {question.type}</div>;
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            {questions.map(q => {
                if (!shouldShowQuestion(q.conditionalRules, answers)) {
                    return null;
                }

                return (
                    <div key={q.questionKey} className="form-group">
                        <label className="label">
                            {q.label}
                            {q.required && <span style={{ color: '#dc2626' }}> *</span>}
                        </label>
                        {renderField(q)}
                        {errors[q.questionKey] && (
                            <div className="error">{errors[q.questionKey]}</div>
                        )}
                    </div>
                );
            })}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit'}
            </button>
        </form>
    );
}
