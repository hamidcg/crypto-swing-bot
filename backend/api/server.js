/**
 * API Server برای Crypto Swing Bot
 * Express.js + PostgreSQL
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Pool } = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 5000;

// Database connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/crypto_swing',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = require('express-rate-limit')({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً بعداً تلاش کنید.'
});
app.use('/api/', limiter);

/**
 * Health Check Endpoint
 */
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        service: 'crypto-swing-api'
    });
});

/**
 * API Summary
 */
app.get('/api', (req, res) => {
    res.json({
        name: 'Crypto Swing Bot API',
        version: '1.0.0',
        description: 'API for cryptocurrency swing analysis',
        endpoints: {
            health: '/api/health',
            signals: '/api/signals',
            signalsToday: '/api/signals/today',
            coins: '/api/coins',
            stats: '/api/stats'
        }
    });
});

/**
 * دریافت تمام سیگنال‌ها
 */
app.get('/api/signals', async (req, res) => {
    try {
        const { limit = 20, offset = 0, sort = 'date_desc' } = req.query;
        
        let orderBy = 'ORDER BY ds.date DESC, ABS(ds.final_score) DESC';
        if (sort === 'score_desc') orderBy = 'ORDER BY ABS(ds.final_score) DESC, ds.date DESC';
        if (sort === 'score_asc') orderBy = 'ORDER BY ABS(ds.final_score) ASC, ds.date DESC';
        
        const result = await pool.query(`
            SELECT 
                ds.id,
                ds.date,
                ds.price_usd,
                ds.technical_score,
                ds.fundamental_score,
                ds.macro_score,
                ds.final_score,
                ds.analysis_summary,
                c.symbol,
                c.name
            FROM daily_signals ds
            JOIN coins c ON ds.coin_id = c.id
            ${orderBy}
            LIMIT $1 OFFSET $2
        `, [limit, offset]);
        
        res.json({
            signals: result.rows,
            total: result.rowCount,
            limit: parseInt(limit),
            offset: parseInt(offset)
        });
        
    } catch (error) {
        console.error('خطا در دریافت سیگنال‌ها:', error);
        res.status(500).json({ 
            error: 'خطای داخلی سرور',
            message: 'دریافت سیگنال‌ها انجام نشد'
        });
    }
});

/**
 * سیگنال‌های امروز
 */
app.get('/api/signals/today', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                ds.id,
                ds.date,
                ds.price_usd,
                ds.technical_score,
                ds.fundamental_score,
                ds.macro_score,
                ds.final_score,
                ds.analysis_summary,
                c.symbol,
                c.name
            FROM daily_signals ds
            JOIN coins c ON ds.coin_id = c.id
            WHERE ds.date = CURRENT_DATE
            ORDER BY ABS(ds.final_score) DESC
        `);
        
        res.json({
            date: new Date().toISOString().split('T')[0],
            signals: result.rows,
            total: result.rowCount
        });
        
    } catch (error) {
        console.error('خطا در دریافت سیگنال‌های امروز:', error);
        res.status(500).json({ 
            error: 'خطای داخلی سرور',
            message: 'دریافت سیگنال‌های امروز انجام نشد'
        });
    }
});

/**
 * سیگنال‌های قوی امروز
 */
app.get('/api/signals/strong', async (req, res) => {
    try {
        const { threshold = 1.6, limit = 10 } = req.query;
        
        const result = await pool.query(`
            SELECT 
                ds.id,
                ds.date,
                ds.price_usd,
                ds.technical_score,
                ds.fundamental_score,
                ds.macro_score,
                ds.final_score,
                ds.analysis_summary,
                c.symbol,
                c.name,
                CASE 
                    WHEN ds.final_score > $1 THEN 'bullish'
                    WHEN ds.final_score < -$1 THEN 'bearish'
                    ELSE 'neutral'
                END as signal_type
            FROM daily_signals ds
            JOIN coins c ON ds.coin_id = c.id
            WHERE ds.date = CURRENT_DATE
              AND ABS(ds.final_score) >= $1
            ORDER BY ABS(ds.final_score) DESC
            LIMIT $2
        `, [threshold, limit]);
        
        // تفکیک سیگنال‌ها
        const signals = {
            bullish: result.rows.filter(s => s.signal_type === 'bullish'),
            bearish: result.rows.filter(s => s.signal_type === 'bearish'),
            all: result.rows
        };
        
        res.json({
            date: new Date().toISOString().split('T')[0],
            threshold: parseFloat(threshold),
            signals,
            total: result.rowCount
        });
        
    } catch (error) {
        console.error('خطا در دریافت سیگنال‌های قوی:', error);
        res.status(500).json({ 
            error: 'خطای داخلی سرور',
            message: 'دریافت سیگنال‌های قوی انجام نشد'
        });
    }
});

/**
 * لیست ارزها
 */
app.get('/api/coins', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, symbol, name, coingecko_id, created_at
            FROM coins
            ORDER BY symbol
        `);
        
        res.json({
            coins: result.rows,
            total: result.rowCount
        });
        
    } catch (error) {
        console.error('خطا در دریافت ارزها:', error);
        res.status(500).json({ 
            error: 'خطای داخلی سرور',
            message: 'دریافت لیست ارزها انجام نشد'
        });
    }
});

/**
 * آمار کلی
 */
app.get('/api/stats', async (req, res) => {
    try {
        // آمار کلی
        const statsResult = await pool.query(`
            SELECT 
                COUNT(*) as total_signals,
                COUNT(CASE WHEN final_score > 1.6 THEN 1 END) as bullish_signals,
                COUNT(CASE WHEN final_score < -1.6 THEN 1 END) as bearish_signals,
                AVG(final_score) as avg_score,
                MAX(final_score) as max_score,
                MIN(final_score) as min_score
            FROM daily_signals
            WHERE date = CURRENT_DATE
        `);
        
        // آمار هفتگی
        const weeklyResult = await pool.query(`
            SELECT 
                DATE(date) as analysis_date,
                COUNT(*) as signals_count,
                COUNT(CASE WHEN final_score > 1.6 THEN 1 END) as bullish_count,
                COUNT(CASE WHEN final_score < -1.6 THEN 1 END) as bearish_count
            FROM daily_signals
            WHERE date >= CURRENT_DATE - INTERVAL '7 days'
            GROUP BY DATE(date)
            ORDER BY analysis_date DESC
        `);
        
        // بهترین عملکرد
        const topResult = await pool.query(`
            SELECT 
                c.symbol,
                c.name,
                COUNT(*) as analysis_count,
                AVG(final_score) as avg_score
            FROM daily_signals ds
            JOIN coins c ON ds.coin_id = c.id
            WHERE date >= CURRENT_DATE - INTERVAL '7 days'
            GROUP BY c.id, c.symbol, c.name
            ORDER BY AVG(ABS(final_score)) DESC
            LIMIT 5
        `);
        
        res.json({
            today: statsResult.rows[0] || {},
            weekly: weeklyResult.rows,
            top_performers: topResult.rows,
            generated_at: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('خطا در دریافت آمار:', error);
        res.status(500).json({ 
            error: 'خطای داخلی سرور',
            message: 'دریافت آمار انجام نشد'
        });
    }
});

/**
 * تحلیل تک ارز
 */
app.get('/api/coin/:symbol', async (req, res) => {
    try {
        const { symbol } = req.params;
        const { days = 7 } = req.query;
        
        // اطلاعات ارز
        const coinResult = await pool.query(`
            SELECT id, symbol, name, coingecko_id
            FROM coins
            WHERE symbol = $1
        `, [symbol.toUpperCase()]);
        
        if (coinResult.rowCount === 0) {
            return res.status(404).json({ 
                error: 'ارز یافت نشد',
                message: `ارز ${symbol} در دیتابیس موجود نیست`
            });
        }
        
        const coin = coinResult.rows[0];
        
        // تحلیل‌های تاریخی
        const analysisResult = await pool.query(`
            SELECT 
                id,
                date,
                price_usd,
                technical_score,
                fundamental_score,
                macro_score,
                final_score,
                analysis_summary
            FROM daily_signals
            WHERE coin_id = $1
              AND date >= CURRENT_DATE - INTERVAL '${days} days'
            ORDER BY date DESC
        `, [coin.id]);
        
        res.json({
            coin,
            history: analysisResult.rows,
            total_analyses: analysisResult.rowCount,
            period_days: parseInt(days)
        });
        
    } catch (error) {
        console.error('خطا در دریافت تحلیل ارز:', error);
        res.status(500).json({ 
            error: 'خطای داخلی سرور',
            message: 'دریافت تحلیل ارز انجام نشد'
        });
    }
});

/**
 * نمایش راهنمای API در صفحه اصلی
 */
app.get('/', (req, res) => {
    res.json({
        name: 'Crypto Swing Bot API',
        version: '1.0.0',
        description: 'API جامع برای تحلیل سوئینگ ارزهای دیجیتال',
        endpoints: {
            'GET /api': 'نمایش همه endpoints',
            'GET /api/health': 'بررسی سلامت API',
            'GET /api/signals': 'لیست تمام سیگنال‌ها',
            'GET /api/signals/today': 'سیگنال‌های امروز',
            'GET /api/signals/strong': 'سیگنال‌های قوی امروز',
            'GET /api/coins': 'لیست ارزها',
            'GET /api/stats': 'آمار کلی',
            'GET /api/coin/:symbol': 'تحلیل تک ارز'
        },
        status: '🟢 Online',
        timestamp: new Date().toISOString()
    });
});

/**
 * Error handling
 */
app.use((err, req, res, next) => {
    console.error('خطای API:', err);
    res.status(500).json({
        error: 'خطای داخلی سرور',
        message: 'درخواست شما پردازش نشد'
    });
});

/**
 * 404 handler
 */
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Endpoint یافت نشد',
        message: `مسیر ${req.originalUrl} موجود نیست`,
        available_endpoints: [
            '/api', '/api/health', '/api/signals', 
            '/api/signals/today', '/api/coins', '/api/stats'
        ]
    });
});

/**
 * Database connection test
 */
async function testConnection() {
    try {
        await pool.query('SELECT 1');
        console.log('✅ Database connection: OK');
    } catch (error) {
        console.error('❌ Database connection failed:', error);
    }
}

/**
 * Server start
 */
async function startServer() {
    try {
        // Test database connection
        await testConnection();
        
        app.listen(PORT, () => {
            console.log(`🚀 Crypto Swing API Server running on port ${PORT}`);
            console.log(`🌐 API URL: http://localhost:${PORT}/api`);
            console.log(`📊 Health Check: http://localhost:${PORT}/api/health`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Start the server
if (require.main === module) {
    startServer();
}

module.exports = app;