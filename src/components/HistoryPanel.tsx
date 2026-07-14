/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  History, ArrowUpRight, ArrowDownLeft, RefreshCw, Clock, User, 
  MapPin, Clipboard, Search, AlertCircle, X, Trash2
} from 'lucide-react';
import { RegistroMovimiento } from '../types';

interface HistoryPanelProps {
  logs: RegistroMovimiento[];
  onClearLogs?: () => void;
}

export default function HistoryPanel({ logs, onClearLogs }: HistoryPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'Todos' | 'Entrada' | 'Salida' | 'Cambio de Estado'>('Todos');

  // Filtrado de historial
  const filteredLogs = logs.filter((log) => {
    const matchesSearch = log.nombreItem.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          log.responsable.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (log.notas && log.notas.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesType = filterType === 'Todos' || log.tipoMovimiento === filterType;

    return matchesSearch && matchesType;
  });

  const getMovementBadge = (tipo: 'Entrada' | 'Salida' | 'Cambio de Estado') => {
    switch (tipo) {
      case 'Entrada':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ArrowDownLeft className="w-3 h-3 mr-1" />
            Ingreso
          </span>
        );
      case 'Salida':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <ArrowUpRight className="w-3 h-3 mr-1" />
            Despacho
          </span>
        );
      case 'Cambio de Estado':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <RefreshCw className="w-3 h-3 mr-1 animate-spin-slow" />
            Transición
          </span>
        );
    }
  };

  const formatFechaColombia = (fechaStr: string) => {
    try {
      const d = new Date(fechaStr);
      return d.toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return fechaStr;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* 1. Panel de Controles */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-md font-display font-semibold text-slate-100 flex items-center space-x-2">
              <History className="w-5 h-5 text-orange-400" />
              <span>Bitácora de Movimientos</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Trazabilidad en tiempo real de entradas, despachos y reparaciones en Colombia.
            </p>
          </div>

          {onClearLogs && logs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if(window.confirm('¿Está seguro de reiniciar el historial de movimientos?')) {
                  onClearLogs();
                }
              }}
              className="text-xs text-slate-500 hover:text-red-400 px-3 py-1.5 border border-slate-800 hover:border-red-500/20 rounded-xl bg-slate-950/20 transition-all w-fit flex items-center space-x-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpiar Historial</span>
            </button>
          )}
        </div>

        {/* Inputs de Búsqueda y Filtro */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="Buscar por equipo, técnico, notas o ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800/80 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pb-1 md:pb-0 shrink-0">
            {['Todos', 'Entrada', 'Salida', 'Cambio de Estado'].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type as any)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                  filterType === type 
                    ? 'bg-orange-500/10 text-orange-400 border-orange-500/40'
                    : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {type === 'Todos' ? 'Todos' : type === 'Entrada' ? 'Ingresos' : type === 'Salida' ? 'Despachos' : 'Cambios'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Timeline List */}
      <div className="space-y-3.5">
        {filteredLogs.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-slate-800/50 rounded-xl flex items-center justify-center mx-auto text-slate-500">
              <History className="w-6 h-6" />
            </div>
            <p className="text-slate-400 font-medium text-sm">Sin registros en la bitácora</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Los cambios de ubicación, despachos o ingresos que realices se registrarán automáticamente en este historial.
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div 
              key={log.id} 
              className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 transition-colors shadow-sm flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              {/* Información Principal del Log */}
              <div className="space-y-3 flex-1 min-w-0">
                
                {/* Header del Log (ID, Movimiento, Fecha) */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-500 font-semibold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {log.id}
                  </span>
                  {getMovementBadge(log.tipoMovimiento)}
                  <span className="text-[10px] text-slate-500 font-mono flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1" />
                    {formatFechaColombia(log.fecha)}
                  </span>
                </div>

                {/* Ítem Nombre & Cantidad */}
                <div>
                  <h3 className="text-sm font-bold text-white tracking-tight leading-snug">
                    {log.nombreItem}
                  </h3>
                  <p className="text-xs text-orange-400 font-mono mt-0.5 font-semibold">
                    Cantidad afectada: {log.cantidad} {log.cantidad === 1 ? 'unidad' : 'unidades'}
                  </p>
                </div>

                {/* Ruta de Movimiento (Origen -> Destino) */}
                {(log.origen || log.destino) && (
                  <div className="flex flex-wrap items-center text-xs text-slate-400 gap-1.5 bg-slate-950/40 p-2 rounded-xl w-fit border border-slate-800/50">
                    {log.origen && (
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        <span>{log.origen.split(' ')[0]}</span>
                      </div>
                    )}
                    {log.origen && log.destino && (
                      <span className="text-slate-600 font-bold px-1">→</span>
                    )}
                    {log.destino && (
                      <div className="flex items-center space-x-1 font-medium text-slate-200">
                        <MapPin className="w-3 h-3 text-orange-400" />
                        <span>{log.destino.split(' ')[0]}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Notas del Técnico */}
                {log.notas && (
                  <div className="flex items-start space-x-1.5 text-xs text-slate-400 italic bg-slate-950/20 p-2.5 rounded-xl border border-slate-800/30">
                    <Clipboard className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
                    <p className="leading-relaxed">“{log.notas}”</p>
                  </div>
                )}

              </div>

              {/* Responsable a cargo */}
              <div className="md:text-right shrink-0 border-t md:border-t-0 border-slate-800/60 pt-3 md:pt-0">
                <span className="text-[10px] font-mono text-slate-500 block uppercase tracking-wider">Técnico Operador</span>
                <div className="flex items-center md:justify-end text-xs font-semibold text-slate-200 mt-1">
                  <User className="w-3.5 h-3.5 text-orange-500 mr-1.5 shrink-0" />
                  <span>{log.responsable}</span>
                </div>
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
}
