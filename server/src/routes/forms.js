import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import Form from '../models/Form.js';
import Response from '../models/Response.js';
import { authMiddleware } from '../middleware/auth.js';
import { createRecord, createWebhook, deleteWebhook } from '../services/airtable.js';
import { validateFormResponse, transformAnswersForAirtable, isSupportedFieldType } from '../services/formLogic.js';
import config from '../config/index.js';

const router = Router();

function getToken(user) {
    return config.airtable.pat || user.accessToken;
}

router.get('/', authMiddleware, async (req, res) => {
    try {
        const forms = await Form.find({ owner: req.user._id }).sort({ createdAt: -1 });
        res.json(forms);
    } catch (err) {
        console.error('List forms error:', err);
        res.status(500).json({ error: 'Failed to fetch forms' });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        const { title, airtableBaseId, airtableTableId, airtableTableName, questions } = req.body;

        if (!title || !airtableBaseId || !airtableTableId || !questions) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const processedQuestions = [];
        for (const q of questions) {
            if (!isSupportedFieldType(q.type)) {
                continue;
            }

            processedQuestions.push({
                questionKey: q.questionKey || uuidv4(),
                airtableFieldId: q.airtableFieldId,
                airtableFieldName: q.airtableFieldName,
                label: q.label || q.airtableFieldName,
                type: q.type,
                options: q.options || [],
                required: q.required || false,
                conditionalRules: q.conditionalRules || null
            });
        }

        const form = await Form.create({
            owner: req.user._id,
            title,
            airtableBaseId,
            airtableTableId,
            airtableTableName,
            questions: processedQuestions
        });

        res.status(201).json(form);
    } catch (err) {
        console.error('Create form error:', err);
        res.status(500).json({ error: 'Failed to create form' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const form = await Form.findById(req.params.id);
        if (!form) {
            return res.status(404).json({ error: 'Form not found' });
        }
        res.json(form);
    } catch (err) {
        console.error('Get form error:', err);
        res.status(500).json({ error: 'Failed to fetch form' });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const form = await Form.findOne({ _id: req.params.id, owner: req.user._id });
        if (!form) {
            return res.status(404).json({ error: 'Form not found' });
        }

        const { title, questions, published } = req.body;

        if (title) form.title = title;
        if (published !== undefined) form.published = published;

        if (questions) {
            const processedQuestions = [];
            for (const q of questions) {
                if (!isSupportedFieldType(q.type)) {
                    continue;
                }
                processedQuestions.push({
                    questionKey: q.questionKey || uuidv4(),
                    airtableFieldId: q.airtableFieldId,
                    airtableFieldName: q.airtableFieldName,
                    label: q.label || q.airtableFieldName,
                    type: q.type,
                    options: q.options || [],
                    required: q.required || false,
                    conditionalRules: q.conditionalRules || null
                });
            }
            form.questions = processedQuestions;
        }

        await form.save();
        res.json(form);
    } catch (err) {
        console.error('Update form error:', err);
        res.status(500).json({ error: 'Failed to update form' });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const form = await Form.findOne({ _id: req.params.id, owner: req.user._id });
        if (!form) {
            return res.status(404).json({ error: 'Form not found' });
        }

        if (form.webhookId) {
            try {
                await deleteWebhook(getToken(req.user), form.airtableBaseId, form.webhookId);
            } catch (e) {
            }
        }

        await Form.deleteOne({ _id: form._id });
        res.json({ success: true });
    } catch (err) {
        console.error('Delete form error:', err);
        res.status(500).json({ error: 'Failed to delete form' });
    }
});

router.post('/:id/webhook', authMiddleware, async (req, res) => {
    try {
        const form = await Form.findOne({ _id: req.params.id, owner: req.user._id });
        if (!form) {
            return res.status(404).json({ error: 'Form not found' });
        }

        const webhookUrl = `${req.protocol}://${req.get('host')}/api/webhooks/airtable`;
        
        const webhook = await createWebhook(
            getToken(req.user),
            form.airtableBaseId,
            form.airtableTableId,
            webhookUrl
        );

        form.webhookId = webhook.id;
        await form.save();

        res.json({ webhookId: webhook.id, macSecretBase64: webhook.macSecretBase64 });
    } catch (err) {
        console.error('Create webhook error:', err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to create webhook' });
    }
});

router.post('/:id/submit', async (req, res) => {
    try {
        const form = await Form.findById(req.params.id).populate('owner');
        if (!form) {
            return res.status(404).json({ error: 'Form not found' });
        }

        const { answers } = req.body;
        if (!answers) {
            return res.status(400).json({ error: 'Answers required' });
        }

        const errors = validateFormResponse(form.questions, answers);
        if (errors.length > 0) {
            return res.status(400).json({ errors });
        }

        const airtableFields = transformAnswersForAirtable(form.questions, answers);
        
        let airtableRecordId = null;
        try {
            const token = config.airtable.pat || form.owner?.accessToken;
            const record = await createRecord(
                token,
                form.airtableBaseId,
                form.airtableTableId,
                airtableFields
            );
            airtableRecordId = record.id;
        } catch (airtableErr) {
            console.error('Airtable create record error:', airtableErr.response?.data || airtableErr.message);
        }

        const response = await Response.create({
            form: form._id,
            airtableRecordId,
            answers,
            status: airtableRecordId ? 'synced' : 'submitted',
            syncedAt: airtableRecordId ? new Date() : null
        });

        res.status(201).json({
            id: response._id,
            airtableRecordId,
            status: response.status
        });
    } catch (err) {
        console.error('Submit form error:', err);
        res.status(500).json({ error: 'Failed to submit form' });
    }
});

router.get('/:id/responses', authMiddleware, async (req, res) => {
    try {
        const form = await Form.findOne({ _id: req.params.id, owner: req.user._id });
        if (!form) {
            return res.status(404).json({ error: 'Form not found' });
        }

        const responses = await Response.find({ form: form._id }).sort({ createdAt: -1 });
        
        const formatted = responses.map(r => ({
            id: r._id,
            airtableRecordId: r.airtableRecordId,
            status: r.status,
            answersPreview: Object.entries(r.answers).slice(0, 3).map(([k, v]) => {
                const val = Array.isArray(v) ? v.join(', ') : String(v);
                return `${k}: ${val.substring(0, 50)}`;
            }).join(' | '),
            submittedAt: r.submittedAt,
            createdAt: r.createdAt
        }));

        res.json(formatted);
    } catch (err) {
        console.error('Get responses error:', err);
        res.status(500).json({ error: 'Failed to fetch responses' });
    }
});

export default router;
