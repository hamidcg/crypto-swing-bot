#!/usr/bin/env python3
"""
اصلی ترین فایل Crypto Swing Analyzer
تحلیل خودکار ارزهای دیجیتال و تولید سیگنال‌ها
"""

import os
import sys
import json
import asyncio
import logging
from datetime import datetime, date
from typing import List, Dict, Optional
from dataclasses import dataclass
import argparse

import pandas as pd
import numpy as np
import requests
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# تنظیمات logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/analyzer.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

@dataclass
class CoinData:
    """ساختار داده برای هر ارز"""
    symbol: str
    name: str
    price_usd: float
    volume_24h: float
    market_cap: float
    change_24h: float
    coingecko_id: str

class CryptoAnalyzer:
    """کلاس اصلی تحلیل ارزهای دیجیتال"""
    
    def __init__(self):
        self.db_url = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/crypto_swing')
        self.engine = create_engine(self.db_url)
        self.coingecko_base_url = "https://api.coingecko.com/api/v3"
        self.coins = [
            ('bitcoin', 'BTC', 'Bitcoin'),
            ('ethereum', 'ETH', 'Ethereum'),
            ('binancecoin', 'BNB', 'Binance Coin'),
            ('ripple', 'XRP', 'XRP'),
            ('cardano', 'ADA', 'Cardano'),
            ('solana', 'SOL', 'Solana'),
            ('dogecoin', 'DOGE', 'Dogecoin'),
            ('polkadot', 'DOT', 'Polkadot'),
            ('matic-network', 'MATIC', 'Polygon'),
            ('litecoin', 'LTC', 'Litecoin'),
        ]
    
    async def collect_market_data(self) -> List[CoinData]:
        """جمع‌آوری داده‌های بازار از CoinGecko"""
        logger.info("شروع جمع‌آوری داده‌های بازار...")
        
        try:
            # دریافت لیست ارزها
            ids = [coin[0] for coin in self.coins]
            response = requests.get(
                f"{self.coingecko_base_url}/coins/markets",
                params={
                    'vs_currency': 'usd',
                    'ids': ','.join(ids),
                    'order': 'market_cap_desc',
                    'per_page': 50,
                    'page': 1,
                    'sparkline': False,
                    'price_change_percentage': '1h,24h,7d'
                },
                timeout=30
            )
            response.raise_for_status()
            data = response.json()
            
            coins_data = []
            for coin_info in data:
                # محاسبه تغییرات 24 ساعته
                change_24h = coin_info.get('price_change_percentage_24h', 0) or 0
                
                coin_data = CoinData(
                    symbol=coin_info['symbol'].upper(),
                    name=coin_info['name'],
                    price_usd=coin_info['current_price'],
                    volume_24h=coin_info['total_volume'],
                    market_cap=coin_info['market_cap'],
                    change_24h=change_24h,
                    coingecko_id=coin_info['id']
                )
                coins_data.append(coin_data)
            
            logger.info(f"داده {len(coins_data)} ارز دریافت شد")
            return coins_data
            
        except Exception as e:
            logger.error(f"خطا در جمع‌آوری داده‌ها: {e}")
            # داده mock برای تست
            return self.get_mock_data()
    
    def get_mock_data(self) -> List[CoinData]:
        """داده mock برای تست"""
        logger.warning("استفاده از داده mock برای تست")
        
        mock_coins = [
            CoinData('BTC', 'Bitcoin', 67850.43, 23450000000, 1330000000000, 2.1, 'bitcoin'),
            CoinData('ETH', 'Ethereum', 3240.12, 12300000000, 389000000000, 1.8, 'ethereum'),
            CoinData('BNB', 'Binance Coin', 315.67, 890000000, 48000000000, -0.5, 'binancecoin'),
            CoinData('ADA', 'Cardano', 0.48, 567000000, 16900000000, -1.9, 'cardano'),
            CoinData('SOL', 'Solana', 185.67, 2340000000, 82000000000, 2.4, 'solana'),
            CoinData('MATIC', 'Polygon', 0.89, 450000000, 8900000000, -1.7, 'matic-network'),
            CoinData('LTC', 'Litecoin', 98.23, 456000000, 7400000000, 0.8, 'litecoin'),
        ]
        return mock_coins
    
    def calculate_technical_indicators(self, price_data: float, volume: float, market_cap: float) -> float:
        """محاسبه امتیاز تکنیکال ساده"""
        # بر اساس تغییرات قیمت، حجم و market cap
        
        # امتیاز حجم (30%)
        volume_score = 0
        if volume > 1000000000:  # > 1B
            volume_score = 1
        elif volume > 500000000:  # > 500M
            volume_score = 0.5
        elif volume < 100000000:  # < 100M
            volume_score = -1
        
        # امتیاز market cap (40%)
        mcap_score = 0
        if market_cap > 100000000000:  # > 100B
            mcap_score = 1
        elif market_cap > 10000000000:  # > 10B
            mcap_score = 0.5
        elif market_cap < 1000000000:  # < 1B
            mcap_score = -0.5
        
        # امتیاز قیمت (30%)
        # برای سادگی، از قیمت فعلی استفاده می‌کنیم
        price_score = 0
        if 50 < price_data < 500:  # محدوده قیمت مناسب
            price_score = 0.3
        
        total_score = (volume_score * 0.3) + (mcap_score * 0.4) + (price_score * 0.3)
        return max(-3, min(3, total_score * 3))  # محدوده -3 تا +3
    
    def calculate_fundamental_score(self, volume: float, market_cap: float, change_24h: float) -> float:
        """محاسبه امتیاز فاندامنتال"""
        
        # امتیاز تغییرات 24 ساعته (50%)
        change_score = 0
        if change_24h > 5:  # رشد > 5%
            change_score = 1.5
        elif change_24h > 2:  # رشد > 2%
            change_score = 1
        elif change_24h > 0:  # رشد مثبت
            change_score = 0.5
        elif change_24h > -2:  # کاهش < 2%
            change_score = -0.5
        elif change_24h > -5:  # کاهش > 5%
            change_score = -1
        else:  # کاهش > 5%
            change_score = -1.5
        
        # امتیاز نسبت حجم به market cap (30%)
        volume_ratio = volume / market_cap if market_cap > 0 else 0
        ratio_score = 0
        if volume_ratio > 0.1:  # حجم بالا
            ratio_score = 0.8
        elif volume_ratio > 0.05:  # حجم متوسط
            ratio_score = 0.4
        elif volume_ratio < 0.01:  # حجم پایین
            ratio_score = -0.4
        
        # امتیاز market cap (20%)
        mcap_score = 0
        if market_cap > 50000000000:  # > 50B
            mcap_score = 0.6
        elif market_cap > 10000000000:  # > 10B
            mcap_score = 0.3
        elif market_cap < 1000000000:  # < 1B
            mcap_score = -0.3
        
        total_score = (change_score * 0.5) + (ratio_score * 0.3) + (mcap_score * 0.2)
        return max(-3, min(3, total_score))
    
    def get_fear_greed_index(self) -> float:
        """دریافت Fear & Greed Index"""
        try:
            response = requests.get("https://api.alternative.me/fng/", timeout=10)
            if response.status_code == 200:
                data = response.json()
                fear_greed_value = int(data['data'][0]['value'])
                # تبدیل به امتیاز -3 تا +3
                if fear_greed_value >= 75:  # Greed شدید
                    return 1.5
                elif fear_greed_value >= 50:  # Neutral/Comfortable
                    return 0.5
                elif fear_greed_value >= 25:  # Fear
                    return -1.5
                else:  # Extreme Fear
                    return -2.5
        except Exception as e:
            logger.warning(f"خطا در دریافت Fear & Greed: {e}")
        
        return 0  # خنثی
    
    def calculate_macro_score(self) -> float:
        """محاسبه امتیاز کلان اقتصادی"""
        # برای سادگی، فقط از Fear & Greed استفاده می‌کنیم
        fear_greed = self.get_fear_greed_index()
        return fear_greed
    
    async def analyze_coin(self, coin_data: CoinData) -> Dict:
        """تحلیل یک ارز خاص"""
        logger.info(f"شروع تحلیل {coin_data.symbol}...")
        
        # محاسبه امتیازات
        technical_score = self.calculate_technical_indicators(
            coin_data.price_usd, 
            coin_data.volume_24h, 
            coin_data.market_cap
        )
        
        fundamental_score = self.calculate_fundamental_score(
            coin_data.volume_24h,
            coin_data.market_cap,
            coin_data.change_24h
        )
        
        macro_score = self.calculate_macro_score()
        
        # امتیاز نهایی با وزن‌ها
        final_score = (technical_score * 0.4) + (fundamental_score * 0.4) + (macro_score * 0.2)
        final_score = round(final_score, 2)
        
        # تولید خلاصه تحلیل
        summary = self.generate_analysis_summary(
            coin_data, technical_score, fundamental_score, final_score
        )
        
        return {
            'symbol': coin_data.symbol,
            'name': coin_data.name,
            'price_usd': coin_data.price_usd,
            'volume_24h': coin_data.volume_24h,
            'market_cap': coin_data.market_cap,
            'change_24h': coin_data.change_24h,
            'technical_score': round(technical_score, 2),
            'fundamental_score': round(fundamental_score, 2),
            'macro_score': round(macro_score, 2),
            'final_score': final_score,
            'analysis_summary': summary,
            'date': date.today().isoformat()
        }
    
    def generate_analysis_summary(self, coin_data: CoinData, tech_score: float, fund_score: float, final_score: float) -> str:
        """تولید خلاصه تحلیل"""
        if final_score > 1.6:
            trend = "سیگنال خرید قوی"
            details = f"امتیاز {final_score:.1f} - تحلیل مثبت"
        elif final_score < -1.6:
            trend = "سیگنال فروش قوی"
            details = f"امتیاز {final_score:.1f} - تحلیل منفی"
        else:
            trend = "خنثی"
            details = f"امتیاز {final_score:.1f} - تحلیل متعادل"
        
        # اطلاعات اضافی
        volume_info = "حجم بالا" if coin_data.volume_24h > 1000000000 else "حجم متوسط"
        change_info = f"تغییرات {coin_data.change_24h:.1f}%"
        
        return f"{trend} - {details} ({volume_info}, {change_info})"
    
    async def run_daily_analysis(self) -> List[Dict]:
        """اجرای تحلیل روزانه کامل"""
        logger.info("شروع تحلیل روزانه...")
        
        try:
            # جمع‌آوری داده‌ها
            market_data = await self.collect_market_data()
            
            # تحلیل هر ارز
            analyses = []
            for coin_data in market_data:
                analysis = await self.analyze_coin(coin_data)
                analyses.append(analysis)
            
            # ذخیره در دیتابیس
            await self.save_analyses_to_db(analyses)
            
            # فیلتر و مرتب‌سازی
            strong_signals = [a for a in analyses if abs(a['final_score']) >= 1.6]
            strong_signals.sort(key=lambda x: abs(x['final_score']), reverse=True)
            
            logger.info(f"تحلیل {len(analyses)} ارز تکمیل شد. {len(strong_signals)} سیگنال قوی یافت شد.")
            
            return analyses
            
        except Exception as e:
            logger.error(f"خطا در تحلیل روزانه: {e}")
            raise
    
    async def save_analyses_to_db(self, analyses: List[Dict]):
        """ذخیره تحلیل‌ها در دیتابیس"""
        try:
            with self.engine.connect() as conn:
                for analysis in analyses:
                    # دریافت coin_id
                    coin_result = conn.execute(text(
                        "SELECT id FROM coins WHERE symbol = :symbol"
                    ), {"symbol": analysis['symbol']})
                    
                    if coin_result.rowcount == 0:
                        logger.warning(f"ارز {analysis['symbol']} در دیتابیس یافت نشد")
                        continue
                    
                    coin_id = coin_result.fetchone()[0]
                    
                    # درج یا بروزرسانی سیگنال
                    conn.execute(text("""
                        INSERT INTO daily_signals (
                            coin_id, date, price_usd, technical_score, 
                            fundamental_score, macro_score, final_score, analysis_summary
                        ) VALUES (
                            :coin_id, :date, :price_usd, :technical_score,
                            :fundamental_score, :macro_score, :final_score, :analysis_summary
                        )
                        ON CONFLICT (coin_id, date) 
                        DO UPDATE SET
                            price_usd = EXCLUDED.price_usd,
                            technical_score = EXCLUDED.technical_score,
                            fundamental_score = EXCLUDED.fundamental_score,
                            macro_score = EXCLUDED.macro_score,
                            final_score = EXCLUDED.final_score,
                            analysis_summary = EXCLUDED.analysis_summary,
                            sent_to_telegram = FALSE
                    """), {
                        'coin_id': coin_id,
                        'date': analysis['date'],
                        'price_usd': analysis['price_usd'],
                        'technical_score': analysis['technical_score'],
                        'fundamental_score': analysis['fundamental_score'],
                        'macro_score': analysis['macro_score'],
                        'final_score': analysis['final_score'],
                        'analysis_summary': analysis['analysis_summary']
                    })
                
                conn.commit()
                logger.info("تحلیل‌ها در دیتابیس ذخیره شدند")
                
        except Exception as e:
            logger.error(f"خطا در ذخیره دیتابیس: {e}")
            raise

def main():
    """تابع اصلی"""
    parser = argparse.ArgumentParser(description='Crypto Swing Analyzer')
    parser.add_argument('--mode', choices=['daily', 'single'], default='daily',
                       help='حالت اجرا: daily (روزانه) یا single (تک ارز)')
    parser.add_argument('--symbol', type=str, help='نماد ارز برای تحلیل تک')
    
    args = parser.parse_args()
    
    async def run():
        analyzer = CryptoAnalyzer()
        
        if args.mode == 'daily':
            analyses = await analyzer.run_daily_analysis()
            
            # نمایش نتایج
            print("\n📊 نتایج تحلیل روزانه:")
            print("="*60)
            
            strong_signals = [a for a in analyses if abs(a['final_score']) >= 1.6]
            for i, analysis in enumerate(strong_signals[:10], 1):
                trend = "📈" if analysis['final_score'] > 0 else "📉"
                print(f"{i}. {trend} {analysis['symbol']} - امتیاز: {analysis['final_score']}")
                print(f"   {analysis['analysis_summary']}\n")
            
            print(f"تعداد کل سیگنال‌های قوی: {len(strong_signals)}")
            
        else:
            if not args.symbol:
                print("خطا: برای حالت single باید --symbol مشخص کنید")
                sys.exit(1)
            
            # تحلیل تک ارز
            market_data = await analyzer.collect_market_data()
            coin_data = next((c for c in market_data if c.symbol.upper() == args.symbol.upper()), None)
            
            if not coin_data:
                print(f"ارز {args.symbol} یافت نشد")
                sys.exit(1)
            
            analysis = await analyzer.analyze_coin(coin_data)
            
            print(f"\n📊 تحلیل {analysis['symbol']} ({analysis['name']}):")
            print("="*50)
            print(f"قیمت: ${analysis['price_usd']:,.2f}")
            print(f"امتیاز کل: {analysis['final_score']}")
            print(f"امتیاز تکنیکال: {analysis['technical_score']}")
            print(f"امتیاز فاندامنتال: {analysis['fundamental_score']}")
            print(f"امتیاز کلان: {analysis['macro_score']}")
            print(f"خلاصه: {analysis['analysis_summary']}")
    
    # اجرای async
    asyncio.run(run())

if __name__ == "__main__":
    main()