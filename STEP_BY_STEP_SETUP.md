# راهنمای قدم به قدم - ساخت @IRSwingtradebot 🚀

## مرحله ۱: ایجاد ساختار پروژه (2 دقیقه)

اول، در کامپیوتر خودتان، پوشه پروژه بسازید:

```bash
# در Windows (Command Prompt یا PowerShell)
mkdir irswingbot
cd irswingbot

# در Linux/Mac
mkdir irswingbot
cd irswingbot
```

## مرحله ۲: ایجاد پوشه‌ها (1 دقیقه)

```bash
mkdir -p backend/{analyzer,api,telegram-bot,database}
mkdir -p docker
mkdir -p frontend/src
```

ساختار نهایی:
```
irswingbot/
├── docker-compose.yml
├── .env.example
├── .env.production
├── README.md
├── backend/
│   ├── analyzer/
│   │   ├── main.py
│   │   └── requirements.txt
│   ├── api/
│   │   ├── server.js
│   │   └── package.json
│   ├── telegram-bot/
│   │   ├── index.js
│   │   └── package.json
│   └── database/
│       └── schema.sql
├── docker/
│   ├── Dockerfile.analyzer
│   ├── Dockerfile.api
│   ├── Dockerfile.telegram
│   └── Dockerfile.frontend
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.js
    ├── nginx.conf
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.css
        └── index.css
```

## مرحله ۳: کپی کردن فایل‌ها (5 دقیقه)

### فایل‌های اصلی:

**1. docker-compose.yml** (ریشه پروژه)
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: crypto-db
    environment:
      POSTGRES_DB: crypto_swing
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    networks:
      - crypto-network
    restart: unless-stopped

  analyzer:
    build:
      context: ./backend/analyzer
      dockerfile: ../../docker/Dockerfile.analyzer
    container_name: crypto-analyzer
    environment:
      DATABASE_URL: postgresql://postgres:${POSTGRES_PASSWORD:-postgres}@postgres:5432/crypto_swing
      FRED_API_KEY: ${FRED_API_KEY:-demo}
      PYTHONUNBUFFERED: 1
    depends_on:
      - postgres
    networks:
      - crypto-network
    restart: unless-stopped
    command: sh -c "
      echo 'Starting crypto analyzer...';
      while true; do 
        python main.py --mode daily;
        sleep 86400;
      done;
    "

  telegram-bot:
    build:
      context: ./backend/telegram-bot
      dockerfile: ../../docker/Dockerfile.telegram
    container_name: crypto-telegram-bot
    environment:
      TELEGRAM_BOT_TOKEN: ${TELEGRAM_BOT_TOKEN}
      DATABASE_URL: postgresql://postgres:${POSTGRES_PASSWORD:-postgres}@postgres:5432/crypto_swing
    depends_on:
      - postgres
    networks:
      - crypto-network
    restart: unless-stopped

  api:
    build:
      context: ./backend/api
      dockerfile: ../../docker/Dockerfile.api
    container_name: crypto-api
    environment:
      DATABASE_URL: postgresql://postgres:${POSTGRES_PASSWORD:-postgres}@postgres:5432/crypto_swing
      PORT: 5000
    ports:
      - "5000:5000"
    depends_on:
      - postgres
    networks:
      - crypto-network
    restart: unless-stopped

  frontend:
    build:
      context: ./frontend
      dockerfile: ../docker/Dockerfile.frontend
    container_name: crypto-frontend
    ports:
      - "80:80"
    depends_on:
      - api
    networks:
      - crypto-network
    restart: unless-stopped

volumes:
  postgres_data:

networks:
  crypto-network:
    driver: bridge
```

**2. .env.example** (ریشه پروژه)
```env
# Database Configuration
POSTGRES_PASSWORD=secure_password_123
DATABASE_URL=postgresql://postgres:secure_password_123@postgres:5432/crypto_swing

# Telegram Bot
TELEGRAM_BOT_TOKEN=YOUR_BOT_TOKEN_FROM_BOTFATHER

# API Server
PORT=5000

# Frontend
VITE_API_URL=http://localhost:5000

# Optional APIs
FRED_API_KEY=demo
```

**3. backend/telegram-bot/index.js**
(فایل اصلی روبات - بسیار طولانی، کپی کنید)

**4. backend/analyzer/main.py**
(فایل اصلی تحلیل‌گر - بسیار طولانی، کپی کنید)

**5. backend/api/server.js**
(فایل اصلی API - بسیار طولانی، کپی کنید)

**6. frontend/src/App.jsx**
(رابط وب اصلی - بسیار طولانی، کپی کنید)

**و سایر فایل‌ها...**

## مرحله ۴: تنظیم Git (2 دقیقه)

```bash
git init
git add .
git commit -m "Initial commit: @IRSwingtradebot"
git config --global user.email "your@email.com"
git config --global user.name "Your Name"
git commit -m "Add Git config"
```

## مرحله ۵: GitHub (1 دقیقه)

1. GitHub.com → New Repository → `irswingbot`
2. Push کردن:
```bash
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/irswingbot.git
git push -u origin main
```

## مرحله ۶: Render Deploy (5 دقیقه)

1. **render.com** → Sign Up GitHub
2. **New +** → Web Service → Deploy from GitHub
3. انتخاب `irswingbot` repo
4. Build Command: `docker build -t crypto-bot .`
5. Start Command: `docker run -p 5000:5000 crypto-bot`
6. Environment Variables:
   - `TELEGRAM_BOT_TOKEN=your_token`
   - `POSTGRES_PASSWORD=secure123`

## مرحله ۷: تست (2 دقیقه)

1. **حالا تست کنید:**
   - وب: `https://your-app.onrender.com`
   - تلگرام: `@IRSwingtradebot`
   - ارسال: `/start`

## ✅ فایل‌های کلیدی کپی شد

همه فایل‌های موجود در پوشه `COPY_TO_YOUR_PROJECT` را در محل مناسب خود کپی کنید:

- فایل‌های `.yml`، `.js`، `.py`، `.json` را مطابق ساختار بالا قرار دهید
- package.json ها را در پوشه‌های مربوطه قرار دهید
- Dockerfiles را در پوشه `docker` قرار دهید

## 🚀 **در نهایت شما دارید:**

- 🤖 `@IRSwingtradebot` در تلگرام
- 🌐 رابط وب زیبا
- 📊 API کامل
- ⏰ تحلیل خودکار روزانه
- 🐳 Docker برای deploy

**سوالی دارید؟** 💬