import mongoose from 'mongoose';

const responseSchema = new mongoose.Schema({
    form: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Form',
        required: true
    },
    airtableRecordId: String,
    answers: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    status: {
        type: String,
        enum: ['submitted', 'synced', 'updated', 'deletedInAirtable'],
        default: 'submitted'
    },
    submittedAt: {
        type: Date,
        default: Date.now
    },
    syncedAt: Date
}, { timestamps: true });

responseSchema.index({ form: 1, airtableRecordId: 1 });

export default mongoose.model('Response', responseSchema);
