const {
    verifyToken
} = require('../utils/token');

const {
    SessionError
} = require('../services/session.service');

async function authenticate(req, res, next) {

    const authHeader = req.headers.authorization;

    if (typeof authHeader !== 'string') {
        return res.status(401).json({
            message: 'Authentication required'
        });
    }

    const match = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return res.status(401).json({
            message: 'Invalid authorization format'
        });
    }

    let decoded;

    try {

        decoded = verifyToken(match[1]);

    } catch (error) {

        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }

    try {

        const sessionService =
            req.app.locals.sessionService;

        if (
            !sessionService ||
            typeof sessionService.validateSession !== 'function'
        ) {
            throw new Error('Session service unavailable');
        }

        await sessionService.validateSession(
            decoded.sid,
            decoded.sub
        );

        req.user = {
            id: decoded.sub,
            sessionId: decoded.sid
        };

        return next();

    } catch (error) {

        if (error instanceof SessionError) {

            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        console.error('Session verification failed');

        return res.status(503).json({
            message: 'Authentication service unavailable'
        });
    }
}

module.exports = {
    authenticate
};