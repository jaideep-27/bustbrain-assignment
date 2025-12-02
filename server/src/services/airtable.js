import axios from 'axios';
import crypto from 'crypto';
import config from '../config/index.js';

const AIRTABLE_AUTH_URL = 'https://airtable.com/oauth2/v1/authorize';
const AIRTABLE_TOKEN_URL = 'https://airtable.com/oauth2/v1/token';
const AIRTABLE_API = 'https://api.airtable.com/v0';

export function generatePKCE() {
    const verifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    return { verifier, challenge };
}

export function buildAuthUrl(state, codeChallenge) {
    const params = new URLSearchParams({
        client_id: config.airtable.clientId,
        redirect_uri: config.airtable.redirectUri,
        response_type: 'code',
        scope: 'data.records:read data.records:write schema.bases:read webhook:manage',
        state: state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256'
    });
    return `${AIRTABLE_AUTH_URL}?${params.toString()}`;
}

export async function exchangeCodeForToken(code, codeVerifier) {
    const authHeader = Buffer.from(`${config.airtable.clientId}:${config.airtable.clientSecret}`).toString('base64');
    
    const resp = await axios.post(AIRTABLE_TOKEN_URL, new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: config.airtable.redirectUri,
        code_verifier: codeVerifier
    }), {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${authHeader}`
        }
    });
    return resp.data;
}

export async function refreshAccessToken(refreshToken) {
    const authHeader = Buffer.from(`${config.airtable.clientId}:${config.airtable.clientSecret}`).toString('base64');
    
    const resp = await axios.post(AIRTABLE_TOKEN_URL, new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
    }), {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${authHeader}`
        }
    });
    return resp.data;
}

export async function getUserInfo(accessToken) {
    const resp = await axios.get(`${AIRTABLE_API}/meta/whoami`, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });
    return resp.data;
}

export async function listBases(accessToken) {
    const resp = await axios.get(`${AIRTABLE_API}/meta/bases`, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });
    return resp.data.bases;
}

export async function getBaseSchema(accessToken, baseId) {
    const resp = await axios.get(`${AIRTABLE_API}/meta/bases/${baseId}/tables`, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });
    return resp.data.tables;
}

export async function createRecord(accessToken, baseId, tableId, fields) {
    const resp = await axios.post(`${AIRTABLE_API}/${baseId}/${tableId}`, {
        fields: fields,
        typecast: true
    }, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        }
    });
    return resp.data;
}

export async function getRecord(accessToken, baseId, tableId, recordId) {
    const resp = await axios.get(`${AIRTABLE_API}/${baseId}/${tableId}/${recordId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });
    return resp.data;
}

export async function createWebhook(accessToken, baseId, tableId, notificationUrl) {
    const resp = await axios.post(`${AIRTABLE_API}/bases/${baseId}/webhooks`, {
        notificationUrl: notificationUrl,
        specification: {
            options: {
                filters: {
                    dataTypes: ['tableData'],
                    recordChangeScope: tableId
                }
            }
        }
    }, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        }
    });
    return resp.data;
}

export async function listWebhookPayloads(accessToken, baseId, webhookId, cursor) {
    let url = `${AIRTABLE_API}/bases/${baseId}/webhooks/${webhookId}/payloads`;
    if (cursor) url += `?cursor=${cursor}`;
    
    const resp = await axios.get(url, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });
    return resp.data;
}

export async function deleteWebhook(accessToken, baseId, webhookId) {
    await axios.delete(`${AIRTABLE_API}/bases/${baseId}/webhooks/${webhookId}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
    });
}
