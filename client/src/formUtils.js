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

export function validateRequired(questions, answers) {
    const errors = {};

    for (const q of questions) {
        if (!shouldShowQuestion(q.conditionalRules, answers)) {
            continue;
        }

        if (!q.required) continue;

        const answer = answers[q.questionKey];
        
        if (answer === undefined || answer === null || answer === '') {
            errors[q.questionKey] = `${q.label} is required`;
            continue;
        }

        if (Array.isArray(answer) && answer.length === 0) {
            errors[q.questionKey] = `${q.label} is required`;
        }
    }

    return errors;
}
