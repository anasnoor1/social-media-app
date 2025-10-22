const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'mysecretkeybro';


const emailValidation = (req, res, next) => {
  const { email } = req.body;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email || !emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing email address',
    });
  }

  next();
};


const validatePassword = (req, res, next) => {
  const { password } = req.body;
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,14}$/;

  if (!password || !passwordRegex.test(password)) {
    return res.status(400).json({
      success: false,
      message: 'Password must be 8–14 chars, include letters, numbers, and one special character',
    });
  }

  next();
};


const authMiddleware = (req, res, next) => {
  try {
    
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Missing or invalid Authorization header. Format: Bearer <token>',
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const payload = jwt.verify(token, JWT_SECRET);

    // Extract user ID (sub is standard JWT claim)
    req.userId = payload.sub || payload.id || payload._id;
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token payload: missing user identification',
      });
    }

    console.log('✅ Authenticated userId:', req.userId);
    next();
  } catch (err) {
    console.error('JWT Authentication Error:', err);

    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token has expired',
        code: 'TOKEN_EXPIRED',
        expiredAt: err.expiredAt,
      });
    }

    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token',
        code: 'INVALID_TOKEN',
        error: err.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error during authentication',
      error: err.message,
    });
  }
};

module.exports = {
  emailValidation,
  validatePassword,
  authMiddleware,
};
