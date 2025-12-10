import { useState } from 'react'
import './App.css'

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

const FORECAST = [
  { day: 'Today', condition: 'Sunny breaks', high: 74, low: 61, icon: '☀️' },
  { day: 'Thu', condition: 'Partly cloudy', high: 70, low: 58, icon: '🌤️' },
  { day: 'Fri', condition: 'Passing showers', high: 67, low: 55, icon: '🌧️' },
  { day: 'Sat', condition: 'Clearing skies', high: 71, low: 57, icon: '⛅️' },
  { day: 'Sun', condition: 'Bright & warm', high: 76, low: 60, icon: '☀️' },
]

function App() {
  const [cityInput, setCityInput] = useState('')
  const [activeCity, setActiveCity] = useState('Seattle')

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
          <p className="muted">Updated moments ago</p>
        </div>
        <div className="forecast-grid">
          {FORECAST.map((day) => (
            <article key={day.day} className="forecast-card">
              <span
                className="forecast-icon"
                role="img"
                aria-label={day.condition}
              >
                {day.icon}
              </span>
              <p className="forecast-day">{day.day}</p>
              <p className="forecast-detail">{day.condition}</p>
              <p className="forecast-temps">
                {day.high}° / <span className="muted">{day.low}°</span>
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export default App
