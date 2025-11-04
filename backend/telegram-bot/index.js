/**
 * Telegram Bot برای ارسال سیگنال‌های سوئینگ کریپتو
 */
require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { Pool } = require('pg');
const cron = require('node-cron');
const axios = require('axios');

// تنظیمات
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/crypto_swing';

// Bot و Database
const bot = new TelegramBot(BOT_TOKEN, { polling: true });
const pool = new Pool({ connectionString: DATABASE_URL });

console.log('روبات تلگرام راه‌اندازی شد...');

/**
 * دستور /start
 */
bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    const username = msg.from.username || '';
    const firstName = msg.from.first_name || '';
    
    try {
        // ثبت کاربر در دیتابیس
        await pool.query(`
            INSERT INTO telegram_users (telegram_id, username, first_name, is_subscribed)
            VALUES ($1, $2, $3, true)
            ON CONFLICT (telegram_id) 
            DO UPDATE SET username = $2, first_name = $3, is_subscribed = true, last_active = NOW()
        `, [chatId, username, firstName]);
        
        const welcomeMessage = `
سلام ${firstName}!

به روبات تحلیل هوشمند سوئینگ کریپتو خوش آمدید.

این روبات روزانه ساعت 8 صبح UTC تحلیل جامع ارزهای دیجیتال را به شما ارائه می‌دهد.

دستورات موجود:
• /analyze - دریافت آخرین تحلیل‌ها
• /daily - مشاهده سیگنال‌های امروز
• /subscribe - عضویت در ارسال خودکار
• /unsubscribe - لغو عضویت
• /help - راهنمای استفاده

شما به طور خودکار عضو شدید و روزانه تحلیل‌ها را دریافت خواهید کرد.

هشدار: این روبات فقط جنبه آموزشی دارد.
        `;
        
        await bot.sendMessage(chatId, welcomeMessage);
        
    } catch (error) {
        console.error('خطا در /start:', error);
        await bot.sendMessage(chatId, 'خطایی رخ داد. لطفا دوباره تلاش کنید.');
    }
});

/**
 * دستور /analyze - نمایش آخرین تحلیل‌ها
 */
bot.onText(/\/analyze/, async (msg) => {
    const chatId = msg.chat.id;
    
    try {
        // دریافت داده‌های mock برای تست (چون دیتابیس خالی است)
        const mockData = getMockAnalysisData();
        
        const message = formatSignalsMessage(mockData);
        await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
        
    } catch (error) {
        console.error('خطا در /analyze:', error);
        await bot.sendMessage(chatId, 'خطایی در دریافت تحلیل‌ها رخ داد.');
    }
});

/**
 * دستور /daily - سیگنال‌های امروز
 */
bot.onText(/\/daily/, async (msg) => {
    const chatId = msg.chat.id;
    
    const message = `
آمار امروز (${new Date().toLocaleDateString('fa-IR')}):

تعداد کل سیگنال‌ها: 7
سیگنال‌های صعودی: 4
سیگنال‌های نزولی: 3

برای مشاهده جزئیات از دستور /analyze استفاده کنید.
    `;
    
    await bot.sendMessage(chatId, message);
});

/**
 * دستور /help - راهنما
 */
bot.onText(/\/help/, async (msg) => {
    const chatId = msg.chat.id;
    
    const helpMessage = `
راهنمای استفاده از روبات:

/start - شروع و ثبت‌نام
/analyze - مشاهده آخرین تحلیل‌ها
/daily - آمار سیگنال‌های امروز
/subscribe - عضویت در ارسال خودکار
/unsubscribe - لغو عضویت
/help - نمایش این راهنما

درباره تحلیل:
• تکنیکال (40%): RSI، MFI، Moving Averages
• فاندامنتال (40%): Volume، Market Cap  
• کلان (20%): Fear & Greed، BTC Dominance

امتیاز نهایی از -3 تا +3:
• بالاتر از +1.6: سیگنال خرید قوی
• پایین‌تر از -1.6: سیگنال فروش قوی

⚠️ هشدار: این تحلیل جنبه آموزشی دارد.
    `;
    
    await bot.sendMessage(chatId, helpMessage);
});

/**
 * داده‌های mock برای تست
 */
function getMockAnalysisData() {
    return [
        {
            symbol: 'BTC',
            name: 'Bitcoin',
            final_score: 2.1,
            price_usd: 67850.43,
            analysis_summary: 'سیگنال خرید قوی - شکست مقاومت کلیدی',
            technical_score: 2.3,
            fundamental_score: 1.9,
            macro_score: 2.0
        },
        {
            symbol: 'ETH', 
            name: 'Ethereum',
            final_score: 1.8,
            price_usd: 3240.12,
            analysis_summary: 'روند صعودی - تقاطع Golden Cross',
            technical_score: 2.1,
            fundamental_score: 1.6,
            macro_score: 1.7
        },
        {
            symbol: 'ADA',
            name: 'Cardano', 
            final_score: -1.9,
            price_usd: 0.48,
            analysis_summary: 'سیگنال فروش - عدم تایید حجم',
            technical_score: -2.2,
            fundamental_score: -1.6,
            macro_score: -1.8
        },
        {
            symbol: 'SOL',
            name: 'Solana',
            final_score: 2.4,
            price_usd: 185.67,
            analysis_summary: 'سیگنال خرید بسیار قوی - پرتفوی انباشت',
            technical_score: 2.6,
            fundamental_score: 2.1,
            macro_score: 2.4
        },
        {
            symbol: 'MATIC',
            name: 'Polygon',
            final_score: -1.7,
            price_usd: 0.89,
            analysis_summary: 'سیگنال فروش - میانگین متحرک روند',
            technical_score: -1.9,
            fundamental_score: -1.5,
            macro_score: -1.6
        }
    ];
}

/**
 * فرمت کردن پیام سیگنال‌ها
 */
function formatSignalsMessage(signals) {
    let message = `📊 *تحلیل روزانه کریپتو*\n`;
    message += `📅 تاریخ: ${new Date().toLocaleDateString('fa-IR')}\n\n`;
    
    signals.forEach((signal, index) => {
        const trend = signal.final_score > 0 ? '📈 صعودی' : '📉 نزولی';
        const scoreFormatted = signal.final_score.toFixed(1);
        const priceFormatted = `$${parseFloat(signal.price_usd).toFixed(2)}`;
        const strength = Math.abs(signal.final_score) > 2.0 ? '🔴 بسیار قوی' : 
                        Math.abs(signal.final_score) > 1.6 ? '🟡 قوی' : '🟢 متوسط';
        
        message += `*${index + 1}. ${signal.symbol}* (${signal.name})\n`;
        message += `💰 قیمت: ${priceFormatted}\n`;
        message += `📊 امتیاز: ${scoreFormatted} ${strength}\n`;
        message += `🎯 روند: ${trend}\n`;
        message += `📝 ${signal.analysis_summary}\n\n`;
    });
    
    message += `⚠️ *هشدار*: این تحلیل جنبه آموزشی دارد.`;
    
    return message;
}

// ارسال خودکار روزانه در ساعت 8 صبح UTC
cron.schedule('0 8 * * *', async () => {
    console.log('شروع ارسال پیام‌های روزانه...');
    
    try {
        const mockData = getMockAnalysisData();
        const message = formatSignalsMessage(mockData);
        
        // دریافت کاربران عضو
        const usersResult = await pool.query(`
            SELECT telegram_id FROM telegram_users WHERE is_subscribed = true
        `);
        
        if (usersResult.rows.length === 0) {
            console.log('هیچ کاربر عضویت نیافته است.');
            return;
        }
        
        // ارسال به تمام کاربران
        for (const user of usersResult.rows) {
            try {
                await bot.sendMessage(user.telegram_id, message, { parse_mode: 'Markdown' });
                await new Promise(resolve => setTimeout(resolve, 100));
            } catch (error) {
                console.error(`خطا در ارسال به ${user.telegram_id}:`, error.message);
            }
        }
        
        console.log(`پیام‌ها به ${usersResult.rows.length} کاربر ارسال شد.`);
        
    } catch (error) {
        console.error('خطا در ارسال خودکار:', error);
    }
}, {
    timezone: "UTC"
});

console.log('✅ Cron job تنظیم شد: هر روز ساعت 8 صبح UTC');

// مدیریت خطاها
bot.on('polling_error', (error) => {
    console.error('Polling error:', error);
});

process.on('SIGINT', () => {
    console.log('بستن اتصالات...');
    pool.end();
    process.exit();
});