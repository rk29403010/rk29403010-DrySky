import React, { useState, useEffect } from 'react';
import { UserSettings, WashCycleType, WeatherData } from './types';
import { DEFAULT_LOCATION, fetchForecast } from './services/weatherService';
import SettingsPanel from './components/SettingsPanel';
import Dashboard from './components/Dashboard';
import { Droplets, Loader2, RefreshCw } from 'lucide-react';

const App: React.FC = () => {
  const [settings, setSettings] = useState<UserSettings>({
    washCycle: WashCycleType.SYNTHETIC, // Default to the longer, safer cycle
    useHeatedAirerFallback: false,
    location: DEFAULT_LOCATION
  });

  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchForecast(settings.location.latitude, settings.location.longitude);
      if (data) {
        setWeatherData(data);
      } else {
        setError("Unable to fetch weather data.");
      }
    } catch (e) {
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // Reload weather when location changes
  useEffect(() => {
    loadWeather();
  }, [settings.location]);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* App Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
               <Droplets className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none">DrySky</h1>
              <span className="text-xs text-slate-500 font-medium">Smart Laundry Planner</span>
            </div>
          </div>
          
          <button 
            onClick={loadWeather} 
            disabled={loading}
            className="p-2 text-slate-400 hover:text-indigo-600 transition-colors rounded-full hover:bg-slate-50"
            title="Refresh Forecast"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        
        <SettingsPanel 
          settings={settings} 
          onUpdate={setSettings} 
        />

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
             <Loader2 className="w-10 h-10 animate-spin mb-4 text-indigo-500" />
             <p>Analyzing sky conditions...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 p-6 rounded-xl border border-red-100 text-center">
            <p className="font-bold">Error loading forecast</p>
            <p className="text-sm mt-2">{error}</p>
            <button onClick={loadWeather} className="mt-4 px-4 py-2 bg-red-100 hover:bg-red-200 rounded-lg text-sm font-semibold transition-colors">Try Again</button>
          </div>
        ) : weatherData ? (
          <Dashboard weather={weatherData.hourly} settings={settings} />
        ) : null}

      </main>
      
      {/* Footer Info */}
      <footer className="max-w-4xl mx-auto px-4 text-center text-slate-400 text-xs py-6">
        <p>Weather data provided by Open-Meteo. No API key required.</p>
        <p className="mt-1">Calculations are estimates. Always check the sky before hanging out!</p>
      </footer>
    </div>
  );
};

export default App;
