import { useState } from 'react';

export default function FieldSelector({ fields, selected, onChange }) {
    const toggleField = (field) => {
        const exists = selected.find(s => s.airtableFieldId === field.id);
        
        if (exists) {
            onChange(selected.filter(s => s.airtableFieldId !== field.id));
        } else {
            onChange([...selected, {
                questionKey: field.name.toLowerCase().replace(/\s+/g, '_'),
                airtableFieldId: field.id,
                airtableFieldName: field.name,
                label: field.name,
                type: field.type,
                options: field.options || [],
                required: false,
                conditionalRules: null
            }]);
        }
    };

    return (
        <div>
            <label className="label">Select Fields</label>
            <div className="card">
                {fields.length === 0 ? (
                    <div className="text-muted">No supported fields found in this table</div>
                ) : (
                    fields.map(field => {
                        const isSelected = selected.some(s => s.airtableFieldId === field.id);
                        return (
                            <div key={field.id} className="checkbox-row">
                                <input 
                                    type="checkbox" 
                                    checked={isSelected}
                                    onChange={() => toggleField(field)}
                                    id={`field-${field.id}`}
                                />
                                <label htmlFor={`field-${field.id}`}>
                                    {field.name}
                                    <span className="text-muted" style={{ marginLeft: 8 }}>
                                        ({field.type})
                                    </span>
                                </label>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
