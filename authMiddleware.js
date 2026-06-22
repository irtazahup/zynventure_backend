const jwt = require('jsonwebtoken');
const JWT_SECRET = 'your_super_secret_shopify_key'; // In production, move this to an environment variable

module.exports = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    
    // Check if the Authorization header exists and follows the 'Bearer <token>' pattern
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        // Verify token accuracy
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded; // Attach decoded user payload (userId) to the request object
        next(); // Pass control to the next route handler
    } catch (error) {
        return res.status(400).json({ error: 'Invalid or expired authorization token.' });
    }
};