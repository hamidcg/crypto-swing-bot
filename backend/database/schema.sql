-- Database Schema for Crypto Swing Bot
-- ایجاد جداول اصلی

-- جدول ارزها
CREATE TABLE coins (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    coingecko_id VARCHAR(100) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- جدول سیگنال‌های روزانه
CREATE TABLE daily_signals (
    id SERIAL PRIMARY KEY,
    coin_id INTEGER REFERENCES coins(id),
    date DATE NOT NULL,
    price_usd DECIMAL(20,8),
    technical_score DECIMAL(5,2),
    fundamental_score DECIMAL(5,2),
    macro_score DECIMAL(5,2),
    final_score DECIMAL(5,2),
    analysis_summary TEXT,
    sent_to_telegram BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(coin_id, date)
);

-- جدول کاربران تلگرام
CREATE TABLE telegram_users (
    id SERIAL PRIMARY KEY,
    telegram_id BIGINT UNIQUE NOT NULL,
    username VARCHAR(100),
    first_name VARCHAR(100),
    is_subscribed BOOLEAN DEFAULT TRUE,
    last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ایجاد ایندکس‌ها برای بهبود کارایی
CREATE INDEX idx_daily_signals_date ON daily_signals(date);
CREATE INDEX idx_daily_signals_score ON daily_signals(final_score);
CREATE INDEX idx_telegram_users_subscribed ON telegram_users(is_subscribed);

-- ایجاد view برای تحلیل‌های آماده
CREATE VIEW signals_today AS
SELECT 
    c.symbol,
    c.name,
    ds.price_usd,
    ds.technical_score,
    ds.fundamental_score,
    ds.macro_score,
    ds.final_score,
    ds.analysis_summary
FROM daily_signals ds
JOIN coins c ON ds.coin_id = c.id
WHERE ds.date = CURRENT_DATE
ORDER BY ABS(ds.final_score) DESC;

-- درج ارزهای اولیه
INSERT INTO coins (symbol, name, coingecko_id) VALUES
('BTC', 'Bitcoin', 'bitcoin'),
('ETH', 'Ethereum', 'ethereum'),
('BNB', 'Binance Coin', 'binancecoin'),
('XRP', 'XRP', 'ripple'),
('ADA', 'Cardano', 'cardano'),
('SOL', 'Solana', 'solana'),
('DOGE', 'Dogecoin', 'dogecoin'),
('DOT', 'Polkadot', 'polkadot'),
('MATIC', 'Polygon', 'matic-network'),
('LTC', 'Litecoin', 'litecoin'),
('AVAX', 'Avalanche', 'avalanche-2'),
('LINK', 'Chainlink', 'chainlink'),
('UNI', 'Uniswap', 'uniswap'),
('ATOM', 'Cosmos', 'cosmos'),
('NEAR', 'NEAR Protocol', 'near'),
('ALGO', 'Algorand', 'algorand'),
('XTZ', 'Tezos', 'tezos'),
('FIL', 'Filecoin', 'filecoin'),
('VET', 'VeChain', 'vechain'),
('ICP', 'Internet Computer', 'internet-computer'),
('ETC', 'Ethereum Classic', 'ethereum-classic'),
('SAND', 'The Sandbox', 'the-sandbox'),
('MANA', 'Decentraland', 'decentraland'),
('AXS', 'Axie Infinity', 'axie-infinity'),
('FTM', 'Fantom', 'fantom');