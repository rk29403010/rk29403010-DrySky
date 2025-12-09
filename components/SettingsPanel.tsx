import React, { useState, useEffect } from 'react';
import { GeoLocation, UserSettings, WashCycleType } from '../types';
import { searchLocations, DEFAULT_LOCATION } from '../services/weatherService';
import { MapPin, Search, Timer, Zap, Loader2 } from 'lucide-react';

interface SettingsPanelProps {
  settings: UserSettings;
  onUpdate: (newSettings: UserSettings) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onUpdate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeoLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length > 2) {
        setIsSearching(true);
        const results = await searchLocations(searchQuery);
        setSearchResults(results);
        setIsSearching(false);
      } else {
        setSearchResults([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleLocationSelect = (loc: GeoLocation) => {
    onUpdate({ ...settings, location: loc });
    setSearchQuery('');
    setSearchResults([]);
    setShowSearch(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6">
      
      {/* Header / Location Display */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
             <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">{settings.location.name}</h2>
            <p className="text-xs text-slate-500">Forecasting for optimal drying</p>
          </div>
        </div>
        
        <button 
           onClick={() => setShowSearch(!showSearch)}
           className="text-sm text-indigo-600 font-semibold hover:underline"
        >
            Change Location
        </button>
      </div>

      {/* Location Search Dropdown */}
      {showSearch && (
        <div className="mb-6 relative">
          <div className="relative">
             <Search className="absolute left-3 top-2.5 text-slate-400 w-4 h-4" />
             <input
               type="text"
               placeholder="Search city..."
               className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
             />
             {isSearching && <Loader2 className="absolute right-3 top-2.5 w-4 h-4 animate-spin text-slate-400" />}
          </div>
          
          {searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg shadow-xl mt-1 z-20 max-h-48 overflow-y-auto">
              {searchResults.map((res, idx) => (
                <button
                  key={idx}
                  onClick={() => handleLocationSelect(res)}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-sm border-b last:border-0"
                >
                  <span className="font-bold text-slate-700">{res.name}</span>
                  <span className="text-slate-500 ml-2 text-xs">{res.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Cycle Selector */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-slate-500 uppercase">Wash Cycle</label>
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => onUpdate({ ...settings, washCycle: WashCycleType.QUICK })}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                settings.washCycle === WashCycleType.QUICK ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Zap className="w-4 h-4" /> Quick (15m)
            </button>
            <button
              onClick={() => onUpdate({ ...settings, washCycle: WashCycleType.SYNTHETIC })}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                settings.washCycle === WashCycleType.SYNTHETIC ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Timer className="w-4 h-4" /> Synthetics (~2.5h)
            </button>
          </div>
        </div>

        {/* Info Block (Cheap Rate) */}
        <div className="flex flex-col gap-2">
           <label className="text-xs font-bold text-slate-500 uppercase">Electricity Rate</label>
           <div className="flex items-center justify-between p-2 px-3 bg-green-50 border border-green-100 rounded-lg">
              <span className="text-sm text-green-800 font-medium">Economy 7 Active</span>
              <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded font-bold">01:30 - 08:30</span>
           </div>
        </div>

      </div>
    </div>
  );
};

export default SettingsPanel;
