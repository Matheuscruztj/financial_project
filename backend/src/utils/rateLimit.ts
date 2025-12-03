import rateLimit from 'express-rate-limit';

// Helper function to create rate limiters that are disabled in test environment
export const createRateLimiter = (options: {
  windowMs: number;
  max: number;
  message?: string | object;
  skipSuccessfulRequests?: boolean;
  keyGenerator?: (req: any) => string;
  handler?: (req: any, res: any) => void;
  standardHeaders?: boolean;
  legacyHeaders?: boolean;
}) => {
  // Disable rate limiting in test environment
  if (process.env.NODE_ENV === 'test' || process.env.DISABLE_RATE_LIMIT === 'true') {
    return (req: any, res: any, next: any) => next();
  }

  return rateLimit(options);
};

// Pre-configured rate limiters
export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: {
    extra: null,
    message: "Too many authentication attempts, please try again later.",
    messageId: "auth.rate_limit_exceeded",
    statusCode: 429,
    traceID: ""
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  message: {
    extra: null,
    message: "Too many registration attempts, please try again later.",
    messageId: "auth.registration_limit_exceeded",
    statusCode: 429,
    traceID: ""
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: 'Too many login attempts, please try again later.',
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    return `${req.ip}-${req.body.email || 'unknown'}`;
  },
  handler: (req, res) => {
    res.status(429).json({
      extra: null,
      message: 'Too many login attempts, please try again later.',
      messageId: 'auth.rate_limit_exceeded',
      statusCode: 429,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

export const accountCreateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: {
    message: 'Too many account creation attempts, please try again later.',
    statusCode: 429
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const globalLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});
