import mongoose from 'mongoose';

const conditionSchema = new mongoose.Schema({
    questionKey: String,
    operator: {
        type: String,
        enum: ['equals', 'notEquals', 'contains']
    },
    value: mongoose.Schema.Types.Mixed
}, { _id: false });

const conditionalRulesSchema = new mongoose.Schema({
    logic: {
        type: String,
        enum: ['AND', 'OR'],
        default: 'AND'
    },
    conditions: [conditionSchema]
}, { _id: false });

const questionSchema = new mongoose.Schema({
    questionKey: {
        type: String,
        required: true
    },
    airtableFieldId: String,
    airtableFieldName: String,
    label: String,
    type: {
        type: String,
        enum: ['singleLineText', 'multilineText', 'singleSelect', 'multipleSelects', 'multipleAttachments'],
        required: true
    },
    options: [String],
    required: {
        type: Boolean,
        default: false
    },
    conditionalRules: conditionalRulesSchema
}, { _id: false });

const formSchema = new mongoose.Schema({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    airtableBaseId: {
        type: String,
        required: true
    },
    airtableTableId: {
        type: String,
        required: true
    },
    airtableTableName: String,
    questions: [questionSchema],
    webhookId: String,
    published: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

export default mongoose.model('Form', formSchema);
