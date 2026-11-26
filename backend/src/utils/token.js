const jwt = require('jsonwebtoken');

function getSecret() {
    const secret = process.env.JWT_SECRET;

    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
        throw new Error('A strong JWT_SECRET is required');
    }

    return secret;
}

function generateToken(userId, sessionId, expiresIn = 3600) {

    if (
        userId === undefined ||
        userId === null ||
        !String(userId).trim()
    ) {
        throw new Error('User ID is required');
    }

    if (
        typeof sessionId !== 'string' ||
        !/^[a-f0-9]{64}$/.test(sessionId)
    ) {
        throw new Error('Valid session ID is required');
    }

    if (
        !Number.isInteger(expiresIn) ||
        expiresIn < 1 ||
        expiresIn > 3600
    ) {
        throw new Error('Invalid token lifetime');
    }

    return jwt.sign(
        {
            sid: sessionId
        },
        getSecret(),
        {
            subject: String(userId),
            algorithm: 'HS256',
            expiresIn,
            issuer: 'markethub',
            audience: 'markethub-api'
        }
    );
}

function verifyToken(token) {

    const decoded = jwt.verify(
        token,
        getSecret(),
        {
            algorithms: ['HS256'],
            issuer: 'markethub',
            audience: 'markethub-api'
        }
    );

    if (
        typeof decoded.sub !== 'string' ||
        !decoded.sub.trim() ||
        typeof decoded.sid !== 'string' ||
        !/^[a-f0-9]{64}$/.test(decoded.sid) ||
        !Number.isInteger(decoded.exp)
    ) {
        throw new Error('Invalid token claims');
    }

    return decoded;
}

module.exports = {
    generateToken,
    verifyToken
};