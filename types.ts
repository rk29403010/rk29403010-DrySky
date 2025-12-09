export interface GeoLocation {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
}

export interface HourlyWeather {
  time: string; // ISO string
  temperature_2m: number;
  relative_humidity_2m: number;
  precipitation: number;
  rain: number;
  cloud_cover: number;
  wind_speed_10m: number;
  is_day: number;
}

export interface WeatherData {
  hourly: HourlyWeather[];
  current_weather: {
    temperature: number;
    windspeed: number;
    weathercode: number;
    is_day: number;
    time: string;
  };
}

export enum WashCycleType {
  QUICK = 'QUICK', // 15 mins
  SYNTHETIC = 'SYNTHETIC', // 2 hours
}

export interface WashScenario {
  startTime: Date;
  washDurationMinutes: number;
  washEndTime: Date;
  dryDurationHours: number; // Estimated
  dryEndTime: Date;
  dryingScore: number; // 0-100
  electricityCostScore: 'LOW' | 'HIGH';
  riskFactors: string[];
  isViable: boolean;
}

export interface UserSettings {
  washCycle: WashCycleType;
  useHeatedAirerFallback: boolean;
  location: GeoLocation;
}
