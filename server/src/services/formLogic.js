const SUPPORTED_TYPES = [
    'singleLineText',
    'multilineText', 
    'singleSelect',
    'multipleSelects',
    'multipleAttachments'
];

export function isSupportedFieldType(type) {
    return SUPPORTED_TYPES.includes(type);
}

export function filterSupportedFields(fields) {
    return fields.filter(f => isSupportedFieldType(f.type));
}

export function shouldShowQuestion(rules, answersSoFar) {
    if (!rules || !rules.conditions || rules.conditions.length === 0) {
        return true;
    }

    const results = rules.conditions.map(cond => {
        const answer = answersSoFar[cond.questionKey];
        return evaluateCondition(cond, answer);
    });

    if (rules.logic === 'OR') {
        return results.some(r => r === true);
    }
    return results.every(r => r === true);
}

function evaluateCondition(condition, answer) {
    const { operator, value } = condition;

    if (answer === undefined || answer === null) {
        if (operator === 'notEquals') {
            return value !== undefined && value !== null && value !== '';
        }
        return false;
    }

    switch (operator) {
        case 'equals':
            if (Array.isArray(answer)) {
                return answer.includes(value);
            }
            return answer === value;

        case 'notEquals':
            if (Array.isArray(answer)) {
                return !answer.includes(value);
            }
            return answer !== value;

        case 'contains':
            if (Array.isArray(answer)) {
                return answer.some(a => String(a).toLowerCase().includes(String(value).toLowerCase()));
            }
            return String(answer).toLowerCase().includes(String(value).toLowerCase());

        default:
            return true;
    }
}

export function validateFormResponse(questions, answers) {
    const errors = [];

    for (const q of questions) {
        if (!shouldShowQuestion(q.conditionalRules, answers)) {
            continue;
        }

        const answer = answers[q.questionKey];

        if (q.required) {
            if (answer === undefined || answer === null || answer === '') {
                errors.push({ field: q.questionKey, message: `${q.label} is required` });
                continue;
            }
            if (Array.isArray(answer) && answer.length === 0) {
                errors.push({ field: q.questionKey, message: `${q.label} is required` });
                continue;
            }
        }

        if (answer === undefined || answer === null || answer === '') {
            continue;
        }

        if (q.type === 'singleSelect' && q.options && q.options.length > 0) {
            if (!q.options.includes(answer)) {
                errors.push({ field: q.questionKey, message: `Invalid option for ${q.label}` });
            }
        }

        if (q.type === 'multipleSelects' && q.options && q.options.length > 0) {
            if (!Array.isArray(answer)) {
                errors.push({ field: q.questionKey, message: `${q.label} should be an array` });
            } else {
                const invalid = answer.filter(a => !q.options.includes(a));
                if (invalid.length > 0) {
                    errors.push({ field: q.questionKey, message: `Invalid options for ${q.label}: ${invalid.join(', ')}` });
                }
            }
        }
    }

    return errors;
}

export function transformAnswersForAirtable(questions, answers) {
    const fields = {};

    for (const q of questions) {
        if (!shouldShowQuestion(q.conditionalRules, answers)) {
            continue;
        }

        const answer = answers[q.questionKey];
        if (answer === undefined || answer === null || answer === '') {
            continue;
        }

        const fieldName = q.airtableFieldName || q.questionKey;
        
        if (q.type === 'multipleAttachments' && Array.isArray(answer)) {
            fields[fieldName] = answer.map(url => ({ url }));
        } else {
            fields[fieldName] = answer;
        }
    }

    return fields;
}
