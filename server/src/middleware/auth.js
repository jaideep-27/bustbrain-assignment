import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import User from '../models/User.js';
import { refreshAccessToken } from '../services/airtable.js';

export async function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    try {
        const decoded = jwt.verify(token, config.jwtSecret);
        const user = await User.findById(decoded.userId);
        
        if (!user) {
            return res.status(401).json({ error: 'User not found' });
        }

        if (user.isTokenExpired() && user.refreshToken) {
            try {
                const tokens = await refreshAccessToken(user.refreshToken);
                user.accessToken = tokens.access_token;
                user.refreshToken = tokens.refresh_token || user.refreshToken;
                user.tokenExpiry = new Date(Date.now() + tokens.expires_in * 1000);
                await user.save();
            } catch (refreshErr) {
                return res.status(401).json({ error: 'Token expired, please login again' });
            }
        }

        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid token' });
    }
}
