/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, Filter, Download, Edit2, Trash2, MapPin, User, CheckCircle2, 
  AlertTriangle, ArrowRightLeft, Layers, Sparkles, X, PlusCircle, Check, Navigation
} from 'lucide-react';
import { ItemInventario, CategoriaItem, EstadoItem } from '../types';
import { TECNICOS_COLOMBIA, UBICACIONES_COLOMBIA } from '../data';

interface InventoryPanelProps {
  items: ItemInventario[];
  onUpdateItem: (updated: ItemInventario, logMessage: string) => void;
  onDeleteItem: (id: string, nombreItem: string) => void;
  onAddItem: (item: Omit<ItemInventario, 'id' | 'fechaRegistro'>) => void;
}

export default function InventoryPanel({ 
  items, 
  onUpdateItem, 
  onDeleteItem,
  onAddItem
}: InventoryPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoriaItem | 'Todos'>('Todos');
  const [editingItem, setEditingItem] = useState<ItemInventario | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [copiedToClipboard, setCopiedToClipboard] = useState(false);

  // Estados para el formulario de agregar manual
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaCategoria, setNuevaCategoria] = useState<CategoriaItem>('Audio');
  const [nuevaCantidad, setNuevaCantidad] = useState(1);
  const [nuevoEstado, setNuevoEstado] = useState<EstadoItem>('Disponible');
  const [nuevoResponsable, setNuevoResponsable] = useState(TECNICOS_COLOMBIA[0]);
  const [nuevaUbicacion, setNuevaUbicacion] = useState(UBICACIONES_COLOMBIA[0]);
  const [nuevoEstadoFisico, setNuevoEstadoFisico] = useState('Buen estado general.');
  const [nuevoCodigoPlaca, setNuevoCodigoPlaca] = useState('');

  // Métricas del Dashboard (KPIs)
  const totalEquipos = items.reduce((acc, item) => acc + item.cantidad, 0);
  const totalDiferentes = items.length;
  const enEvento = items.filter(i => i.estado === 'En Evento').reduce((acc, i) => acc + i.cantidad, 0);
  const enMantenimiento = items.filter(i => i.estado === 'En Mantenimiento').reduce((acc, i) => acc + i.cantidad, 0);
  const disponible = items.filter(i => i.estado === 'Disponible').reduce((acc, i) => acc + i.cantidad, 0);

  // Filtrado de ítems
  const filteredItems = items.filter((item) => {
    const matchesSearch = item.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (item.codigoPlaca && item.codigoPlaca.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          item.responsable.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.ubicacion.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (item.ubicacionGeorreferenciada && item.ubicacionGeorreferenciada.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'Todos' || item.categoria === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Exportar a CSV para logistica / contabilidad
  const handleExportCSV = () => {
    const headers = ['ID', 'Código Placa', 'Nombre', 'Categoria', 'Cantidad', 'Estado', 'Responsable', 'Ubicacion', 'Estado Fisico', 'Fecha de Registro'];
    const rows = items.map(item => [
      item.id,
      `"${(item.codigoPlaca || '').replace(/"/g, '""')}"`,
      `"${item.nombre.replace(/"/g, '""')}"`,
      item.categoria,
      item.cantidad,
      item.estado,
      `"${item.responsable}"`,
      `"${item.ubicacion}"`,
      `"${item.estadoFisico}"`,
      item.fechaRegistro
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AV_STOCK_INVENTARIO_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Copiar formato Google Sheets (Tab-Separated) para pegar directo
  const handleCopyToClipboard = () => {
    const headers = ['ID', 'Código Placa', 'Nombre', 'Categoría', 'Cantidad', 'Estado', 'Responsable', 'Ubicación', 'Estado Físico', 'Fecha Registro'];
    const rows = items.map(item => [
      item.id,
      item.codigoPlaca || '',
      item.nombre,
      item.categoria,
      item.cantidad,
      item.estado,
      item.responsable,
      item.ubicacion,
      item.estadoFisico,
      item.fechaRegistro
    ]);

    const textTable = [headers.join('\t'), ...rows.map(e => e.join('\t'))].join('\n');
    
    navigator.clipboard.writeText(textTable).then(() => {
      setCopiedToClipboard(true);
      setTimeout(() => setCopiedToClipboard(false), 2500);
    }).catch(err => {
      console.error('No se pudo copiar:', err);
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    // Buscar el ítem original para registrar en el historial qué cambió
    const original = items.find(i => i.id === editingItem.id);
    let logs: string[] = [];
    if (original) {
      if (original.cantidad !== editingItem.cantidad) {
        logs.push(`Cantidad ajustada de ${original.cantidad} a ${editingItem.cantidad}`);
      }
      if (original.estado !== editingItem.estado) {
        logs.push(`Estado cambiado de '${original.estado}' a '${editingItem.estado}'`);
      }
      if (original.ubicacion !== editingItem.ubicacion) {
        logs.push(`Ubicación trasladada de '${original.ubicacion}' a '${editingItem.ubicacion}'`);
      }
      if (original.responsable !== editingItem.responsable) {
        logs.push(`Responsable reasignado a: ${editingItem.responsable}`);
      }
      if (original.codigoPlaca !== editingItem.codigoPlaca) {
        logs.push(`Código de placa modificado de '${original.codigoPlaca || 'Ninguno'}' a '${editingItem.codigoPlaca || 'Ninguno'}'`);
      }
      if (original.ubicacionGeorreferenciada !== editingItem.ubicacionGeorreferenciada) {
        logs.push(`Georreferenciación modificada de '${original.ubicacionGeorreferenciada || 'Ninguna'}' a '${editingItem.ubicacionGeorreferenciada || 'Ninguna'}'`);
      }
    }

    const logMessage = logs.length > 0 ? logs.join('; ') : 'Detalles de inventario actualizados';
    
    onUpdateItem(editingItem, logMessage);
    setEditingItem(null);
  };

  const handleManualCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) {
      alert('Por favor ingrese el nombre del equipo.');
      return;
    }

    onAddItem({
      nombre: nuevoNombre,
      categoria: nuevaCategoria,
      cantidad: Number(nuevaCantidad),
      estado: nuevoEstado,
      responsable: nuevoResponsable,
      ubicacion: nuevaUbicacion,
      estadoFisico: nuevoEstadoFisico,
      codigoPlaca: nuevoCodigoPlaca.trim() || undefined
    });

    // Reset formulario
    setNuevoNombre('');
    setNuevoCodigoPlaca('');
    setNuevaCantidad(1);
    setNuevoEstadoFisico('Buen estado general.');
    setIsCreateOpen(false);
  };

  const getCategoryColor = (cat: CategoriaItem) => {
    switch (cat) {
      case 'Audio': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'Video/Iluminación': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Cableado de Señal': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Cableado de Corriente': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    }
  };

  const getEstadoBadge = (est: EstadoItem) => {
    switch (est) {
      case 'Disponible':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Disponible
          </span>
        );
      case 'En Evento':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-orange-500/10 text-orange-400 border border-orange-500/20">
            <ArrowRightLeft className="w-3 h-3 mr-1" />
            En Evento
          </span>
        );
      case 'En Mantenimiento':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Mantenimiento
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Bento Dashboard de Métricas Rápidas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Stock */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono uppercase tracking-wider">Unidades Totales</span>
            <Layers className="w-4 h-4 text-orange-400" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-display font-bold text-white tracking-tight">{totalEquipos}</div>
            <div className="text-[10px] text-slate-500 mt-1">{totalDiferentes} líneas de artículos</div>
          </div>
        </div>

        {/* Disponible */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono uppercase tracking-wider">En Bodega</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-display font-bold text-emerald-400 tracking-tight">{disponible}</div>
            <div className="text-[10px] text-slate-500 mt-1">Listo para despacho</div>
          </div>
        </div>

        {/* En Evento */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono uppercase tracking-wider">En Montaje</span>
            <ArrowRightLeft className="w-4 h-4 text-orange-400 animate-pulse" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-display font-bold text-orange-400 tracking-tight">{enEvento}</div>
            <div className="text-[10px] text-slate-500 mt-1">Operando en locación</div>
          </div>
        </div>

        {/* Mantenimiento */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-mono uppercase tracking-wider">Mantenimiento</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-display font-bold text-amber-400 tracking-tight">{enMantenimiento}</div>
            <div className="text-[10px] text-slate-500 mt-1">En taller / reparación</div>
          </div>
        </div>
      </div>

      {/* 2. Filtros y Barra de Control */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Búsqueda */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="Buscar por equipo, ID, responsable, bodega..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800/80 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition-colors"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Acciones de Exportación y Carga manual */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyToClipboard}
              className="bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-800/80 flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              {copiedToClipboard ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">¡Copiado!</span>
                </>
              ) : (
                <>
                  <Layers className="w-3.5 h-3.5 text-orange-400" />
                  <span>Para Google Sheets</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-800/80 flex items-center space-x-1.5 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-orange-400" />
              <span>Exportar CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer shadow-md shadow-orange-500/10"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Nuevo Ítem (Manual)</span>
            </button>
          </div>
        </div>

        {/* Filtros de Categoría */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1.5 scrollbar-thin">
          <span className="text-xs text-slate-500 mr-1 flex items-center shrink-0">
            <Filter className="w-3 h-3 mr-1" /> Filtrar:
          </span>
          {['Todos', 'Audio', 'Video/Iluminación', 'Cableado de Señal', 'Cableado de Corriente'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat as any)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all shrink-0 cursor-pointer ${
                selectedCategory === cat 
                  ? 'bg-orange-500/10 text-orange-400 border-orange-500/40 font-semibold'
                  : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Tabla e Item Card Responsivo */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
        
        {filteredItems.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-slate-800/50 rounded-xl flex items-center justify-center mx-auto text-slate-500">
              <Search className="w-6 h-6" />
            </div>
            <p className="text-slate-400 font-medium text-sm">No se encontraron artículos</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Intenta cambiando los filtros de búsqueda o registra un nuevo equipo audiovisual con la cámara.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop and Tablet table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/20 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Artículo</th>
                    <th className="px-6 py-4">Categoría</th>
                    <th className="px-6 py-4 text-center">Cant.</th>
                    <th className="px-6 py-4">Estado</th>
                    <th className="px-6 py-4">Ubicación</th>
                    <th className="px-6 py-4">Responsable</th>
                    <th className="px-6 py-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-950/20 transition-colors group">
                      <td className="px-6 py-4 font-mono text-[11px] text-orange-500/80 font-semibold">
                        {item.id}
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-semibold text-white group-hover:text-orange-400 transition-colors">
                            {item.nombre}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            {item.codigoPlaca && (
                              <span className="inline-flex items-center text-[9px] font-mono font-bold bg-slate-950 text-orange-400 px-1.5 py-0.5 rounded border border-slate-800">
                                PLACA: {item.codigoPlaca}
                              </span>
                            )}
                            {item.estadoFisico && (
                              <p className="text-[11px] text-slate-500 truncate max-w-xs" title={item.estadoFisico}>
                                {item.estadoFisico}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-medium border ${getCategoryColor(item.categoria)}`}>
                          {item.categoria}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-mono text-sm font-semibold text-slate-100">
                        {item.cantidad}
                      </td>
                      <td className="px-6 py-4">
                        {getEstadoBadge(item.estado)}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="truncate max-w-[125px] font-semibold" title={item.ubicacion}>{item.ubicacion}</span>
                          </div>
                          {item.ubicacionGeorreferenciada && (
                            <div className="text-[10px] text-orange-400 font-mono mt-1 max-w-[125px] truncate flex items-center space-x-0.5" title={item.ubicacionGeorreferenciada}>
                              <Navigation className="w-2.5 h-2.5 text-orange-400 shrink-0 animate-pulse" />
                              <span>{item.ubicacionGeorreferenciada.split(' (')[1]?.replace(')', '') || item.ubicacionGeorreferenciada}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        <div className="flex items-center space-x-1">
                          <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate max-w-[120px]" title={item.responsable}>{item.responsable.split(' ')[0]}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 hover:text-orange-400 rounded-lg text-slate-400 transition-colors cursor-pointer"
                            title="Editar Equipo"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id, item.nombre)}
                            className="p-1.5 bg-slate-800/50 hover:bg-red-500/20 hover:text-red-400 rounded-lg text-slate-400 transition-colors cursor-pointer"
                            title="Eliminar de Stock"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile smartphone view - stacked cards */}
            <div className="block md:hidden divide-y divide-slate-800/80">
              {filteredItems.map((item) => (
                <div key={item.id} className="p-4 space-y-3.5 active:bg-slate-950/20 transition-colors">
                  
                  {/* Top: ID & Actions */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-[10px] text-orange-500 font-semibold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {item.id}
                      </span>
                      {item.codigoPlaca && (
                        <span className="font-mono text-[9px] text-orange-400 font-semibold bg-orange-950/20 px-1.5 py-0.5 rounded border border-orange-500/10">
                          {item.codigoPlaca}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="p-2 bg-slate-800 rounded-xl text-slate-400 hover:text-white cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id, item.nombre)}
                        className="p-2 bg-slate-800/50 rounded-xl text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Name & Physical State */}
                  <div>
                    <h3 className="text-sm font-bold text-white leading-snug">{item.nombre}</h3>
                    {item.estadoFisico && (
                      <p className="text-[11px] text-slate-400 mt-1 italic border-l border-slate-800 pl-2 leading-relaxed">
                        {item.estadoFisico}
                      </p>
                    )}
                  </div>

                  {/* Category, qty, and availability */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className={`inline-flex px-2 py-0.5 rounded text-[9px] font-medium border ${getCategoryColor(item.categoria)}`}>
                      {item.categoria}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 bg-slate-950 text-slate-300 rounded text-[10px] font-mono border border-slate-800 font-semibold">
                      Cant: {item.cantidad}
                    </span>
                    {getEstadoBadge(item.estado)}
                  </div>

                  {/* Logistic info */}
                  <div className="space-y-2 text-[11px] text-slate-400 bg-slate-950/30 p-2.5 rounded-xl border border-slate-800/50">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center space-x-1.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{item.ubicacion}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 min-w-0">
                        <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{item.responsable.split(' ')[0]}</span>
                      </div>
                    </div>
                    {item.ubicacionGeorreferenciada && (
                      <div className="pt-1.5 border-t border-slate-800/50 text-[10px] text-orange-400 font-mono flex items-center space-x-1">
                        <Navigation className="w-3 h-3 text-orange-400 animate-pulse shrink-0" />
                        <span className="truncate">{item.ubicacionGeorreferenciada}</span>
                      </div>
                    )}
                  </div>

                </div>
              ))}
            </div>
          </>
        )}

      </div>

      {/* MODAL 1: Editar Ítem */}
      {editingItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
              <h3 className="text-sm font-display font-bold text-slate-100 flex items-center space-x-2">
                <Edit2 className="w-4 h-4 text-orange-400" />
                <span>Editar Detalle de Stock</span>
              </h3>
              <button 
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-white p-1 bg-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div>
                <span className="text-[10px] font-mono text-orange-400 uppercase tracking-widest block mb-0.5">Artículo Seleccionado</span>
                <p className="text-sm font-bold text-white">{editingItem.nombre}</p>
                <span className="text-[10px] font-mono text-slate-500 mt-0.5 block">ID: {editingItem.id}</span>
              </div>

              {/* Código de Placa o Barras */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Código de Placa / Barras</label>
                <input 
                  type="text"
                  placeholder="Ej: PL-9872 o código de barras"
                  value={editingItem.codigoPlaca || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, codigoPlaca: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              {/* Cantidad */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Cantidad Actual</label>
                <input 
                  type="number"
                  min="1"
                  required
                  value={editingItem.cantidad}
                  onChange={(e) => setEditingItem({ ...editingItem, cantidad: Math.max(1, parseInt(e.target.value) || 1) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              {/* Estado */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Estado Operativo</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Disponible', 'En Evento', 'En Mantenimiento'] as EstadoItem[]).map((est) => (
                    <button
                      key={est}
                      type="button"
                      onClick={() => setEditingItem({ ...editingItem, estado: est })}
                      className={`py-2 text-xs font-medium rounded-xl border transition-all ${
                        editingItem.estado === est 
                          ? est === 'Disponible' 
                            ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                            : est === 'En Evento'
                              ? 'bg-orange-500/10 border-orange-500 text-orange-400'
                              : 'bg-amber-500/10 border-amber-500 text-amber-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {est}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ubicación */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Ubicación Actual</label>
                <select
                  value={editingItem.ubicacion}
                  onChange={(e) => setEditingItem({ ...editingItem, ubicacion: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                >
                  {UBICACIONES_COLOMBIA.map((ub) => (
                    <option key={ub} value={ub}>{ub}</option>
                  ))}
                </select>
              </div>

              {/* Ubicación Georreferenciada */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Ubicación Georreferenciada (Coordenadas)</label>
                <input 
                  type="text"
                  placeholder="Ej: Corferias (Bogotá) (4.6283° N, 74.0900° W)"
                  value={editingItem.ubicacionGeorreferenciada || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, ubicacionGeorreferenciada: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-orange-300 focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              {/* Técnico Responsable */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Técnico a Cargo</label>
                <select
                  value={editingItem.responsable}
                  onChange={(e) => setEditingItem({ ...editingItem, responsable: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                >
                  {TECNICOS_COLOMBIA.map((tec) => (
                    <option key={tec} value={tec}>{tec}</option>
                  ))}
                </select>
              </div>

              {/* Estado Físico */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Observaciones / Estado Físico</label>
                <textarea
                  value={editingItem.estadoFisico}
                  onChange={(e) => setEditingItem({ ...editingItem, estadoFisico: e.target.value })}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Guardar Cambios</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Crear Ítem Manualmente */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
              <h3 className="text-sm font-display font-bold text-slate-100 flex items-center space-x-2">
                <PlusCircle className="w-4 h-4 text-orange-400" />
                <span>Ingresar Nuevo Equipo Manual</span>
              </h3>
              <button 
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-white p-1 bg-slate-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleManualCreateSubmit} className="p-6 space-y-4">
              
              {/* Nombre */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nombre del Equipo *</label>
                <input 
                  type="text"
                  required
                  placeholder="Ej: Cable HDMI de Fibra Optica 15m"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              {/* Código de Placa o Barras */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Código de Placa o Barras (Opcional)</label>
                <input 
                  type="text"
                  placeholder="Ej: PL-9872 o código físico"
                  value={nuevoCodigoPlaca}
                  onChange={(e) => setNuevoCodigoPlaca(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Categoría */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Categoría</label>
                  <select
                    value={nuevaCategoria}
                    onChange={(e) => setNuevaCategoria(e.target.value as CategoriaItem)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                  >
                    {['Audio', 'Video/Iluminación', 'Cableado de Señal', 'Cableado de Corriente'].map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Cantidad */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Cantidad</label>
                  <input 
                    type="number"
                    min="1"
                    required
                    value={nuevaCantidad}
                    onChange={(e) => setNuevaCantidad(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Estado Inicial */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Estado de Disponibilidad</label>
                <select
                  value={nuevoEstado}
                  onChange={(e) => setNuevoEstado(e.target.value as EstadoItem)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                >
                  <option value="Disponible">Disponible (En Bodega)</option>
                  <option value="En Evento">En Evento (Despachado)</option>
                  <option value="En Mantenimiento">En Mantenimiento (Taller)</option>
                </select>
              </div>

              {/* Ubicación */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Ubicación Inicial</label>
                <select
                  value={nuevaUbicacion}
                  onChange={(e) => setNuevaUbicacion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                >
                  {UBICACIONES_COLOMBIA.map((ub) => (
                    <option key={ub} value={ub}>{ub}</option>
                  ))}
                </select>
              </div>

              {/* Responsable */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Técnico Responsable</label>
                <select
                  value={nuevoResponsable}
                  onChange={(e) => setNuevoResponsable(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                >
                  {TECNICOS_COLOMBIA.map((tec) => (
                    <option key={tec} value={tec}>{tec}</option>
                  ))}
                </select>
              </div>

              {/* Observación física */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Estado Físico / Detalles</label>
                <textarea
                  value={nuevoEstadoFisico}
                  onChange={(e) => setNuevoEstadoFisico(e.target.value)}
                  rows={2}
                  placeholder="Detalles sobre el estado del equipo..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Crear Artículo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
