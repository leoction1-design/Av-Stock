/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, Plus, Trash2, HelpCircle, Image as ImageIcon, 
  Upload, Tag, Clipboard, CheckCircle, Info, Bookmark, RefreshCw
} from 'lucide-react';
import { MuestraEntrenamiento, CategoriaItem } from '../types';

interface TrainingPanelProps {
  muestras: MuestraEntrenamiento[];
  onAddMuestra: (muestra: Omit<MuestraEntrenamiento, 'id' | 'fechaAgregado'>) => void;
  onDeleteMuestra: (id: string) => void;
  onResetPredeterminadas: () => void;
}

export default function TrainingPanel({ 
  muestras, 
  onAddMuestra, 
  onDeleteMuestra,
  onResetPredeterminadas 
}: TrainingPanelProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState<CategoriaItem>('Audio');
  const [descripcion, setDescripcion] = useState('');
  const [caracteristicas, setCaracteristicas] = useState('');
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setFotoUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !descripcion.trim() || !caracteristicas.trim()) {
      alert('Por favor complete todos los campos obligatorios.');
      return;
    }

    if (!fotoUrl) {
      alert('Por favor agregue una foto de muestra para que la IA la asimile visualmente.');
      return;
    }

    onAddMuestra({
      nombreReferencia: nombre.trim(),
      categoria,
      descripcionTecnica: descripcion.trim(),
      caracteristicasClave: caracteristicas.trim(),
      fotoUrl
    });

    // Reset formulario
    setNombre('');
    setDescripcion('');
    setCaracteristicas('');
    setFotoUrl(null);
    setIsAddOpen(false);
  };

  const getCategoryColor = (cat: CategoriaItem) => {
    switch (cat) {
      case 'Audio': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'Video/Iluminación': return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      case 'Cableado de Señal': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Cableado de Corriente': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* 1. Panel de Controles / Cabecera de Entrenamiento */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-md font-display font-semibold text-slate-100 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <span>Base de Conocimiento del Escáner (Entrenamiento)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Registra fotos de muestra e información técnica. Gemini AI consultará esta base para reconocer los equipos locales con total precisión.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onResetPredeterminadas}
              className="text-xs text-slate-400 hover:text-slate-200 px-3 py-1.5 border border-slate-800 hover:border-slate-700 rounded-xl bg-slate-950/20 transition-all flex items-center space-x-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Predeterminados</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer shadow-md shadow-cyan-500/10"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar Muestra</span>
            </button>
          </div>
        </div>

        {/* Explicación de cómo funciona el Few-Shot learning */}
        <div className="bg-slate-950/55 rounded-xl p-4 border border-slate-800/60 flex gap-3">
          <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-slate-200">¿Cómo funciona?</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Cuando subes una foto o capturas un equipo en el <strong>Escáner Multimodal</strong>, el sistema le envía estas fichas de muestra a Gemini AI como contexto inmediato de aprendizaje de pocas muestras <em>(Few-Shot Prompting)</em>. La IA compara la silueta, conectores, formas y descripciones técnicas para asignar de inmediato el nombre y categoría exactos en tu inventario.
            </p>
          </div>
        </div>
      </div>

      {/* Grid de muestras de entrenamiento registradas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {muestras.length === 0 ? (
          <div className="col-span-full bg-slate-900 border border-slate-800/80 rounded-2xl p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-slate-800/50 rounded-xl flex items-center justify-center mx-auto text-slate-500">
              <Bookmark className="w-6 h-6" />
            </div>
            <p className="text-slate-400 font-medium text-sm">Sin muestras de referencia registradas</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Haz clic en "Agregar Muestra" para subir una foto de ejemplo y enseñarle a Gemini a clasificar tus equipos preferidos.
            </p>
          </div>
        ) : (
          muestras.map((muestra) => (
            <div 
              key={muestra.id}
              className="bg-slate-900 border border-slate-800/80 rounded-2xl overflow-hidden hover:border-slate-700/80 transition-all flex flex-col shadow-sm group"
            >
              {/* Foto de la muestra */}
              <div className="relative h-40 bg-black">
                <img 
                  src={muestra.fotoUrl} 
                  alt={muestra.nombreReferencia}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                />
                <div className="absolute top-3 left-3">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-semibold border backdrop-blur-sm ${getCategoryColor(muestra.categoria)}`}>
                    {muestra.categoria}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`¿Seguro que deseas eliminar la referencia de entrenamiento "${muestra.nombreReferencia}"?`)) {
                      onDeleteMuestra(muestra.id);
                    }
                  }}
                  className="absolute top-3 right-3 bg-red-950/90 hover:bg-red-900 text-red-400 hover:text-white p-2 rounded-xl transition-colors cursor-pointer border border-red-500/20"
                  title="Eliminar muestra de base de conocimiento"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Información */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-white tracking-tight">{muestra.nombreReferencia}</h3>
                  
                  <div className="space-y-1.5">
                    <div>
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">Ficha Técnica:</span>
                      <p className="text-xs text-slate-300 leading-normal line-clamp-2" title={muestra.descripcionTecnica}>
                        {muestra.descripcionTecnica}
                      </p>
                    </div>

                    <div>
                      <span className="text-[9px] font-mono text-cyan-500/80 uppercase tracking-wider block">Rasgos Clave de Identificación:</span>
                      <p className="text-[11px] text-slate-400 italic bg-slate-950/40 px-2 py-1.5 rounded-lg border border-slate-800/30 line-clamp-2" title={muestra.caracteristicasClave}>
                        “{muestra.caracteristicasClave}”
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-800/60 pt-3 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>Agregado por técnico</span>
                  <span>{muestra.fechaAgregado}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* MODAL: Agregar Nueva Muestra de Entrenamiento */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
              <h3 className="text-sm font-display font-bold text-slate-100 flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Agregar Muestra de Entrenamiento</span>
              </h3>
              <button 
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-slate-400 hover:text-white p-1 bg-slate-800 rounded-lg"
              >
                <Trash2 className="w-4 h-4 rotate-45" /> {/* simple cross fallback */}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              
              {/* Foto de Muestra */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Foto de Referencia del Equipo *</label>
                <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-slate-700 bg-slate-950 rounded-xl p-4 transition-colors relative min-h-[140px]">
                  {fotoUrl ? (
                    <div className="relative w-full h-32 rounded-lg overflow-hidden border border-slate-800">
                      <img src={fotoUrl} alt="Previsualizar" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFotoUrl(null)}
                        className="absolute top-2 right-2 bg-slate-950/85 hover:bg-slate-900 text-slate-300 hover:text-white text-[10px] font-mono px-2 py-1 rounded"
                      >
                        Quitar
                      </button>
                    </div>
                  ) : (
                    <div className="text-center space-y-2 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                      <ImageIcon className="w-8 h-8 text-slate-500 mx-auto" />
                      <p className="text-xs text-slate-400 font-medium">Subir foto de muestra clara</p>
                      <p className="text-[10px] text-slate-600">Para que Gemini asimile la silueta/marca</p>
                    </div>
                  )}
                  <input 
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFotoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                </div>
              </div>

              {/* Nombre de Referencia */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nombre de Referencia / Modelo *</label>
                <input 
                  type="text"
                  required
                  placeholder="Ej: Conector Neutrik Speakon de 4 pines"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Categoría */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Categoría de Clasificación *</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as CategoriaItem)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none"
                >
                  <option value="Audio">Audio</option>
                  <option value="Video/Iluminación">Video/Iluminación</option>
                  <option value="Cableado de Señal">Cableado de Señal</option>
                  <option value="Cableado de Corriente">Cableado de Corriente</option>
                </select>
              </div>

              {/* Descripción Técnica */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Descripción Técnica del Artículo *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Ej: Conector de audio robusto para altavoces de alta potencia, chasis de plástico de alta resistencia, acoplamiento por giro de seguridad."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none resize-none"
                />
              </div>

              {/* Rasgos de Identificación */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Rasgos o Claves Visuales de Reconocimiento *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Ej: Letras 'Neutrik' grabadas, color negro con anillo azul de sujeción, conector cilíndrico de 4 ranuras internas."
                  value={caracteristicas}
                  onChange={(e) => setCaracteristicas(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="flex-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Enseñar a IA</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
