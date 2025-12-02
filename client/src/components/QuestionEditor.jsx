import { useState } from 'react';

const OPERATORS = [
    { value: 'equals', label: 'equals' },
    { value: 'notEquals', label: 'not equals' },
    { value: 'contains', label: 'contains' }
];

export default function QuestionEditor({ question, allQuestions, onChange, onRemove }) {
    const [showConditions, setShowConditions] = useState(
        question.conditionalRules?.conditions?.length > 0
    );

    const updateField = (key, value) => {
        onChange({ ...question, [key]: value });
    };

    const toggleConditions = () => {
        if (showConditions) {
            onChange({ ...question, conditionalRules: null });
        } else {
            onChange({
                ...question,
                conditionalRules: {
                    logic: 'AND',
                    conditions: []
                }
            });
        }
        setShowConditions(!showConditions);
    };

    const addCondition = () => {
        const rules = question.conditionalRules || { logic: 'AND', conditions: [] };
        onChange({
            ...question,
            conditionalRules: {
                ...rules,
                conditions: [...rules.conditions, { questionKey: '', operator: 'equals', value: '' }]
            }
        });
    };

    const updateCondition = (index, field, value) => {
        const conditions = [...question.conditionalRules.conditions];
        conditions[index] = { ...conditions[index], [field]: value };
        onChange({
            ...question,
            conditionalRules: { ...question.conditionalRules, conditions }
        });
    };

    const removeCondition = (index) => {
        const conditions = question.conditionalRules.conditions.filter((_, i) => i !== index);
        onChange({
            ...question,
            conditionalRules: { ...question.conditionalRules, conditions }
        });
    };

    const otherQuestions = allQuestions.filter(q => q.questionKey !== question.questionKey);

    return (
        <div className="field-item">
            <div className="field-header">
                <span style={{ fontWeight: 500 }}>{question.airtableFieldName}</span>
                <button onClick={onRemove} className="btn btn-danger btn-small">Remove</button>
            </div>

            <div className="form-group">
                <label className="label">Label</label>
                <input
                    className="input"
                    value={question.label}
                    onChange={e => updateField('label', e.target.value)}
                    placeholder="Question label"
                />
            </div>

            <div className="checkbox-row">
                <input
                    type="checkbox"
                    checked={question.required}
                    onChange={e => updateField('required', e.target.checked)}
                    id={`req-${question.questionKey}`}
                />
                <label htmlFor={`req-${question.questionKey}`}>Required</label>
            </div>

            <div className="checkbox-row">
                <input
                    type="checkbox"
                    checked={showConditions}
                    onChange={toggleConditions}
                    id={`cond-${question.questionKey}`}
                />
                <label htmlFor={`cond-${question.questionKey}`}>Add conditional logic</label>
            </div>

            {showConditions && question.conditionalRules && (
                <div style={{ marginTop: 12, paddingLeft: 16, borderLeft: '2px solid #e5e7eb' }}>
                    <div className="form-group">
                        <label className="label">Logic</label>
                        <select
                            className="select"
                            value={question.conditionalRules.logic}
                            onChange={e => onChange({
                                ...question,
                                conditionalRules: { ...question.conditionalRules, logic: e.target.value }
                            })}
                            style={{ width: 120 }}
                        >
                            <option value="AND">AND</option>
                            <option value="OR">OR</option>
                        </select>
                    </div>

                    {question.conditionalRules.conditions.map((cond, i) => (
                        <div key={i} className="condition-row">
                            <select
                                className="select"
                                value={cond.questionKey}
                                onChange={e => updateCondition(i, 'questionKey', e.target.value)}
                            >
                                <option value="">Select field</option>
                                {otherQuestions.map(q => (
                                    <option key={q.questionKey} value={q.questionKey}>
                                        {q.label}
                                    </option>
                                ))}
                            </select>
                            <select
                                className="select"
                                value={cond.operator}
                                onChange={e => updateCondition(i, 'operator', e.target.value)}
                            >
                                {OPERATORS.map(op => (
                                    <option key={op.value} value={op.value}>{op.label}</option>
                                ))}
                            </select>
                            <input
                                className="input"
                                value={cond.value}
                                onChange={e => updateCondition(i, 'value', e.target.value)}
                                placeholder="Value"
                            />
                            <button 
                                onClick={() => removeCondition(i)} 
                                className="btn btn-secondary btn-small"
                            >
                                ×
                            </button>
                        </div>
                    ))}

                    <button onClick={addCondition} className="btn btn-secondary btn-small mt-2">
                        + Add Condition
                    </button>
                </div>
            )}
        </div>
    );
}
