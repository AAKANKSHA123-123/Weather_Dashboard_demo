import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import fetch from 'node-fetch'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 4000
const OPEN_WEATHER_KEY = process.env.OPENWEATHERMAP_API_KEY
const FORECAST_DAYS = 5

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

const fetchFromOpenWeather = async (url, failureMessage) => {
  const response = await fetch(url)

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    const message = payload?.message || failureMessage
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  return response.json()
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

const toIsoDate = (dayString) => {
  if (!dayString) return null
  const date = new Date(`${dayString}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

const normalizeForecastPayload = (data) => {
  if (!Array.isArray(data?.list)) {
    return []
  }

  const groupedByDay = data.list.reduce((map, entry) => {
    const dayKey = entry?.dt_txt?.split?.(' ')?.[0]
    if (!dayKey) return map

    if (!map.has(dayKey)) {
      map.set(dayKey, [])
    }

    map.get(dayKey).push(entry)
    return map
  }, new Map())

  const formatTemp = (value) => (Number.isFinite(value) ? Math.round(value) : null)

  return Array.from(groupedByDay.entries())
    .slice(0, FORECAST_DAYS)
    .map(([dayKey, entries]) => {
      const middayEntry =
        entries.find((item) => item?.dt_txt?.includes?.('12:00:00')) ||
        entries[Math.floor(entries.length / 2)]

      const range = entries.reduce(
        (acc, entry) => {
          const min = entry?.main?.temp_min
          const max = entry?.main?.temp_max
          return {
            min: Number.isFinite(min) ? Math.min(acc.min, min) : acc.min,
            max: Number.isFinite(max) ? Math.max(acc.max, max) : acc.max,
          }
        },
        { min: Infinity, max: -Infinity }
      )

      const isoDate = toIsoDate(dayKey)

      return {
        date: isoDate || dayKey,
        icon: middayEntry?.weather?.[0]?.icon || null,
        description: middayEntry?.weather?.[0]?.description || null,
        temperature: {
          min: formatTemp(range.min),
          max: formatTemp(range.max),
        },
      }
    })
    .filter(
      (entry) =>
        entry.temperature.min !== null ||
        entry.temperature.max !== null ||
        Boolean(entry.icon || entry.description)
    )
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
    const [weatherData, forecastData] = await Promise.all([
      fetchFromOpenWeather(buildWeatherUrl(city), 'Failed to fetch weather data'),
      fetchFromOpenWeather(buildForecastUrl(city), 'Failed to fetch forecast data'),
    ])

    const currentWeather = normalizeWeatherPayload(weatherData)
    const forecast = normalizeForecastPayload(forecastData)

    return res.json({
      ...currentWeather,
      forecast,
    })
  } catch (error) {
    console.error('[weather-server] Unexpected error:', error)
    const statusCode = Number.isInteger(error?.status) ? error.status : 500
    const message = error?.message || 'Unexpected error fetching weather data'
    return res.status(statusCode).json({ error: message })
  }
})

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`Weather service listening on http://localhost:${PORT}`)
})
