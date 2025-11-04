import { useState, useEffect } from 'react'
import axios from 'axios'
import { BarChart3, TrendingUp, TrendingDown, Activity } from 'lucide-react'
import './App.css'

function App() {
  const [signals, setSignals] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      // Fetch signals
      const signalsResponse = await axios.get(`${API_BASE}/api/signals/strong`)
      setSignals(signalsResponse.data.signals.all || [])
      
      // Fetch stats
      const statsResponse = await axios.get(`${API_BASE}/api/stats`)
      setStats(statsResponse.data)
      
      setError(null)
    } catch (err) {
      console.error('خطا در دریافت داده‌ها:', err)
      setError('خطا در دریافت داده‌ها از سرور')
    } finally {
      setLoading(false)
    }
  }

  const formatScore = (score) => {
    const color = score > 0 ? 'text-green-600' : score < 0 ? 'text-red-600' : 'text-gray-600'
    return `text-lg font-bold ${color}`
  }

  const formatPrice = (price) => {
    if (price > 1) return `$${price.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
    return `$${price.toFixed(6)}`
  }

  const getSignalIcon = (score) => {
    if (score > 1.6) return <TrendingUp className="w-6 h-6 text-green-500" />
    if (score < -1.6) return <TrendingDown className="w-6 h-6 text-red-500" />
    return <Activity className="w-6 h-6 text-gray-500" />
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <BarChart3 className="w-12 h-12 text-blue-500 animate-pulse mx-auto mb-4" />
          <p className="text-gray-600">در حال بارگذاری تحلیل‌ها...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️</div>
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={fetchData}
            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition-colors"
          >
            تلاش مجدد
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <BarChart3 className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                تحلیل هوشمند سوئینگ کریپتو
              </h1>
            </div>
            <div className="text-sm text-gray-500">
              {new Date().toLocaleDateString('fa-IR')}
            </div>
          </div>
        </div>
      </header>

      {/* Stats Section */}
      {stats && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <div className="flex items-center">
                <Activity className="w-8 h-8 text-blue-500" />
                <div className="mr-4">
                  <p className="text-sm text-gray-600">کل سیگنال‌ها</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.today?.total_signals || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <div className="flex items-center">
                <TrendingUp className="w-8 h-8 text-green-500" />
                <div className="mr-4">
                  <p className="text-sm text-gray-600">سیگنال صعودی</p>
                  <p className="text-2xl font-bold text-green-600">{stats.today?.bullish_signals || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <div className="flex items-center">
                <TrendingDown className="w-8 h-8 text-red-500" />
                <div className="mr-4">
                  <p className="text-sm text-gray-600">سیگنال نزولی</p>
                  <p className="text-2xl font-bold text-red-600">{stats.today?.bearish_signals || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <div className="flex items-center">
                <BarChart3 className="w-8 h-8 text-purple-500" />
                <div className="mr-4">
                  <p className="text-sm text-gray-600">میانگین امتیاز</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {stats.today?.avg_score ? stats.today.avg_score.toFixed(2) : '0.00'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Signals Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow-sm">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <BarChart3 className="w-5 h-5 ml-2" />
              سیگنال‌های امروز
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              فقط سیگنال‌های قوی (امتیاز ±1.6 به بالا) نمایش داده می‌شوند
            </p>
          </div>
          
          <div className="p-6">
            {signals.length === 0 ? (
              <div className="text-center py-12">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">امروز سیگنال قوی‌ای یافت نشد</p>
                <p className="text-sm text-gray-400 mt-2">
                  لطفاً بعداً بررسی کنید یا از روبات تلگرام @IRSwingtradebot استفاده کنید
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {signals.map((signal, index) => (
                  <div key={signal.id || index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {getSignalIcon(signal.final_score)}
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            {signal.symbol} <span className="text-sm text-gray-500">({signal.name})</span>
                          </h3>
                          <p className="text-sm text-gray-600">{signal.analysis_summary}</p>
                        </div>
                      </div>
                      <div className="text-left">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-sm text-gray-500">قیمت:</span>
                          <span className="font-semibold text-gray-900">
                            {signal.price_usd ? formatPrice(signal.price_usd) : 'N/A'}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm text-gray-500">امتیاز:</span>
                          <span className={formatScore(signal.final_score)}>
                            {signal.final_score.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
                      <div className="text-center">
                        <div className="text-gray-500">تکنیکال</div>
                        <div className={formatScore(signal.technical_score)}>
                          {signal.technical_score.toFixed(2)}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-gray-500">فاندامنتال</div>
                        <div className={formatScore(signal.fundamental_score)}>
                          {signal.fundamental_score.toFixed(2)}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-gray-500">کلان</div>
                        <div className={formatScore(signal.macro_score)}>
                          {signal.macro_score.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-gray-500">
            <p>توسعه یافته توسط MiniMax Agent</p>
            <p className="mt-1">هشدار: این تحلیل‌ها فقط جنبه آموزشی دارند و نباید به عنوان توصیه سرمایه‌گذاری تلقی شوند</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App