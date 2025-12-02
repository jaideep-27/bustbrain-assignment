import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import config from '../config/index.js';
import User from '../models/User.js';
import { buildAuthUrl, exchangeCodeForToken, getUserInfo, generatePKCE } from '../services/airtable.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
const pendingStates = new Map();

router.get('/airtable', (req, res) => {
    const state = uuidv4();
    const { verifier, challenge } = generatePKCE();
    
    pendingStates.set(state, { codeVerifier: verifier, createdAt: Date.now() });
    
    setTimeout(() => pendingStates.delete(state), 10 * 60 * 1000);

    const url = buildAuthUrl(state, challenge);
    res.json({ url });
});

router.get('/airtable/callback', async (req, res) => {
    const { code, state, error } = req.query;

    if (error) {
        return res.redirect(`${config.clientUrl}/login?error=${encodeURIComponent(error)}`);
    }

    const pending = pendingStates.get(state);
    if (!pending) {
        return res.redirect(`${config.clientUrl}/login?error=invalid_state`);
    }

    pendingStates.delete(state);

    try {
        const tokens = await exchangeCodeForToken(code, pending.codeVerifier);
        const userInfo = await getUserInfo(tokens.access_token);

        let user = await User.findOne({ airtableId: userInfo.id });
        
        if (user) {
            user.accessToken = tokens.access_token;
            user.refreshToken = tokens.refresh_token;
            user.tokenExpiry = new Date(Date.now() + tokens.expires_in * 1000);
            user.scopes = tokens.scope ? tokens.scope.split(' ') : [];
            user.loginAt = new Date();
            await user.save();
        } else {
            user = await User.create({
                airtableId: userInfo.id,
                email: userInfo.email,
                accessToken: tokens.access_token,
                refreshToken: tokens.refresh_token,
                tokenExpiry: new Date(Date.now() + tokens.expires_in * 1000),
                scopes: tokens.scope ? tokens.scope.split(' ') : [],
                loginAt: new Date()
            });
        }

        const jwtToken = jwt.sign({ userId: user._id }, config.jwtSecret, { expiresIn: '7d' });
        res.redirect(`${config.clientUrl}/auth/callback?token=${jwtToken}`);
    } catch (err) {
        console.error('OAuth callback error:', err.response?.data || err.message);
        res.redirect(`${config.clientUrl}/login?error=oauth_failed`);
    }
});

router.get('/me', authMiddleware, (req, res) => {
    res.json({
        id: req.user._id,
        airtableId: req.user.airtableId,
        email: req.user.email,
        loginAt: req.user.loginAt
    });
});

router.post('/logout', authMiddleware, (req, res) => {
    res.json({ success: true });
});

export default router;
