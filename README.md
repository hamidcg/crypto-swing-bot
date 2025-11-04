# روبات تحلیل هوشمند سوئینگ کریپتو 🤖

ربات تلگرام برای تحلیل خودکار ارزهای دیجیتال با استفاده از API های رایگان.

## ویژگی‌ها ⭐

- 📊 **تحلیل چندلایه**: تکنیکال (40%) + فاندامنتال (40%) + کلان (20%)
- 📱 **ربات تلگرام**: `@IRSwingtradebot`
- 🆓 **API رایگان**: CoinGecko، Fear & Greed Index
- 🐳 **Docker**: استقرار آسان
- 📈 **رابط وب**: نمایش تحلیل‌ها
- ⏰ **خودکار**: تحلیل روزانه ساعت 8 صبح UTC

## شروع سریع ⚡

### ۱. کلون پروژه
```bash
git clone https://github.com/YOUR_USERNAME/irswingbot.git
cd irswingbot
```

### ۲. تنظیم Environment
```bash
cp .env.example .env
# ویرایش .env و قرار دادن TELEGRAM_BOT_TOKEN
```

### ۳. اجرا
```bash
docker-compose up -d
```

### ۴. تست
- رابط وب: http://localhost
- تلگرام: @IRSwingtradebot
- API: http://localhost:5000

## دستورات روبات 📱

| دستور | توضیحات |
|-------|----------|
| `/start` | شروع و ثبت‌نام |
| `/analyze` | دریافت آخرین تحلیل‌ها |
| `/daily` | سیگنال‌های امروز |
| `/help` | راهنمای کامل |

## معماری 🏗️

```
┌─────────────────┐
│  Frontend (React)
│  http://localhost
└────────┬────────┘
         │
┌────────┴────────┐
│  API Server    │
│  (Node.js)     │
└────────┬────────┘
         │
┌────────┴────────┐
│  Telegram Bot  │
│  (Node.js)     │
└────────┬────────┘
         │
┌────────┴────────┐
│  Analyzer      │
│  (Python)      │
└────────┬────────┘
         │
┌────────┴────────┐
│  PostgreSQL    │
│  Database      │
└─────────────────┘
```

## API Endpoints 🔌

| Method | Endpoint | توضیحات |
|--------|----------|----------|
| GET | `/api` | نمایش همه endpoints |
| GET | `/api/health` | بررسی سلامت |
| GET | `/api/signals/today` | سیگنال‌های امروز |
| GET | `/api/signals/strong` | سیگنال‌های قوی |
| GET | `/api/stats` | آمار کلی |
| GET | `/api/coin/:symbol` | تحلیل تک ارز |

## Environment Variables 🔐

```env
# ضروری
TELEGRAM_BOT_TOKEN=your_bot_token_here
POSTGRES_PASSWORD=secure_password_123

# اختیاری
PORT=5000
FRED_API_KEY=demo
```

## محتوای پروژه 📁

```
irswingbot/
├── docker-compose.yml      # تنظیمات Docker
├── .env.example            # نمونه متغیرهای محیط
├── backend/
│   ├── analyzer/           # تحلیل‌گر پایتون
│   ├── api/                # سرور API نود
│   ├── telegram-bot/       # روبات تلگرام
│   └── database/           # schema دیتابیس
├── docker/                 # Dockerfiles
├── frontend/               # رابط وب ریکت
└── docs/                   # مستندات
```

## Troubleshooting 🐛

### روبات پاسخ نمی‌دهد
```bash
docker-compose logs telegram-bot
```

### API کار نمی‌کند
```bash
docker-compose logs api
curl http://localhost:5000/api/health
```

### دیتابیس مشکل دارد
```bash
docker-compose logs postgres
```

## مجوز 📄

MIT License - قابل استفاده شخصی و تجاری

## توسعه‌دهنده 👨‍💻

توسعه یافته توسط **MiniMax Agent**

---

⚠️ **هشدار**: این روبات فقط جنبه آموزشی دارد و نباید به عنوان توصیه سرمایه‌گذاری تلقی شود.