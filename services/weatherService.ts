import { GeoLocation, WeatherData, HourlyWeather } from '../types';

// Default location: Cantley, NR13 3SF
export const DEFAULT_LOCATION: GeoLocation = {
  name: "Cantley",
  latitude: 52.576,
  longitude: 1.514,
  country: "UK"
};

export const searchLocations = async (query: string): Promise<GeoLocation[]> => {
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`
    );
    const data = await response.json();
    if (!data.results) return [];
    
    return data.results.map((res: any) => ({
      name: res.name,
      latitude: res.latitude,
      longitude: res.longitude,
      country: res.country
    }));
  } catch (error) {
    console.error("Geocoding failed", error);
    return [];
  }
};

export const fetchForecast = async (lat: number, lon: number): Promise<WeatherData | null> => {
  try {
    // Fetching hourly data for next 7 days
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,relative_humidity_2m,precipitation,rain,cloud_cover,wind_speed_10m,is_day&current_weather=true&timezone=auto`
    );
    
    const data = await response.json();
    
    if (!data.hourly) throw new Error("Invalid API response");

    // Transform parallel arrays into array of objects
    const hourlyData: HourlyWeather[] = data.hourly.time.map((t: string, index: number) => ({
      time: t,
      temperature_2m: data.hourly.temperature_2m[index],
      relative_humidity_2m: data.hourly.relative_humidity_2m[index],
      precipitation: data.hourly.precipitation[index],
      rain: data.hourly.rain[index],
      cloud_cover: data.hourly.cloud_cover[index],
      wind_speed_10m: data.hourly.wind_speed_10m[index],
      is_day: data.hourly.is_day[index]
    }));

    return {
      hourly: hourlyData,
      current_weather: data.current_weather
    };

  } catch (error) {
    console.error("Weather fetch failed", error);
    return null;
  }
};
