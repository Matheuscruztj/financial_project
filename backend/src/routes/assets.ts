import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import logger from '../config/logger';
import { createError } from '../middleware/errorHandler';

interface AuthRequest extends Request {
  user?: any;
}

const router = Router();

// Mock asset data for testing
const mockAssets = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    currentPrice: 150.00,
    change: 2.50,
    changePercent: 1.67
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    currentPrice: 2800.00,
    change: -15.00,
    changePercent: -0.53
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    currentPrice: 320.00,
    change: 5.00,
    changePercent: 1.59
  }
];

const mockWatchlist = new Map<string, any[]>();

// GET /api/assets - Get all assets
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    res.json(mockAssets);
  } catch (error) {
    logger.error('Error fetching assets:', error);
    res.status(500).json({
      extra: null,
      message: "Internal server error",
      messageId: "assets.fetch_error",
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// GET /api/assets/watchlist - Get user's watchlist
router.get('/watchlist', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user._id) {
      res.status(401).json({
        extra: null,
        message: "Access denied. No token provided.",
        messageId: "auth.no_token",
        statusCode: 401,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }
    const userId = req.user._id.toString();
    const watchlist = mockWatchlist.get(userId) || [];

    res.json(watchlist);
  } catch (error) {
    logger.error('Error fetching watchlist:', error);
    res.status(500).json({
      extra: null,
      message: "Internal server error",
      messageId: "assets.fetch_error",
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// GET /api/assets/:symbol - Get asset by symbol
router.get('/:symbol', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symbol } = req.params;
    const asset = mockAssets.find(a => a.symbol === symbol.toUpperCase());

    if (!asset) {
      res.status(404).json({
        extra: null,
        message: "Asset not found",
        messageId: "assets.not_found",
        statusCode: 404,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    res.json(asset);
  } catch (error) {
    logger.error('Error fetching asset:', error);
    res.status(500).json({
      extra: null,
      message: "Internal server error",
      messageId: "assets.fetch_error",
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// GET /api/assets/:symbol/price - Get asset price
router.get('/:symbol/price', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symbol } = req.params;
    const asset = mockAssets.find(a => a.symbol === symbol.toUpperCase());

    if (!asset) {
      res.status(404).json({
        extra: null,
        message: "Asset not found",
        messageId: "assets.not_found",
        statusCode: 404,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    res.json({
      symbol: asset.symbol,
      price: asset.currentPrice
    });
  } catch (error) {
    logger.error('Error fetching asset price:', error);
    res.status(500).json({
      extra: null,
      message: "Internal server error",
      messageId: "assets.fetch_error",
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// GET /api/assets/:symbol/history - Get asset price history
router.get('/:symbol/history', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symbol } = req.params;
    const { startDate, endDate } = req.query;

    const asset = mockAssets.find(a => a.symbol === symbol.toUpperCase());

    if (!asset) {
      res.status(404).json({
        extra: null,
        message: "Asset not found",
        messageId: "assets.not_found",
        statusCode: 404,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    // Mock historical data
    const history = [];
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      history.push({
        date: new Date(d),
        price: asset.currentPrice + (Math.random() - 0.5) * 10
      });
    }

    res.json(history);
  } catch (error) {
    logger.error('Error fetching asset history:', error);
    res.status(500).json({
      extra: null,
      message: "Internal server error",
      messageId: "assets.fetch_error",
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// POST /api/assets/watch - Add asset to watchlist
router.post('/watch', [
  body('symbol')
    .trim()
    .isLength({ min: 1, max: 10 })
    .withMessage('Symbol is required and must be less than 10 characters'),
  body('targetPrice')
    .isFloat({ min: 0 })
    .withMessage('Target price must be a positive number')
], async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        extra: errors.array(),
        message: "Validation failed",
        messageId: "assets.validation_error",
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const { symbol, targetPrice } = req.body;
    const userId = req.user._id.toString();

    // Check if asset exists
    const asset = mockAssets.find(a => a.symbol === symbol.toUpperCase());
    if (!asset) {
      res.status(400).json({
        extra: null,
        message: "Invalid asset symbol",
        messageId: "assets.invalid_symbol",
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    // Add to watchlist
    if (!mockWatchlist.has(userId)) {
      mockWatchlist.set(userId, []);
    }

    const watchlist = mockWatchlist.get(userId)!;
    const watchItem = {
      _id: Math.random().toString(36).substr(2, 9),
      symbol: symbol.toUpperCase(),
      targetPrice,
      createdAt: new Date()
    };

    watchlist.push(watchItem);

    res.status(201).json(watchItem);
  } catch (error) {
    logger.error('Error adding to watchlist:', error);
    res.status(500).json({
      extra: null,
      message: "Internal server error",
      messageId: "assets.watch_error",
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// DELETE /api/assets/watch/:symbol - Remove asset from watchlist
router.delete('/watch/:symbol', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { symbol } = req.params;
    const userId = req.user._id.toString();

    const watchlist = mockWatchlist.get(userId) || [];
    const index = watchlist.findIndex(item => item.symbol === symbol.toUpperCase());

    if (index === -1) {
      res.status(404).json({
        extra: null,
        message: "Watchlist item not found",
        messageId: "assets.watchlist_item_not_found",
        statusCode: 404,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    watchlist.splice(index, 1);
    res.json({ message: "Asset removed from watchlist" });
  } catch (error) {
    logger.error('Error removing from watchlist:', error);
    res.status(500).json({
      extra: null,
      message: "Internal server error",
      messageId: "assets.watch_error",
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

export default router; 