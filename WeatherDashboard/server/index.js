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

const normalizeForecastPayload = (data) => {
  // Group forecasts by date and get daily forecasts
  const forecastsByDate = {}
  
  data?.list?.forEach((item) => {
    const date = new Date(item.dt * 1000)
    const dateKey = date.toDateString()
    
    if (!forecastsByDate[dateKey]) {
      forecastsByDate[dateKey] = {
        date: date.toISOString(),
        dateKey,
        temps: [],
        conditions: [],
        icons: [],
      }
    }
    
    forecastsByDate[dateKey].temps.push(item.main.temp)
    forecastsByDate[dateKey].conditions.push(item.weather[0]?.description)
    forecastsByDate[dateKey].icons.push(item.weather[0]?.icon)
  })
  
  // Convert to array and process each day
  const dailyForecasts = Object.values(forecastsByDate)
    .map((day) => {
      // Get the most common condition and icon for the day
      const mostCommonIcon = day.icons.reduce((a, b, i, arr) =>
        arr.filter(v => v === a).length >= arr.filter(v => v === b).length ? a : b
      )
      const mostCommonCondition = day.conditions.reduce((a, b, i, arr) =>
        arr.filter(v => v === a).length >= arr.filter(v => v === b).length ? a : b
      )
      
      return {
        date: day.date,
        dateKey: day.dateKey,
        icon: mostCommonIcon,
        condition: mostCommonCondition,
        temperature: {
          min: Math.min(...day.temps),
          max: Math.max(...day.temps),
        },
      }
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5) // Get 5 days
  
  return {
    city: data?.city?.name,
    country: data?.city?.country,
    coordinates: data?.city?.coord,
    forecasts: dailyForecasts,
    fetchedAt: new Date().toISOString(),
    source: 'openweathermap',
  }
}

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
