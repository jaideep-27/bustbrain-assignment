import dotenv from 'dotenv';
dotenv.config();

export default {
    port: process.env.PORT || 5000,
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET,
    airtable: {
        clientId: process.env.AIRTABLE_CLIENT_ID,
        clientSecret: process.env.AIRTABLE_CLIENT_SECRET,
        redirectUri: process.env.AIRTABLE_REDIRECT_URI,
        pat: process.env.AIRTABLE_PAT
    },
    clientUrl: process.env.CLIENT_URL,
    webhookSecret: process.env.WEBHOOK_SECRET
};
