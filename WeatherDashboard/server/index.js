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

const extractDailyForecast = (list = []) => {
  if (!Array.isArray(list)) {
    return []
  }

  const middaySnapshots = list.filter((entry) => entry?.dt_txt?.includes('12:00:00'))
  const source = middaySnapshots.length >= 5 ? middaySnapshots : list

  return source.slice(0, 5).map((entry) => ({
    timestamp: entry?.dt ? entry.dt * 1000 : null,
    isoDate: entry?.dt ? new Date(entry.dt * 1000).toISOString() : entry?.dt_txt,
    dateLabel: entry?.dt_txt?.split(' ')?.[0],
    condition: entry?.weather?.[0]?.description,
    icon: entry?.weather?.[0]?.icon,
    temperature: {
      current: entry?.main?.temp,
      feelsLike: entry?.main?.feels_like,
      min: entry?.main?.temp_min,
      max: entry?.main?.temp_max,
    },
  }))
}

const normalizeForecastPayload = (data) => ({
  city: data?.city?.name,
  country: data?.city?.country,
  timezoneOffset: data?.city?.timezone,
  fetchedAt: new Date().toISOString(),
  source: 'openweathermap',
  days: extractDailyForecast(data?.list),
})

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
    const payload = await response.json().catch(() => ({}))

    if (!response.ok) {
      const message = payload?.message || 'Failed to fetch forecast data'
      return res.status(response.status).json({ error: message })
    }

    return res.json(normalizeForecastPayload(payload))
  } catch (error) {
    console.error('[weather-server] Unexpected error:', error)
    return res
      .status(500)
      .json({ error: 'Unexpected error fetching forecast data' })
  }
})

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`Weather service listening on http://localhost:${PORT}`)
})
