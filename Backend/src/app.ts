import express from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import routes from './infra/web/express/routes/index';
import { authUser } from '../userAuthMiddleware';
import authToken from '../authMiddleware';
import { authenticatedRateLimit, configureRateLimiting } from './rateLimit/middleware';
import { saveAdminProfilePhoto } from './infra/web/express/controllers/profilePhoto.controller';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
configureRateLimiting(app);

const allowedOrigins = new Set([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    ...(process.env.FRONTEND_URL || '')
        .split(',')
        .map(origin => origin.trim().replace(/\/+$/, ''))
        .filter(Boolean),
]);

app.use((req, res, next) => {
    const origin = req.headers.origin?.replace(/\/+$/, '');
    if (origin && allowedOrigins.has(origin)) {
        res.header('Access-Control-Allow-Origin', origin);
        res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.header('Access-Control-Allow-Credentials', 'true');
        res.header('Vary', 'Origin');
    }

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }
    next();
});

// Base64 adds roughly 1/3 to the size: five 10 MB photos plus JSON metadata.
app.use('/offer/:id/editor', authUser, express.json({ limit: '70mb' }));
app.use('/offer/editor', authUser, express.json({ limit: '70mb' }));
app.use('/users/reports', authUser, express.json({ limit: '6mb' }));
app.use('/users/me/photo', authUser, express.json({ limit: '14mb' }));
app.put('/admin/me/photo', authToken, authenticatedRateLimit, express.json({ limit: '14mb' }), saveAdminProfilePhoto);
app.use(express.json());

app.use((req, _res, next) => {
    const cookieHeader = req.headers.cookie || '';
    (req as typeof req & { cookies: Record<string, string> }).cookies = Object.fromEntries(
        cookieHeader.split(';').filter(Boolean).map(cookie => {
            const separator = cookie.indexOf('=');
            return [cookie.slice(0, separator).trim(), decodeURIComponent(cookie.slice(separator + 1).trim())];
        })
    );
    next();
});

app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.use(routes);

export default app;
