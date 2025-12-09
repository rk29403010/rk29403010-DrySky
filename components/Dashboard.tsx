import React, { useMemo, useState } from 'react';
import { UserSettings, WashScenario, HourlyWeather } from '../types';
import { calculateWashScenarios } from '../services/laundryLogic';
import { AlertCircle, Clock, CloudRain, Coins, Sun, Wind, CheckCircle2 } from 'lucide-react';
import WeatherTimeline from './WeatherTimeline';
import { Area, AreaChart, ResponsiveContainer, YAxis, Tooltip } from 'recharts';

interface DashboardProps {
  weather: HourlyWeather[];
  settings: UserSettings;
}

const Dashboard: React.FC<DashboardProps> = ({ weather, settings }) => {
  const [selectedScenario, setSelectedScenario] = useState<WashScenario | null>(null);

  const scenarios = useMemo(() => {
    return calculateWashScenarios(weather, settings.washCycle);
  }, [weather, settings.washCycle]);

  // Find the single best upcoming slot (highest score) within the next 48 hours
  const bestScenario = useMemo(() => {
    const now = new Date().getTime();
    const upcoming = scenarios.filter(s => s.startTime.getTime() > now);
    if (upcoming.length === 0) return null;
    return upcoming.reduce((prev, current) => (prev.dryingScore > current.dryingScore) ? prev : current);
  }, [scenarios]);

  // Data for the mini sparkline chart
  const chartData = useMemo(() => {
    return scenarios.slice(0, 48).map(s => ({
      time: s.startTime,
      score: s.dryingScore,
      cost: s.electricityCostScore === 'LOW' ? 10 : 0
    }));
  }, [scenarios]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 50) return 'text-amber-500';
    return 'text-red-500';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-100 border-green-200';
    if (score >= 50) return 'bg-amber-100 border-amber-200';
    return 'bg-red-100 border-red-200';
  };

  return (
    <div className="space-y-6">
      
      {/* Best Time Recommendation Card */}
      {bestScenario && (
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-blue-400 to-indigo-600"></div>
          <div className="p-6">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-4">
              <Sun className="text-amber-500 w-6 h-6" />
              Best Time to Wash
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Timing */}
              <div className="flex flex-col">
                <span className="text-sm text-slate-500 uppercase tracking-wider font-semibold">Start Machine</span>
                <span className="text-3xl font-bold text-slate-900 mt-1">
                  {bestScenario.startTime.toLocaleTimeString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="text-sm text-slate-600 mt-2 flex items-center gap-1">
                   <Clock className="w-4 h-4" />
                   Wash duration: {bestScenario.washDurationMinutes}m
                </span>
              </div>

              {/* Outcome */}
              <div className="flex flex-col">
                <span className="text-sm text-slate-500 uppercase tracking-wider font-semibold">Estimated Dry By</span>
                <span className="text-3xl font-bold text-indigo-600 mt-1">
                  {bestScenario.dryEndTime.toLocaleTimeString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="text-sm text-slate-600 mt-2 flex items-center gap-1">
                   <Wind className="w-4 h-4" />
                   Total time: {((bestScenario.dryEndTime.getTime() - bestScenario.startTime.getTime()) / 3600000).toFixed(1)} hrs
                </span>
              </div>

              {/* Score & Cost */}
              <div className="flex flex-col justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${bestScenario.electricityCostScore === 'LOW' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                    {bestScenario.electricityCostScore === 'LOW' ? 'CHEAP RATE' : 'STD RATE'}
                  </span>
                  {bestScenario.dryingScore > 80 && (
                     <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                       FAST DRY
                     </span>
                  )}
                </div>
                <div className="mt-2">
                    <p className="text-sm text-slate-500">Confidence Score</p>
                    <div className="w-full bg-slate-200 rounded-full h-2.5 mt-1">
                      <div className={`h-2.5 rounded-full ${bestScenario.dryingScore >= 80 ? 'bg-green-500' : 'bg-amber-500'}`} style={{ width: `${bestScenario.dryingScore}%` }}></div>
                    </div>
                </div>
              </div>

            </div>
          </div>
          
          {/* Mini Viz */}
          <div className="h-16 w-full bg-slate-50 border-t border-slate-100">
             <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="score" stroke="#10b981" fillOpacity={1} fill="url(#colorScore)" strokeWidth={2} />
                </AreaChart>
             </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Selected Scenario Details (If clicked from timeline) */}
      {selectedScenario && selectedScenario !== bestScenario && (
        <div className={`p-4 rounded-lg border-l-4 shadow-sm transition-all ${getScoreBg(selectedScenario.dryingScore)}`}>
            <div className="flex justify-between items-start">
               <div>
                  <h3 className="font-bold text-lg text-slate-800">Selected: {selectedScenario.startTime.toLocaleTimeString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</h3>
                  <p className="text-slate-600 text-sm mt-1">Expected dry by: {selectedScenario.dryEndTime.toLocaleTimeString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                  {selectedScenario.riskFactors.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedScenario.riskFactors.map((risk, i) => (
                        <span key={i} className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 bg-white/50 text-red-600 rounded">
                          <AlertCircle className="w-3 h-3" /> {risk}
                        </span>
                      ))}
                    </div>
                  )}
                  {selectedScenario.isViable && selectedScenario.riskFactors.length === 0 && (
                      <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 bg-white/50 text-green-700 rounded">
                          <CheckCircle2 className="w-3 h-3" /> Excellent conditions
                      </div>
                  )}
               </div>
               <div className="text-right">
                  <div className={`text-2xl font-bold ${getScoreColor(selectedScenario.dryingScore)}`}>{selectedScenario.dryingScore}/100</div>
                  <div className="text-xs text-slate-500 uppercase font-semibold mt-1">Suitability</div>
                  {selectedScenario.electricityCostScore === 'LOW' && (
                     <div className="mt-2 flex items-center justify-end gap-1 text-green-600 text-xs font-bold">
                        <Coins className="w-3 h-3" /> Save Money
                     </div>
                  )}
               </div>
            </div>
        </div>
      )}

      <WeatherTimeline 
        scenarios={scenarios} 
        onSelectScenario={setSelectedScenario} 
        selectedTime={selectedScenario?.startTime}
      />
    </div>
  );
};

export default Dashboard;
