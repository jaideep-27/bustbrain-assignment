import { Router } from 'express';
import Form from '../models/Form.js';
import Response from '../models/Response.js';
import User from '../models/User.js';
import { listWebhookPayloads, getRecord } from '../services/airtable.js';

const router = Router();

const webhookCursors = new Map();

router.post('/airtable', async (req, res) => {
    res.status(200).send();

    try {
        const { base, webhook } = req.body;
        
        if (!base || !webhook) {
            return;
        }

        const form = await Form.findOne({ 
            airtableBaseId: base.id, 
            webhookId: webhook.id 
        }).populate('owner');

        if (!form) {
            return;
        }

        await processWebhookPayloads(form);
    } catch (err) {
        console.error('Webhook processing error:', err);
    }
});

async function processWebhookPayloads(form) {
    const cursorKey = `${form.airtableBaseId}:${form.webhookId}`;
    let cursor = webhookCursors.get(cursorKey);

    try {
        const payloads = await listWebhookPayloads(
            form.owner.accessToken,
            form.airtableBaseId,
            form.webhookId,
            cursor
        );

        for (const payload of payloads.payloads || []) {
            await handlePayload(form, payload);
        }

        if (payloads.cursor) {
            webhookCursors.set(cursorKey, payloads.cursor);
        }

        if (payloads.mightHaveMore) {
            await processWebhookPayloads(form);
        }
    } catch (err) {
        console.error('Fetch payloads error:', err.response?.data || err.message);
    }
}

async function handlePayload(form, payload) {
    const changes = payload.changedTablesById?.[form.airtableTableId];
    if (!changes) return;

    if (changes.changedRecordsById) {
        for (const [recordId, change] of Object.entries(changes.changedRecordsById)) {
            const response = await Response.findOne({
                form: form._id,
                airtableRecordId: recordId
            });

            if (!response) continue;

            if (change.current?.cellValuesByFieldId) {
                try {
                    const record = await getRecord(
                        form.owner.accessToken,
                        form.airtableBaseId,
                        form.airtableTableId,
                        recordId
                    );

                    const updatedAnswers = {};
                    for (const q of form.questions) {
                        const fieldName = q.airtableFieldName;
                        if (record.fields[fieldName] !== undefined) {
                            updatedAnswers[q.questionKey] = record.fields[fieldName];
                        }
                    }

                    response.answers = { ...response.answers, ...updatedAnswers };
                    response.status = 'updated';
                    response.syncedAt = new Date();
                    await response.save();
                } catch (err) {
                    console.error('Update record error:', err.message);
                }
            }
        }
    }

    if (changes.destroyedRecordIds) {
        for (const recordId of changes.destroyedRecordIds) {
            await Response.updateOne(
                { form: form._id, airtableRecordId: recordId },
                { status: 'deletedInAirtable', syncedAt: new Date() }
            );
        }
    }
}

export default router;
