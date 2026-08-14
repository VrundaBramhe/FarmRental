const jwt = require('jsonwebtoken');

/**
 * Middleware to verify JWT token from Authorization header.
 * Populates req.user with { id, name, phone } from the token payload.
 */
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: 'Access Denied. Please log in.' });
    }

    if (!process.env.JWT_SECRET) {
        console.error('FATAL: JWT_SECRET is not defined in environment variables.');
        return res.status(500).json({ success: false, message: 'Server configuration error.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).json({ success: false, message: 'Invalid or expired session.' });
        }
        req.user = decoded;
        next();
    });
};

module.exports = authenticateToken;
