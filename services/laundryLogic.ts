import { HourlyWeather, WashCycleType, WashScenario } from '../types';

// Constants
const DRYING_TARGET_UNITS = 300; // Arbitrary units to achieve "Dry"
const MAX_DRYING_HOURS = 48; // Give up if not dry in 2 days

// Cheap rate: 01:30 - 08:30 GMT. 
// Note: Simulating logic based on local time string for simplicity, assuming user is in UK or similar timezone logic.
const isCheapRate = (date: Date): boolean => {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const totalMinutes = hours * 60 + minutes;
  // 01:30 = 90 mins, 08:30 = 510 mins
  return totalMinutes >= 90 && totalMinutes <= 510;
};

const getWashDuration = (cycle: WashCycleType): number => {
  return cycle === WashCycleType.QUICK ? 15 : 150; // 120 + 30 buffer
};

const calculateDryingPower = (hourData: HourlyWeather): number => {
  // Veto: Heavy Rain
  if (hourData.rain > 0.5) return -100; // Soaking wet
  if (hourData.rain > 0.1) return -20; // Getting damp

  let power = 0;

  // 1. Temperature
  // Base 10C. Every degree above is helpful.
  if (hourData.temperature_2m > 10) {
    power += (hourData.temperature_2m - 10) * 2;
  } else {
    power += (hourData.temperature_2m - 10); // Penalty for cold
  }

  // 2. Humidity
  // Low humidity is king.
  power += (100 - hourData.relative_humidity_2m) * 0.8;

  // 3. Wind
  // Helps carry moisture away.
  power += hourData.wind_speed_10m * 1.5;

  // 4. Sun/Clouds
  // Direct sun heats the clothes.
  if (hourData.is_day) {
    power += (100 - hourData.cloud_cover) * 0.5;
  } else {
    // Night penalty (dew/damp air/no radiation)
    power -= 20; 
  }

  return Math.max(-50, power); // Cap negative impact
};

export const calculateWashScenarios = (
  weather: HourlyWeather[],
  cycle: WashCycleType
): WashScenario[] => {
  const scenarios: WashScenario[] = [];
  const washDuration = getWashDuration(cycle);

  // Analyze every hour for the next 5 days
  const cutoff = 5 * 24; 
  const availableHours = weather.slice(0, cutoff);

  availableHours.forEach((startHour, startIndex) => {
    const startTime = new Date(startHour.time);
    
    // Calculate Wash End Time
    // We add duration in minutes to the start time
    const washEndTime = new Date(startTime.getTime() + washDuration * 60000);
    
    // Check Electricity Cost for the WASH period
    // Simple check: does the wash mostly fall in the cheap window?
    // We check the start and end point.
    const startCheap = isCheapRate(startTime);
    const endCheap = isCheapRate(washEndTime);
    const costScore = (startCheap || endCheap) ? 'LOW' : 'HIGH';

    // Calculate Drying
    let currentDryUnits = 0;
    let dryDurationHours = 0;
    let riskFactors: string[] = [];
    let isViable = true;
    
    // Find index in weather array corresponding to washEndTime
    // Since weather is hourly, we find the hour slot after wash finishes
    let dryStartIndex = weather.findIndex(w => new Date(w.time) >= washEndTime);
    if (dryStartIndex === -1) dryStartIndex = startIndex + Math.ceil(washDuration / 60);

    for (let i = dryStartIndex; i < weather.length; i++) {
      if (dryDurationHours > MAX_DRYING_HOURS) {
        riskFactors.push("Takes too long (>48h)");
        isViable = false;
        break;
      }

      const hourData = weather[i];
      const power = calculateDryingPower(hourData);

      // Critical Failure Checks
      if (hourData.rain >= 2.0) {
        riskFactors.push("Heavy rain expected");
        isViable = false; // Hard fail for heavy rain
        break;
      }

      if (power < 0 && currentDryUnits > 50) {
        // If clothes are partly dry but conditions are terrible (rain/damp night), they regress
        currentDryUnits += power; 
      } else if (power > 0) {
        currentDryUnits += power;
      }

      dryDurationHours++;

      if (currentDryUnits >= DRYING_TARGET_UNITS) {
        break;
      }
    }

    if (dryDurationHours > 24 && isViable) {
       riskFactors.push("Slow drying (>24h)");
    }
    
    // If it hasn't finished by end of forecast
    if (currentDryUnits < DRYING_TARGET_UNITS && isViable) {
        riskFactors.push("Forecast ends before dry");
        isViable = false;
    }

    const dryEndTime = new Date(washEndTime.getTime() + dryDurationHours * 3600000);

    // Final Score Calculation (0-100)
    let score = 100;
    if (!isViable) score = 0;
    else {
      // Deduct for duration
      score -= (dryDurationHours * 2); 
      // Deduct for cost
      if (costScore === 'HIGH') score -= 10;
      // Bonus/Penalty for risk
      if (riskFactors.length > 0) score -= 30;
    }

    scenarios.push({
      startTime,
      washDurationMinutes: washDuration,
      washEndTime,
      dryDurationHours,
      dryEndTime,
      dryingScore: Math.max(0, Math.round(score)),
      electricityCostScore: costScore,
      riskFactors: [...new Set(riskFactors)], // Unique
      isViable
    });
  });

  return scenarios;
};
