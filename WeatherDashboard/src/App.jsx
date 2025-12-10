import { useEffect, useState } from 'react'
import './App.css'

const API_BASE_URL =
  import.meta.env.VITE_WEATHER_API_BASE_URL || 'http://localhost:4000'

const ICON_BASE_URL = 'https://openweathermap.org/img/wn/'
const displayDateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

const formatDateLabel = (timestamp, fallback = 'Upcoming') => {
  if (!timestamp) return fallback
  try {
    return displayDateFormatter.format(new Date(timestamp))
  } catch (error) {
    return fallback
  }
}

const formatTemperatureLabel = (value) => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '—'
  }

  return `${Math.round(value)}°`
}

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
  const [forecastDays, setForecastDays] = useState([])
  const [isLoadingForecast, setIsLoadingForecast] = useState(false)
  const [forecastError, setForecastError] = useState('')

  const handleSearch = (event) => {
    event.preventDefault()
    const trimmed = cityInput.trim()

    if (!trimmed) return

    setActiveCity(trimmed)
    setCityInput('')
  }

  useEffect(() => {
    const controller = new AbortController()
    const fetchForecast = async () => {
      setIsLoadingForecast(true)
      setForecastError('')
      try {
        const response = await fetch(
          `${API_BASE_URL}/forecast?city=${encodeURIComponent(activeCity)}`,
          { signal: controller.signal }
        )
        const payload = await response.json().catch(() => ({}))

        if (!response.ok) {
          const message =
            payload?.error || `Unable to load forecast for ${activeCity}`
          throw new Error(message)
        }

        setForecastDays(payload?.days ?? [])
      } catch (error) {
        if (error.name === 'AbortError') return
        console.error('[weather-app] Forecast fetch failed:', error)
        setForecastError(
          error?.message || 'Unexpected error fetching forecast data'
        )
        setForecastDays([])
      } finally {
        setIsLoadingForecast(false)
      }
    }

    fetchForecast()

    return () => controller.abort()
  }, [activeCity])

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
          <p className="muted">Updated moments ago</p>
        </div>
        {isLoadingForecast ? (
          <p className="forecast-feedback" aria-live="polite">
            Loading forecast...
          </p>
        ) : forecastError ? (
          <p className="forecast-feedback forecast-error" role="alert">
            {forecastError}
          </p>
        ) : forecastDays.length ? (
          <div className="forecast-grid">
            {forecastDays.map((day, index) => {
              const key = day.timestamp || day.dateLabel || index
              const dayLabel = formatDateLabel(
                day.timestamp,
                day.dateLabel || 'Upcoming'
              )
              const iconUrl = day.icon
                ? `${ICON_BASE_URL}${day.icon}@2x.png`
                : null
              const highLabel = formatTemperatureLabel(
                day?.temperature?.max ?? day?.temperature?.current
              )
              const lowLabel = formatTemperatureLabel(
                day?.temperature?.min ?? day?.temperature?.current
              )

              return (
                <article key={key} className="forecast-card">
                  <div className="forecast-icon">
                    {iconUrl ? (
                      <img
                        src={iconUrl}
                        alt={day?.condition || 'Forecast icon'}
                        loading="lazy"
                      />
                    ) : (
                      <span role="img" aria-label="Weather details unavailable">
                        ☁️
                      </span>
                    )}
                  </div>
                  <p className="forecast-day">{dayLabel}</p>
                  <p className="forecast-detail">
                    {day?.condition || 'Details unavailable'}
                  </p>
                  <p className="forecast-temps">
                    {highLabel} / <span className="muted">{lowLabel}</span>
                  </p>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="forecast-feedback">
            Forecast data is not available for this city yet. Try another search.
          </p>
        )}
      </section>
    </div>
  )
}

export default App
