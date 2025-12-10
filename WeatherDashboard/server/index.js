import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import fetch from 'node-fetch'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 4000
const OPEN_WEATHER_KEY = process.env.OPENWEATHERMAP_API_KEY

if (!OPEN_WEATHER_KEY) {
  console.warn('[weather-server] Missing OPENWEATHERMAP_API_KEY environment variable')
}

app.use(cors())
app.use(express.json())

const buildWeatherUrl = (city) => {
  const url = new URL('https://api.openweathermap.org/data/2.5/weather')
  url.searchParams.set('q', city)
  url.searchParams.set('units', 'metric')
  url.searchParams.set('appid', OPEN_WEATHER_KEY)

  return url
}

const buildForecastUrl = (city) => {
  const url = new URL('https://api.openweathermap.org/data/2.5/forecast')
  url.searchParams.set('q', city)
  url.searchParams.set('units', 'metric')
  url.searchParams.set('appid', OPEN_WEATHER_KEY)

  return url
}

const normalizeWeatherPayload = (data) => ({
  city: data?.name,
  country: data?.sys?.country,
  coordinates: data?.coord,
  condition: data?.weather?.[0]?.description,
  icon: data?.weather?.[0]?.icon,
  temperature: {
    current: data?.main?.temp,
    feelsLike: data?.main?.feels_like,
    min: data?.main?.temp_min,
    max: data?.main?.temp_max,
  },
  humidity: data?.main?.humidity,
  pressure: data?.main?.pressure,
  wind: data?.wind,
  clouds: data?.clouds,
  visibility: data?.visibility,
  sunrise: data?.sys?.sunrise,
  sunset: data?.sys?.sunset,
  fetchedAt: new Date().toISOString(),
  source: 'openweathermap',
})

const normalizeForecastPayload = (data) => {
  // Group forecast data by day (5 days)
  const dailyForecasts = {}
  
  data?.list?.forEach((item) => {
    const date = new Date(item.dt * 1000)
    const dateKey = date.toISOString().split('T')[0]
    
    if (!dailyForecasts[dateKey]) {
      dailyForecasts[dateKey] = {
        date: dateKey,
        temps: [],
        conditions: [],
        icons: [],
      }
    }
    
    dailyForecasts[dateKey].temps.push(item.main.temp)
    dailyForecasts[dateKey].conditions.push(item.weather?.[0]?.description)
    dailyForecasts[dateKey].icons.push(item.weather?.[0]?.icon)
  })
  
  // Convert to array and calculate daily stats
  const forecastArray = Object.values(dailyForecasts)
    .slice(0, 5) // Get first 5 days
    .map((day) => ({
      date: day.date,
      temperature: {
        high: Math.round(Math.max(...day.temps)),
        low: Math.round(Math.min(...day.temps)),
        avg: Math.round(day.temps.reduce((a, b) => a + b, 0) / day.temps.length),
      },
      condition: day.conditions[Math.floor(day.conditions.length / 2)], // Use midday condition
      icon: day.icons[Math.floor(day.icons.length / 2)], // Use midday icon
    }))
  
  return {
    city: data?.city?.name,
    country: data?.city?.country,
    forecast: forecastArray,
    fetchedAt: new Date().toISOString(),
    source: 'openweathermap',
  }
}

app.get('/weather', async (req, res) => {
  const { city } = req.query

  if (!city) {
    return res.status(400).json({ error: 'Query parameter "city" is required' })
  }

  if (!OPEN_WEATHER_KEY) {
    return res
      .status(500)
      .json({ error: 'Server is missing OpenWeatherMap credentials' })
  }

  try {
    const response = await fetch(buildWeatherUrl(city))

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      const message = payload?.message || 'Failed to fetch weather data'
      return res.status(response.status).json({ error: message })
    }

    const weatherData = await response.json()
    return res.json(normalizeWeatherPayload(weatherData))
  } catch (error) {
    console.error('[weather-server] Unexpected error:', error)
    return res.status(500).json({ error: 'Unexpected error fetching weather data' })
  }
})

app.get('/forecast', async (req, res) => {
  const { city } = req.query

  if (!city) {
    return res.status(400).json({ error: 'Query parameter "city" is required' })
  }

  if (!OPEN_WEATHER_KEY) {
    return res
      .status(500)
      .json({ error: 'Server is missing OpenWeatherMap credentials' })
  }

  try {
    const response = await fetch(buildForecastUrl(city))

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      const message = payload?.message || 'Failed to fetch forecast data'
      return res.status(response.status).json({ error: message })
    }

    const forecastData = await response.json()
    return res.json(normalizeForecastPayload(forecastData))
  } catch (error) {
    console.error('[weather-server] Unexpected error:', error)
    return res.status(500).json({ error: 'Unexpected error fetching forecast data' })
  }
})

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`Weather service listening on http://localhost:${PORT}`)
})
