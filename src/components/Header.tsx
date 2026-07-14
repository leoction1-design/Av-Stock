/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Layers, Calendar, ShieldCheck } from 'lucide-react';

export default function Header() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000); // Update every 10 seconds is plenty
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date: Date) => {
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'short', 
      day: 'numeric', 
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    };
    return date.toLocaleDateString('es-CO', options);
  };

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand Logo & Name */}
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-tr from-orange-500 to-amber-600 rounded-xl shadow-lg shadow-orange-500/20 flex items-center justify-center">
            <Layers className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg tracking-tight bg-gradient-to-r from-white via-orange-100 to-amber-400 bg-clip-text text-transparent">
              AV-Stock Co
            </h1>
            <p className="text-[10px] font-mono text-orange-400 uppercase tracking-widest leading-none mt-0.5">
              Event Logistics • Colombia
            </p>
          </div>
        </div>

        {/* Date, Time & Status */}
        <div className="flex items-center space-x-4">
          {/* Live Clock & Date */}
          <div className="hidden sm:flex items-center text-xs text-slate-400 space-x-2 bg-slate-900/60 border border-slate-800/50 px-3 py-1.5 rounded-lg">
            <Calendar className="w-3.5 h-3.5 text-orange-500" />
            <span className="font-mono text-[11px] capitalize">{formatDate(currentTime)}</span>
          </div>

          {/* Connected/Online Indicator */}
          <div className="flex items-center space-x-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-[10px] font-mono text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>SISTEMA ACTIVO</span>
          </div>
        </div>

      </div>
    </header>
  );
}
