import { useState, useEffect } from 'react';
import api from '../api';

export default function BaseSelector({ onSelect }) {
    const [bases, setBases] = useState([]);
    const [tables, setTables] = useState([]);
    const [selectedBase, setSelectedBase] = useState('');
    const [selectedTable, setSelectedTable] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/api/airtable/bases')
            .then(res => setBases(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!selectedBase) {
            setTables([]);
            return;
        }

        setLoading(true);
        api.get(`/api/airtable/bases/${selectedBase}/tables`)
            .then(res => setTables(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [selectedBase]);

    const handleBaseChange = (e) => {
        setSelectedBase(e.target.value);
        setSelectedTable('');
    };

    const handleTableChange = (e) => {
        const tableId = e.target.value;
        setSelectedTable(tableId);
        
        if (tableId) {
            const table = tables.find(t => t.id === tableId);
            onSelect({
                baseId: selectedBase,
                tableId: tableId,
                tableName: table?.name || ''
            });
        }
    };

    if (loading && bases.length === 0) {
        return <div className="text-muted">Loading bases...</div>;
    }

    return (
        <div>
            <div className="form-group">
                <label className="label">Airtable Base</label>
                <select className="select" value={selectedBase} onChange={handleBaseChange}>
                    <option value="">Select a base</option>
                    {bases.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                </select>
            </div>

            {selectedBase && (
                <div className="form-group">
                    <label className="label">Table</label>
                    <select className="select" value={selectedTable} onChange={handleTableChange}>
                        <option value="">Select a table</option>
                        {tables.map(t => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                    </select>
                </div>
            )}
        </div>
    );
}
