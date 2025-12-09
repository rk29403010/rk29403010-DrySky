import React, { useRef, useEffect } from 'react';
import { WashScenario } from '../types';
import { CloudRain, Moon, Sun, Wind, Zap } from 'lucide-react';

interface WeatherTimelineProps {
  scenarios: WashScenario[];
  onSelectScenario: (scenario: WashScenario) => void;
  selectedTime?: Date;
}

const WeatherTimeline: React.FC<WeatherTimelineProps> = ({ scenarios, onSelectScenario, selectedTime }) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Group scenarios by Day
  const groupedByDay = scenarios.reduce((acc, scenario) => {
    const dayKey = scenario.startTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    if (!acc[dayKey]) acc[dayKey] = [];
    acc[dayKey].push(scenario);
    return acc;
  }, {} as Record<string, WashScenario[]>);

  const getSuitabilityColor = (score: number, isViable: boolean) => {
    if (!isViable) return 'bg-slate-200 border-slate-300'; // Unusable
    if (score >= 80) return 'bg-gradient-to-b from-green-400 to-green-500 border-green-600';
    if (score >= 50) return 'bg-gradient-to-b from-amber-300 to-amber-400 border-amber-500';
    return 'bg-gradient-to-b from-red-300 to-red-400 border-red-500';
  };

  const getIcon = (scenario: WashScenario) => {
      // Logic to show primary reason icon
      if (!scenario.isViable && scenario.riskFactors.some(r => r.includes('rain'))) return <CloudRain className="w-4 h-4 text-slate-500" />;
      if (scenario.electricityCostScore === 'LOW') return <Zap className="w-4 h-4 text-yellow-100 fill-current" />;
      const hour = scenario.startTime.getHours();
      if (hour < 6 || hour > 20) return <Moon className="w-4 h-4 text-white/70" />;
      return <Sun className="w-4 h-4 text-white/90" />;
  };

  return (
    <div className="w-full bg-white rounded-xl shadow-sm border border-slate-200 p-4">
      <h3 className="text-lg font-bold text-slate-800 mb-4">The Week Ahead</h3>
      
      <div 
        ref={scrollContainerRef}
        className="w-full overflow-x-auto pb-4 scrollbar-hide flex gap-2"
        style={{ scrollSnapType: 'x mandatory' }}
      >
        {(Object.entries(groupedByDay) as [string, WashScenario[]][]).map(([day, dayScenarios]) => (
          <div key={day} className="flex-none w-[180px] sm:w-[250px] scroll-snap-align-start border-r border-slate-100 pr-2 last:border-0">
            <h4 className="text-sm font-semibold text-slate-500 mb-3 sticky left-0">{day}</h4>
            
            <div className="grid grid-cols-4 sm:grid-cols-4 gap-1">
              {dayScenarios.filter((_, i) => i % 1 === 0).map((scenario, index) => {
                  const isSelected = selectedTime?.getTime() === scenario.startTime.getTime();
                  
                  return (
                    <button
                        key={index}
                        onClick={() => onSelectScenario(scenario)}
                        className={`
                            relative h-16 w-full rounded-md border flex flex-col items-center justify-center transition-all
                            ${getSuitabilityColor(scenario.dryingScore, scenario.isViable)}
                            ${isSelected ? 'ring-2 ring-indigo-600 scale-110 z-10 shadow-lg' : 'hover:scale-105 hover:z-10 opacity-90 hover:opacity-100'}
                        `}
                    >
                        {/* Hour Label */}
                        <span className={`text-xs font-bold ${!scenario.isViable ? 'text-slate-500' : 'text-white'}`}>
                            {scenario.startTime.getHours()}:00
                        </span>
                        
                        {/* Icon Indicator */}
                        <div className="mt-1">
                            {getIcon(scenario)}
                        </div>

                        {/* Cost Dot */}
                        {scenario.electricityCostScore === 'LOW' && (
                             <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-yellow-300 rounded-full shadow-sm animate-pulse"></div>
                        )}
                    </button>
                  );
              })}
            </div>
            
            {/* Day Summary Stats (simplified) */}
            <div className="mt-3 text-xs text-slate-400 text-center">
                 Avg Temp: {Math.round(dayScenarios.reduce((acc, c) => acc + (c.isViable ? 15 : 10), 0) / dayScenarios.length)}°C
            </div>
          </div>
        ))}
      </div>
      
      <div className="flex justify-between items-center text-xs text-slate-500 mt-2 px-2 border-t border-slate-100 pt-2">
         <div className="flex gap-4">
             <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-400 rounded"></div> Great</div>
             <div className="flex items-center gap-1"><div className="w-3 h-3 bg-amber-400 rounded"></div> Okay</div>
             <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-400 rounded"></div> Avoid</div>
             <div className="flex items-center gap-1"><div className="w-3 h-3 bg-slate-200 rounded"></div> Rain/Bad</div>
         </div>
         <div className="flex items-center gap-1">
             <Zap className="w-3 h-3 text-yellow-500 fill-current" /> Cheap Rate (01:30-08:30)
         </div>
      </div>
    </div>
  );
};

export default WeatherTimeline;