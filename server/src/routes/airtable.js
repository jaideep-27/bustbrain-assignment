import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { listBases, getBaseSchema } from '../services/airtable.js';
import { filterSupportedFields } from '../services/formLogic.js';
import config from '../config/index.js';

const router = Router();

function getToken(user) {
    return config.airtable.pat || user.accessToken;
}

router.get('/bases', authMiddleware, async (req, res) => {
    try {
        const bases = await listBases(getToken(req.user));
        res.json(bases);
    } catch (err) {
        console.error('List bases error:', err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to fetch bases' });
    }
});

router.get('/bases/:baseId/tables', authMiddleware, async (req, res) => {
    try {
        const tables = await getBaseSchema(getToken(req.user), req.params.baseId);
        res.json(tables.map(t => ({
            id: t.id,
            name: t.name,
            description: t.description
        })));
    } catch (err) {
        console.error('Get tables error:', err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to fetch tables' });
    }
});

router.get('/bases/:baseId/tables/:tableId/fields', authMiddleware, async (req, res) => {
    try {
        const tables = await getBaseSchema(getToken(req.user), req.params.baseId);
        const table = tables.find(t => t.id === req.params.tableId);
        
        if (!table) {
            return res.status(404).json({ error: 'Table not found' });
        }

        const supported = filterSupportedFields(table.fields);
        
        const fields = supported.map(f => ({
            id: f.id,
            name: f.name,
            type: f.type,
            options: f.options?.choices?.map(c => c.name) || []
        }));

        res.json(fields);
    } catch (err) {
        console.error('Get fields error:', err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to fetch fields' });
    }
});

export default router;
