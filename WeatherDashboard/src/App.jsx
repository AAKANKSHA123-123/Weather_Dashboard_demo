import { useState, useEffect } from 'react'
import './App.css'

const API_BASE_URL = 'http://localhost:4000'

const CURRENT_WEATHER = {
  temperature: 72,
  feelsLike: 70,
  high: 78,
  low: 62,
  condition: 'Mostly sunny skies',
}

const HIGHLIGHTS = [
  { label: 'Humidity', value: '58%', caption: 'Comfortably dry' },
  { label: 'Wind', value: '8 mph', caption: 'Light breeze' },
  { label: 'UV Index', value: '5 / 11', caption: 'Moderate exposure' },
  { label: 'Visibility', value: '9 mi', caption: 'Crystal clear' },
  { label: 'Sunrise', value: '6:04 AM', caption: 'Golden hour in 45m' },
  { label: 'Sunset', value: '8:42 PM', caption: 'Plenty of daylight' },
]

function App() {
  const [cityInput, setCityInput] = useState('')
  const [activeCity, setActiveCity] = useState('Seattle')
  const [forecast, setForecast] = useState(null)
  const [forecastLoading, setForecastLoading] = useState(false)
  const [forecastError, setForecastError] = useState(null)

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Check if it's today
    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    }
    // Check if it's tomorrow
    if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow'
    }
    // Otherwise return day name
    return date.toLocaleDateString('en-US', { weekday: 'short' })
  }

  const fetchForecast = async (city) => {
    setForecastLoading(true)
    setForecastError(null)
    
    try {
      const response = await fetch(`${API_BASE_URL}/forecast?city=${encodeURIComponent(city)}`)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to fetch forecast')
      }
      
      const data = await response.json()
      setForecast(data)
    } catch (error) {
      console.error('Error fetching forecast:', error)
      setForecastError(error.message)
      setForecast(null)
    } finally {
      setForecastLoading(false)
    }
  }

  useEffect(() => {
    if (activeCity) {
      fetchForecast(activeCity)
    }
  }, [activeCity])

  const handleSearch = (event) => {
    event.preventDefault()
    const trimmed = cityInput.trim()

    if (!trimmed) return

    setActiveCity(trimmed)
    setCityInput('')
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="intro-copy">
          <p className="eyebrow">Weather Dashboard</p>
          <h1>Plan your day in {activeCity}</h1>
          <p className="subtitle">
            Stay a step ahead with a clean snapshot of current conditions,
            sunrise and sunset windows, and the next few days at a glance.
          </p>
        </div>

        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search by city name..."
            value={cityInput}
            onChange={(event) => setCityInput(event.target.value)}
            aria-label="Search by city name"
          />
          <button type="submit">Search</button>
        </form>
      </header>

      <section className="current-card" aria-live="polite">
        <div className="temp-display">
          <span className="temp-value">{CURRENT_WEATHER.temperature}°</span>
          <div className="temp-meta">
            <p>{CURRENT_WEATHER.condition}</p>
            <p>Feels like {CURRENT_WEATHER.feelsLike}°</p>
          </div>
        </div>
        <div className="temp-range">
          <span>H {CURRENT_WEATHER.high}°</span>
          <span>L {CURRENT_WEATHER.low}°</span>
        </div>
      </section>

      <section className="highlights">
        <div className="section-heading">
          <h2>Today's Highlights</h2>
          <p className="muted">Quick stats for {activeCity}</p>
        </div>
        <div className="stat-grid">
          {HIGHLIGHTS.map((item) => (
            <article key={item.label} className="stat-card">
              <p className="stat-label">{item.label}</p>
              <p className="stat-value">{item.value}</p>
              <p className="stat-caption">{item.caption}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="forecast">
        <div className="section-heading">
          <h2>5-day outlook</h2>
          <p className="muted">
            {forecastLoading
              ? 'Loading...'
              : forecastError
              ? 'Unable to load forecast'
              : forecast?.fetchedAt
              ? `Updated ${new Date(forecast.fetchedAt).toLocaleTimeString()}`
              : 'Updated moments ago'}
          </p>
        </div>
        {forecastLoading && (
          <div className="forecast-grid">
            {[1, 2, 3, 4, 5].map((i) => (
              <article key={i} className="forecast-card">
                <p className="muted">Loading...</p>
              </article>
            ))}
          </div>
        )}
        {forecastError && !forecastLoading && (
          <div className="forecast-grid">
            <article className="forecast-card">
              <p className="muted">{forecastError}</p>
            </article>
          </div>
        )}
        {forecast && !forecastLoading && !forecastError && (
          <div className="forecast-grid">
            {forecast.forecasts?.map((day, index) => (
              <article key={day.dateKey || index} className="forecast-card">
                <img
                  src={`https://openweathermap.org/img/wn/${day.icon}@2x.png`}
                  alt={day.condition}
                  className="forecast-icon"
                />
                <p className="forecast-day">{formatDate(day.date)}</p>
                <p className="forecast-detail">{day.condition}</p>
                <p className="forecast-temps">
                  {Math.round(day.temperature.max)}° /{' '}
                  <span className="muted">{Math.round(day.temperature.min)}°</span>
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default App
