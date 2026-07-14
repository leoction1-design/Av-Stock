/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Camera, Layers, History, Sparkles, Smartphone, Monitor, Wifi, Battery, Signal } from 'lucide-react';
import { ItemInventario, RegistroMovimiento, CategoriaItem, EstadoItem, MuestraEntrenamiento } from './types';
import { INVENTARIO_INICIAL, HISTORIAL_INICIAL, MUESTRAS_PREDETERMINADAS } from './data';
import Header from './components/Header';
import ScannerPanel from './components/ScannerPanel';
import InventoryPanel from './components/InventoryPanel';
import HistoryPanel from './components/HistoryPanel';
import TrainingPanel from './components/TrainingPanel';

export default function App() {
  const [activeTab, setActiveTab] = useState<'scan' | 'inventory' | 'training' | 'history'>('scan');
  const [items, setItems] = useState<ItemInventario[]>([]);
  const [logs, setLogs] = useState<RegistroMovimiento[]>([]);
  const [muestras, setMuestras] = useState<MuestraEntrenamiento[]>([]);
  const [isMobileFrame, setIsMobileFrame] = useState(true);

  // Inicializar estado desde LocalStorage o semilla de datos
  useEffect(() => {
    const storedItems = localStorage.getItem('av_stock_items');
    const storedLogs = localStorage.getItem('av_stock_logs');
    const storedMuestras = localStorage.getItem('av_stock_muestras');

    if (storedItems) {
      setItems(JSON.parse(storedItems));
    } else {
      setItems(INVENTARIO_INICIAL);
      localStorage.setItem('av_stock_items', JSON.stringify(INVENTARIO_INICIAL));
    }

    if (storedLogs) {
      setLogs(JSON.parse(storedLogs));
    } else {
      setLogs(HISTORIAL_INICIAL);
      localStorage.setItem('av_stock_logs', JSON.stringify(HISTORIAL_INICIAL));
    }

    if (storedMuestras) {
      setMuestras(JSON.parse(storedMuestras));
    } else {
      setMuestras(MUESTRAS_PREDETERMINADAS);
      localStorage.setItem('av_stock_muestras', JSON.stringify(MUESTRAS_PREDETERMINADAS));
    }
  }, []);

  // Guardar en LocalStorage cada vez que cambien los datos
  const saveItems = (newItems: ItemInventario[]) => {
    setItems(newItems);
    localStorage.setItem('av_stock_items', JSON.stringify(newItems));
  };

  const saveLogs = (newLogs: RegistroMovimiento[]) => {
    setLogs(newLogs);
    localStorage.setItem('av_stock_logs', JSON.stringify(newLogs));
  };

  const saveMuestras = (newMuestras: MuestraEntrenamiento[]) => {
    setMuestras(newMuestras);
    localStorage.setItem('av_stock_muestras', JSON.stringify(newMuestras));
  };

  // Funciones para base de conocimiento / muestras de entrenamiento
  const handleAddMuestra = (nueva: Omit<MuestraEntrenamiento, 'id' | 'fechaAgregado'>) => {
    const maxNum = muestras.reduce((max, m) => {
      const match = m.id.match(/^REF-M(\d+)$/);
      if (match) {
        const num = parseInt(match[1]);
        return num > max ? num : max;
      }
      return max;
    }, 10);

    const nextId = `REF-M${maxNum + 1}`;
    const nuevaMuestra: MuestraEntrenamiento = {
      ...nueva,
      id: nextId,
      fechaAgregado: new Date().toISOString().slice(0, 10)
    };

    const updatedMuestras = [nuevaMuestra, ...muestras];
    saveMuestras(updatedMuestras);
  };

  const handleDeleteMuestra = (id: string) => {
    const updatedMuestras = muestras.filter(m => m.id !== id);
    saveMuestras(updatedMuestras);
  };

  const handleResetPredeterminadas = () => {
    saveMuestras(MUESTRAS_PREDETERMINADAS);
  };

  // 1. Agregar nuevo ítem (desde Escáner AI o manual)
  const handleAddItem = (nuevo: {
    nombre: string;
    categoria: CategoriaItem;
    cantidad: number;
    estado: EstadoItem;
    responsable: string;
    ubicacion: string;
    estadoFisico: string;
    codigoPlaca?: string;
    ubicacionGeorreferenciada?: string;
  }) => {
    // Generar ID único
    const maxNumericId = items.reduce((max, item) => {
      const match = item.id.match(/^AVS-(\d+)$/);
      if (match) {
        const num = parseInt(match[1]);
        return num > max ? num : max;
      }
      return max;
    }, 1000);

    const nextId = `AVS-${maxNumericId + 1}`;
    const nuevoRegistro: ItemInventario = {
      ...nuevo,
      id: nextId,
      fechaRegistro: new Date().toISOString().slice(0, 10)
    };

    const updatedItems = [nuevoRegistro, ...items];
    saveItems(updatedItems);

    // Registrar en Historial
    const maxMovId = logs.reduce((max, log) => {
      const match = log.id.match(/^MOV-(\d+)$/);
      if (match) {
        const num = parseInt(match[1]);
        return num > max ? num : max;
      }
      return max;
    }, 2000);

    const nextMovId = `MOV-${maxMovId + 1}`;
    const nuevoLog: RegistroMovimiento = {
      id: nextMovId,
      itemId: nextId,
      nombreItem: nuevo.nombre,
      tipoMovimiento: 'Entrada',
      cantidad: nuevo.cantidad,
      destino: nuevo.ubicacion,
      responsable: nuevo.responsable,
      fecha: new Date().toISOString(),
      notas: `Ingreso de nuevo equipo al inventario. Estado: ${nuevo.estadoFisico}${nuevo.codigoPlaca ? ` (Código Placa: ${nuevo.codigoPlaca})` : ''}`
    };

    saveLogs([nuevoLog, ...logs]);
    
    // Cambiar de pestaña al inventario para que el usuario vea su carga
    setActiveTab('inventory');
  };

  // 2. Modificar ítem existente (cambio de cantidad, ubicación, estado, etc.)
  const handleUpdateItem = (updated: ItemInventario, logMessage: string) => {
    const originalItem = items.find(i => i.id === updated.id);
    if (!originalItem) return;

    const updatedItems = items.map(item => item.id === updated.id ? updated : item);
    saveItems(updatedItems);

    // Determinar tipo de movimiento para el log
    let tipoMov: 'Entrada' | 'Salida' | 'Cambio de Estado' = 'Cambio de Estado';
    if (originalItem.estado !== updated.estado) {
      if (updated.estado === 'En Evento') tipoMov = 'Salida';
      else if (originalItem.estado === 'En Evento' && updated.estado === 'Disponible') tipoMov = 'Entrada';
    }

    // Registrar en Historial
    const maxMovId = logs.reduce((max, log) => {
      const match = log.id.match(/^MOV-(\d+)$/);
      if (match) {
        const num = parseInt(match[1]);
        return num > max ? num : max;
      }
      return max;
    }, 2000);

    const nextMovId = `MOV-${maxMovId + 1}`;
    const nuevoLog: RegistroMovimiento = {
      id: nextMovId,
      itemId: updated.id,
      nombreItem: updated.nombre,
      tipoMovimiento: tipoMov,
      cantidad: updated.cantidad,
      origen: originalItem.ubicacion,
      destino: updated.ubicacion,
      responsable: updated.responsable,
      fecha: new Date().toISOString(),
      notas: logMessage
    };

    saveLogs([nuevoLog, ...logs]);
  };

  // 3. Eliminar ítem
  const handleDeleteItem = (id: string, nombreItem: string) => {
    if (!window.confirm(`¿Está seguro de eliminar el artículo "${nombreItem}" del inventario? Esta acción no se puede deshacer.`)) {
      return;
    }

    const updatedItems = items.filter(item => item.id !== id);
    saveItems(updatedItems);

    // Registrar en Historial
    const maxMovId = logs.reduce((max, log) => {
      const match = log.id.match(/^MOV-(\d+)$/);
      if (match) {
        const num = parseInt(match[1]);
        return num > max ? num : max;
      }
      return max;
    }, 2000);

    const nextMovId = `MOV-${maxMovId + 1}`;
    const nuevoLog: RegistroMovimiento = {
      id: nextMovId,
      itemId: id,
      nombreItem: nombreItem,
      tipoMovimiento: 'Salida',
      cantidad: 0,
      responsable: 'Administrador',
      fecha: new Date().toISOString(),
      notas: 'Artículo removido del catálogo de inventario.'
    };

    saveLogs([nuevoLog, ...logs]);
  };

  // 4. Limpiar historial
  const handleClearLogs = () => {
    saveLogs([]);
  };

  return (
    <div className="min-h-screen bg-[#07080a] text-slate-100 flex flex-col items-center justify-center font-sans selection:bg-orange-500/20 selection:text-orange-300 relative overflow-x-hidden p-0 sm:p-2 md:p-6">
      
      {/* Glows de fondo con temática naranja para modernizar */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-orange-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/3 w-[250px] h-[250px] bg-amber-600/5 rounded-full blur-[80px] pointer-events-none" />

      {/* Selector de Marco Flotante (Solo visible en pantallas medianas/grandes para que simule o no el celular) */}
      <div className="hidden md:flex items-center space-x-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-1 rounded-full shadow-xl mb-4.5 z-50 transition-all">
        <button
          type="button"
          onClick={() => setIsMobileFrame(true)}
          className={`flex items-center space-x-1 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            isMobileFrame 
              ? 'bg-orange-500 text-white shadow-md shadow-orange-500/10' 
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Formato Smartphone</span>
        </button>
        <button
          type="button"
          onClick={() => setIsMobileFrame(false)}
          className={`flex items-center space-x-1 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            !isMobileFrame 
              ? 'bg-orange-500 text-white shadow-md shadow-orange-500/10' 
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Monitor className="w-3.5 h-3.5" />
          <span>Pantalla Completa</span>
        </button>
      </div>

      {/* Contenedor Principal de la Aplicación */}
      <div className={`w-full transition-all duration-300 flex flex-col ${
        isMobileFrame 
          ? 'md:max-w-[420px] md:h-[860px] md:border-[10px] md:border-slate-900 md:rounded-[44px] md:shadow-[0_25px_60px_-15px_rgba(249,115,22,0.25)] md:bg-[#0d0f12] md:relative md:overflow-hidden'
          : 'max-w-7xl w-full min-h-[92vh] bg-[#0d0f12] border border-slate-900 rounded-3xl shadow-2xl'
      }`}>
        
        {/* Barra de Estado de Smartphone Simulada */}
        {isMobileFrame && (
          <div className="bg-slate-950/90 text-white px-5 py-2 flex items-center justify-between text-[10px] font-mono select-none border-b border-slate-900 shrink-0 relative z-50">
            {/* Hora del Celular */}
            <span className="font-semibold text-orange-400">
              {new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: false })}
            </span>
            
            {/* Dynamic Notch / Camera Island de celular moderno */}
            <div className="absolute left-1/2 -translate-x-1/2 w-20 h-4.5 bg-black rounded-full border border-slate-800/40 flex items-center justify-center top-1">
              <div className="w-1.5 h-1.5 bg-slate-900 rounded-full ml-auto mr-3 border border-slate-800/20" />
            </div>

            {/* Iconos de Señal y Batería */}
            <div className="flex items-center space-x-1 text-slate-400">
              <Signal className="w-3 h-3 text-orange-400" />
              <span className="text-[8px] font-bold text-orange-500">5G</span>
              <Wifi className="w-3 h-3 text-orange-400" />
              <Battery className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500/20" />
            </div>
          </div>
        )}

        {/* Header Fijo */}
        <Header />

        {/* Área de Contenido Principal (con scroll interno si es formato celular) */}
        <div className={`flex-1 flex flex-col ${isMobileFrame ? 'overflow-y-auto scrollbar-none' : ''}`}>
          
          {/* Main Layout Area */}
          <main className="flex-1 p-4 space-y-4 pb-20">
            
            {/* Nav tabs - Botones grandes y fáciles de tocar optimizados para pulgar */}
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800/80 flex gap-1 sticky top-0 z-20 shadow-md">
              <button
                type="button"
                onClick={() => setActiveTab('scan')}
                className={`flex-1 flex flex-col sm:flex-row items-center justify-center space-x-0 sm:space-x-1.5 py-2.5 rounded-lg text-[9px] sm:text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === 'scan'
                    ? 'bg-gradient-to-tr from-orange-500 to-amber-600 text-white shadow-md shadow-orange-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span className="mt-0.5 sm:mt-0 hidden min-[480px]:inline">Escanear</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className={`flex-1 flex flex-col sm:flex-row items-center justify-center space-x-0 sm:space-x-1.5 py-2.5 rounded-lg text-[9px] sm:text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === 'inventory'
                    ? 'bg-gradient-to-tr from-orange-500 to-amber-600 text-white shadow-md shadow-orange-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span className="mt-0.5 sm:mt-0 hidden min-[480px]:inline">Inventario</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('training')}
                className={`flex-1 flex flex-col sm:flex-row items-center justify-center space-x-0 sm:space-x-1.5 py-2.5 rounded-lg text-[9px] sm:text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === 'training'
                    ? 'bg-gradient-to-tr from-orange-500 to-amber-600 text-white shadow-md shadow-orange-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0 text-orange-400" />
                <span className="mt-0.5 sm:mt-0 hidden min-[480px]:inline">Muestras</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`flex-1 flex flex-col sm:flex-row items-center justify-center space-x-0 sm:space-x-1.5 py-2.5 rounded-lg text-[9px] sm:text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-gradient-to-tr from-orange-500 to-amber-600 text-white shadow-md shadow-orange-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <History className="w-4 h-4 shrink-0" />
                <span className="mt-0.5 sm:mt-0 hidden min-[480px]:inline">Bitácora</span>
              </button>
            </div>

            {/* Tab Content rendering */}
            <div className="relative">
              {activeTab === 'scan' && (
                <ScannerPanel onItemConfirmed={handleAddItem} muestras={muestras} />
              )}

              {activeTab === 'inventory' && (
                <InventoryPanel 
                  items={items} 
                  onUpdateItem={handleUpdateItem} 
                  onDeleteItem={handleDeleteItem}
                  onAddItem={handleAddItem}
                />
              )}

              {activeTab === 'training' && (
                <TrainingPanel 
                  muestras={muestras}
                  onAddMuestra={handleAddMuestra}
                  onDeleteMuestra={handleDeleteMuestra}
                  onResetPredeterminadas={handleResetPredeterminadas}
                />
              )}

              {activeTab === 'history' && (
                <HistoryPanel 
                  logs={logs} 
                  onClearLogs={handleClearLogs} 
                />
              )}
            </div>

          </main>

          {/* Footer minimalista y profesional */}
          <footer className="border-t border-slate-900 bg-slate-950/40 py-3.5 px-6 text-center text-[10px] font-mono text-slate-500 shrink-0">
            <div className="flex flex-col items-center justify-center gap-1">
              <span>AV-STOCK CO • LOGÍSTICA PARA EVENTOS</span>
              <span className="text-[9px] text-slate-600">Soporte Técnico Colombia • 2026</span>
            </div>
          </footer>

        </div>

        {/* Botón táctil del Home Bar simulado del celular en el marco */}
        {isMobileFrame && (
          <div className="hidden md:block w-full bg-slate-950/95 py-2 flex justify-center shrink-0 border-t border-slate-900">
            <div className="w-28 h-1.5 bg-slate-800 rounded-full mx-auto" />
          </div>
        )}

      </div>

    </div>
  );
}
