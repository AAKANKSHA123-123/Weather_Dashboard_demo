# Weather Dashboard

A modern, beautiful weather dashboard built with React and Vite that displays current weather conditions and a 5-day forecast.

## Features

- **Current Weather Display**: View current temperature, feels-like temperature, and weather conditions
- **5-Day Forecast**: See a 5-day weather forecast with dates, weather icons, temperatures (high/low), and conditions
- **City Search**: Search for weather by city name
- **Today's Highlights**: Quick stats including humidity, wind, UV index, visibility, sunrise, and sunset
- **Real-time Data**: Fetches live weather data from OpenWeatherMap API

## Prerequisites

- Node.js (v16 or higher)
- OpenWeatherMap API key ([Get one here](https://openweathermap.org/api))

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the WeatherDashboard directory:
```bash
cp .env.example .env
```

3. Add your OpenWeatherMap API key to the `.env` file:
```
OPENWEATHERMAP_API_KEY=your_api_key_here
PORT=4000
```

## Running the Application

1. Start the backend server:
```bash
npm run server
```

2. In a separate terminal, start the frontend development server:
```bash
npm run dev
```

3. Open your browser to `http://localhost:5173`

## API Endpoints

- `GET /weather?city={cityName}` - Fetch current weather for a city
- `GET /forecast?city={cityName}` - Fetch 5-day forecast for a city
- `GET /health` - Health check endpoint

## Technologies Used

- **Frontend**: React 19, Vite
- **Backend**: Express.js, Node.js
- **API**: OpenWeatherMap API
- **Styling**: Custom CSS with modern design patterns
