import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    airtableId: {
        type: String,
        required: true,
        unique: true
    },
    email: String,
    accessToken: {
        type: String,
        required: true
    },
    refreshToken: String,
    tokenExpiry: Date,
    scopes: [String],
    loginAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

userSchema.methods.isTokenExpired = function() {
    if (!this.tokenExpiry) return true;
    return new Date() >= this.tokenExpiry;
};

export default mongoose.model('User', userSchema);
