const axios = require('axios');

module.exports = {
    name: 'weather',
    description: 'Get weather information for a city',
    usage: '!weather <city>',
    aliases: ['w', 'temp', 'forecast', 'climate'],
    adminOnly: false,
    ownerOnly: false,
    cooldown: 3000,
    
    async execute(args, context, bot) {
        try {
            if (args.length === 0) {
                return { error: '❌ Please provide a city name. Example: !weather London' };
            }

            const city = args.join(' ');
            const apiKey = process.env.WEATHER_API_KEY || 'demo'; // Get from environment or use demo
            
            // Using Open-Meteo API (Free, No API Key Required)
            const geocodingUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
            
            // Get city coordinates
            const geoResponse = await axios.get(geocodingUrl, { timeout: 10000 });
            
            if (!geoResponse.data.results || geoResponse.data.results.length === 0) {
                return { error: `❌ City "${city}" not found. Please check the spelling.` };
            }

            const location = geoResponse.data.results[0];
            const { latitude, longitude, name, country } = location;

            // Get weather data
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum&timezone=auto&forecast_days=7`;
            
            const weatherResponse = await axios.get(weatherUrl, { timeout: 10000 });
            const current = weatherResponse.data.current;
            const daily = weatherResponse.data.daily;
            const timezone = weatherResponse.data.timezone;

            // Convert weather code to description
            const weatherDesc = this.getWeatherDescription(current.weather_code);
            
            // Convert temperature to Celsius and Fahrenheit
            const tempC = Math.round(current.temperature_2m);
            const tempF = Math.round((current.temperature_2m * 9/5) + 32);
            const windSpeed = Math.round(current.wind_speed_10m);
            const humidity = current.relative_humidity_2m;

            // Build weather message
            let message = `🌍 *Weather Dashboard*\n\n`;
            message += `📍 Location: ${name}, ${country}\n`;
            message += `🕐 Timezone: ${timezone}\n\n`;
            
            message += `🌡️ *Current Weather*\n`;
            message += `Temperature: ${tempC}°C (${tempF}°F)\n`;
            message += `${this.getWeatherEmoji(current.weather_code)} Condition: ${weatherDesc}\n`;
            message += `💨 Wind Speed: ${windSpeed} km/h\n`;
            message += `💧 Humidity: ${humidity}%\n\n`;

            message += `📅 *7-Day Forecast*\n`;
            for (let i = 0; i < Math.min(7, daily.time.length); i++) {
                const date = daily.time[i];
                const maxTemp = Math.round(daily.temperature_2m_max[i]);
                const minTemp = Math.round(daily.temperature_2m_min[i]);
                const code = daily.weather_code[i];
                const precip = daily.precipitation_sum[i];
                
                message += `\n${this.getWeatherEmoji(code)} ${date}\n`;
                message += `High: ${maxTemp}°C | Low: ${minTemp}°C\n`;
                message += `Condition: ${this.getWeatherDescription(code)}\n`;
                if (precip > 0) {
                    message += `🌧️ Precipitation: ${precip}mm\n`;
                }
            }

            return { message };
        } catch (error) {
            if (error.code === 'ECONNABORTED') {
                return { error: '❌ Request timeout. Please try again.' };
            }
            return { error: `❌ Weather error: ${error.message}` };
        }
    },

    getWeatherEmoji(code) {
        // WMO Weather interpretation codes
        if (code === 0) return '☀️'; // Clear sky
        if (code === 1 || code === 2) return '🌤️'; // Mainly clear
        if (code === 3) return '☁️'; // Overcast
        if (code === 45 || code === 48) return '🌫️'; // Foggy
        if (code === 51 || code === 53 || code === 55) return '🌧️'; // Drizzle
        if (code === 61 || code === 63 || code === 65) return '🌧️'; // Rain
        if (code === 71 || code === 73 || code === 75 || code === 77) return '❄️'; // Snow
        if (code === 80 || code === 81 || code === 82) return '⛈️'; // Rain showers
        if (code === 85 || code === 86) return '❄️'; // Snow showers
        if (code === 95 || code === 96 || code === 99) return '⛈️'; // Thunderstorm
        return '🌍';
    },

    getWeatherDescription(code) {
        // WMO Weather interpretation codes
        const descriptions = {
            0: 'Clear sky',
            1: 'Mainly clear',
            2: 'Partly cloudy',
            3: 'Overcast',
            45: 'Foggy',
            48: 'Depositing rime fog',
            51: 'Light drizzle',
            53: 'Moderate drizzle',
            55: 'Dense drizzle',
            61: 'Slight rain',
            63: 'Moderate rain',
            65: 'Heavy rain',
            71: 'Slight snow',
            73: 'Moderate snow',
            75: 'Heavy snow',
            77: 'Snow grains',
            80: 'Slight rain showers',
            81: 'Moderate rain showers',
            82: 'Violent rain showers',
            85: 'Slight snow showers',
            86: 'Heavy snow showers',
            95: 'Thunderstorm',
            96: 'Thunderstorm with slight hail',
            99: 'Thunderstorm with heavy hail'
        };
        return descriptions[code] || 'Unknown';
    }
};
