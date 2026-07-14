/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Sparkles, User, MapPin, CheckCircle2, Navigation, Compass, AlertCircle, RefreshCcw } from 'lucide-react';
import { AnalisisEquipo, CategoriaItem, EstadoItem } from '../types';
import { TECNICOS_COLOMBIA, UBICACIONES_COLOMBIA } from '../data';

interface ScanReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  scannedData: AnalisisEquipo | null;
  fotoUrl: string | null;
  onConfirm: (item: {
    nombre: string;
    categoria: CategoriaItem;
    cantidad: number;
    estado: EstadoItem;
    responsable: string;
    ubicacion: string;
    estadoFisico: string;
    codigoPlaca?: string;
    ubicacionGeorreferenciada?: string;
  }) => void;
}

// Catálogo de sitios clave en Colombia con sus coordenadas reales
const SITIOS_GEORREFERENCIADOS = [
  { nombre: 'Bodega Principal (Sabaneta)', lat: 6.1512, lon: -75.6154, departamento: 'Antioquia' },
  { nombre: 'Plaza Mayor (Medellín)', lat: 6.2442, lon: -75.5736, departamento: 'Antioquia' },
  { nombre: 'Corferias (Bogotá)', lat: 4.6283, lon: -74.0900, departamento: 'Cundinamarca' },
  { nombre: 'Centro de Convenciones (Cartagena)', lat: 10.4228, lon: -75.5469, departamento: 'Bolívar' },
  { nombre: 'Teatro Mayor Julio Mario Santo Domingo (Bogotá)', lat: 4.7570, lon: -74.0620, departamento: 'Cundinamarca' },
  { nombre: 'Estadio Atanasio Girardot', lat: 6.2568, lon: -75.5901, departamento: 'Antioquia' },
  { nombre: 'Movistar Arena (Bogotá)', lat: 4.6486, lon: -74.0772, departamento: 'Cundinamarca' },
  { nombre: 'Taller de Soporte Técnico', lat: 6.1520, lon: -75.6140, departamento: 'Antioquia' }
];

// Fórmula de Haversine para calcular la distancia en kilómetros entre dos coordenadas
function calcularDistanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radio de la tierra en km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function ScanReviewModal({
  isOpen,
  onClose,
  scannedData,
  fotoUrl,
  onConfirm
}: ScanReviewModalProps) {
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState<CategoriaItem>('Audio');
  const [cantidad, setCantidad] = useState(1);
  const [estado, setEstado] = useState<EstadoItem>('Disponible');
  const [responsable, setResponsable] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [estadoFisico, setEstadoFisico] = useState('');
  const [codigoPlaca, setCodigoPlaca] = useState('');

  // Estados de Geolocalización
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [ubicacionGeorreferenciada, setUbicacionGeorreferenciada] = useState('');
  const [metodoGps, setMetodoGps] = useState<'Real' | 'Simulado' | 'Ninguno'>('Ninguno');

  // Sincronizar datos de Gemini cuando se abre el modal
  useEffect(() => {
    if (scannedData && isOpen) {
      setNombre(scannedData.nombre || '');
      setCategoria(scannedData.categoria || 'Audio');
      setCantidad(scannedData.cantidad || 1);
      setEstadoFisico(scannedData.estadoFisico || '');
      
      // Asignar código placa extraído por Gemini si existe
      setCodigoPlaca(scannedData.codigoPlaca || '');
      
      // Valores por defecto para campos manuales
      setEstado('Disponible');
      setResponsable(TECNICOS_COLOMBIA[0]);
      setUbicacion(UBICACIONES_COLOMBIA[0]);
      
      // Resetear estados GPS al abrir
      setCoords(null);
      setGeoError(null);
      setUbicacionGeorreferenciada('');
      setMetodoGps('Ninguno');

      // Intentar obtener geolocalización real automáticamente en segundo plano
      obtenerGpsReal();
    }
  }, [scannedData, isOpen]);

  if (!isOpen || !scannedData) return null;

  // Intentar obtener ubicación por navegador
  const obtenerGpsReal = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocalización no soportada por el navegador.');
      return;
    }

    setGeoLoading(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ lat: latitude, lon: longitude });
        setMetodoGps('Real');
        setGeoLoading(false);
        procesarCoordenadas(latitude, longitude);
      },
      (error) => {
        console.warn('Error al obtener coordenadas reales, se habilita modo simulado:', error);
        setGeoLoading(false);
        // No bloqueamos al usuario, le notificamos que puede simular ubicaciones en Colombia
        setGeoError('Permiso GPS denegado o no disponible en el iframe de desarrollo.');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  // Procesar lat/lon, encontrar el sitio más cercano y mapearlo
  const procesarCoordenadas = (lat: number, lon: number) => {
    // Buscar el sitio de Colombia más cercano
    let sitioMasCercano = SITIOS_GEORREFERENCIADOS[0];
    let distanciaMinima = calcularDistanciaKm(lat, lon, sitioMasCercano.lat, sitioMasCercano.lon);

    for (let i = 1; i < SITIOS_GEORREFERENCIADOS.length; i++) {
      const dist = calcularDistanciaKm(lat, lon, SITIOS_GEORREFERENCIADOS[i].lat, SITIOS_GEORREFERENCIADOS[i].lon);
      if (dist < distanciaMinima) {
        distanciaMinima = dist;
        sitioMasCercano = SITIOS_GEORREFERENCIADOS[i];
      }
    }

    // Formatear texto georreferenciado
    const latStr = lat.toFixed(4);
    const lonStr = lon.toFixed(4);
    
    // Si está a menos de 50 km lo asociamos, de lo contrario es ruta genérica
    if (distanciaMinima < 50) {
      setUbicacionGeorreferenciada(`${sitioMasCercano.nombre} (${latStr}° N, ${lonStr}° W) ~ a ${distanciaMinima.toFixed(1)} km`);
      // Auto-seleccionar la ubicación logística
      setUbicacion(sitioMasCercano.nombre);
    } else {
      setUbicacionGeorreferenciada(`Ubicación en Ruta / Coordenadas (${latStr}° N, ${lonStr}° W)`);
    }
  };

  // Simular coordenadas de un sitio específico para pruebas
  const simularUbicacion = (sitio: typeof SITIOS_GEORREFERENCIADOS[0]) => {
    setGeoError(null);
    setCoords({ lat: sitio.lat, lon: sitio.lon });
    setMetodoGps('Simulado');
    
    const latStr = sitio.lat.toFixed(4);
    const lonStr = sitio.lon.toFixed(4);
    setUbicacionGeorreferenciada(`${sitio.nombre} (${latStr}° N, ${lonStr}° W)`);
    setUbicacion(sitio.nombre);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !responsable || !ubicacion) {
      alert('Por favor complete todos los campos obligatorios.');
      return;
    }
    
    onConfirm({
      nombre,
      categoria,
      cantidad: Number(cantidad),
      estado,
      responsable,
      ubicacion,
      estadoFisico,
      codigoPlaca: codigoPlaca.trim() || undefined,
      ubicacionGeorreferenciada: ubicacionGeorreferenciada.trim() || undefined
    });
    onClose();
  };

  const categoriasDisponibles: CategoriaItem[] = [
    'Audio',
    'Video/Iluminación',
    'Cableado de Señal',
    'Cableado de Corriente'
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div 
        id="review-modal-container"
        className="relative bg-slate-900 border border-slate-800/80 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-fade-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-900/50">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-orange-400" />
            <h3 className="text-md font-display font-semibold text-slate-100">
              Verificación e Ingreso de Stock
            </h3>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1 bg-slate-800/50 hover:bg-slate-800 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Foto de referencia */}
          {fotoUrl && (
            <div className="flex items-center space-x-4 bg-slate-950 p-3 rounded-xl border border-slate-800/50">
              <img 
                src={fotoUrl} 
                alt="Escaneado" 
                className="w-16 h-16 object-cover rounded-lg border border-slate-800" 
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-400 truncate">Foto analizada por IA</p>
                <div className="flex items-center mt-1 space-x-1.5 text-[10px] text-orange-400 font-mono bg-orange-950/30 w-fit px-2 py-0.5 rounded border border-orange-500/20">
                  <Sparkles className="w-3 h-3 text-orange-400" />
                  <span>EXTRACCIÓN DE CÓDIGOS ACTIVA</span>
                </div>
              </div>
            </div>
          )}

          {/* Nombre */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Nombre del Artículo *
            </label>
            <input 
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
              placeholder="Ej: Cable XLR Canon Proel 5m"
            />
          </div>

          {/* Código/Serial Detectado */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center justify-between">
              <span className="flex items-center">
                <span className="text-orange-400 mr-1">🔍</span> Código / Serial Detectado
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Editable</span>
            </label>
            <input 
              type="text"
              value={codigoPlaca}
              onChange={(e) => setCodigoPlaca(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-orange-300 focus:outline-none focus:border-orange-500 transition-colors font-mono"
              placeholder="Ninguno detectado. Ingrese serial o placa manualmente..."
            />
            {scannedData.codigoPlaca ? (
              <p className="text-[10px] text-emerald-400 mt-1 flex items-center">
                <span className="mr-1">✓</span> Gemini extrajo con éxito este código de la foto.
              </p>
            ) : (
              <p className="text-[10px] text-slate-500 mt-1">
                Si la foto muestra una placa física (ej: "AV-BOG-042"), Gemini intentará leerla. Puedes ingresarla a mano si es borrosa.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Categoría */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Categoría *
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as CategoriaItem)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
              >
                {categoriasDisponibles.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Cantidad */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Cantidad Estimada *
              </label>
              <input 
                type="number"
                min="1"
                required
                value={cantidad}
                onChange={(e) => setCantidad(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors font-mono"
              />
            </div>
          </div>

          {/* Estado Físico */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Estado Físico Aparente
            </label>
            <textarea
              value={estadoFisico}
              onChange={(e) => setEstadoFisico(e.target.value)}
              rows={2}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors resize-none"
              placeholder="Descripción del estado físico..."
            />
          </div>

          {/* SECCIÓN NUEVA: CAPTURA DE UBICACIÓN INTELIGENTE (GPS) */}
          <div className="border-t border-slate-800/80 my-2 pt-4">
            <h4 className="text-xs font-mono text-orange-400 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>🛰️ Captura de Ubicación Inteligente</span>
              {metodoGps === 'Real' && (
                <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-sans normal-case">
                  GPS Satelital Activo
                </span>
              )}
              {metodoGps === 'Simulado' && (
                <span className="text-[9px] bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded border border-orange-500/20 font-sans normal-case">
                  Simulado (Colombia)
                </span>
              )}
            </h4>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-3">
              {/* Coordenadas e Info Visual */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <Compass className="w-4 h-4 text-orange-400 animate-spin-slow shrink-0" />
                    <span className="text-xs font-medium text-slate-200">Coordenadas del Técnico:</span>
                  </div>
                  {coords ? (
                    <div className="text-[11px] font-mono text-slate-300 bg-slate-900 px-2 py-1.5 rounded border border-slate-800 flex items-center justify-between">
                      <span>Lat: {coords.lat.toFixed(6)} | Lon: {coords.lon.toFixed(6)}</span>
                      <span className="text-[9px] bg-slate-800 px-1.5 py-0.5 text-slate-400 rounded">WGS84</span>
                    </div>
                  ) : (
                    <div className="text-[11px] font-mono text-slate-500 italic bg-slate-900/50 px-2 py-1.5 rounded">
                      {geoLoading ? 'Adquiriendo señal satelital...' : 'Esperando captura de coordenadas...'}
                    </div>
                  )}
                </div>

                <div className="shrink-0 pt-0.5">
                  <button
                    type="button"
                    disabled={geoLoading}
                    onClick={obtenerGpsReal}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 p-2 rounded-xl border border-slate-700/80 text-xs flex items-center space-x-1 hover:text-orange-400 transition-colors cursor-pointer"
                    title="Actualizar GPS"
                  >
                    <RefreshCcw className={`w-3.5 h-3.5 ${geoLoading ? 'animate-spin text-orange-400' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Input de Ubicación Georreferenciada */}
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-1">
                  Campo en Base de Datos: Ubicación Georreferenciada
                </label>
                <input 
                  type="text"
                  required
                  value={ubicacionGeorreferenciada}
                  onChange={(e) => setUbicacionGeorreferenciada(e.target.value)}
                  placeholder="Se autocompleta al capturar o simular coordenadas..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              {geoError && (
                <div className="flex items-start space-x-1.5 text-[10px] text-amber-400 bg-amber-950/20 border border-amber-500/20 p-2 rounded-lg leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    El navegador no pudo georreferenciar automáticamente (típico en entornos sandboxed). Selecciona un nodo abajo para simular el registro desde una plaza real en Colombia:
                  </span>
                </div>
              )}

              {/* Botonera de Simulación en Colombia */}
              <div className="space-y-1.5">
                <span className="block text-[10px] font-mono text-slate-500">
                  Simular Ubicación GPS de Eventos en Colombia:
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {SITIOS_GEORREFERENCIADOS.slice(0, 4).map((sit) => (
                    <button
                      key={sit.nombre}
                      type="button"
                      onClick={() => simularUbicacion(sit)}
                      className={`text-[10px] text-left p-1.5 rounded bg-slate-900 border hover:border-slate-700 hover:bg-slate-800 transition-all flex items-center justify-between cursor-pointer truncate ${
                        ubicacion === sit.nombre ? 'border-orange-500 text-orange-400' : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="truncate">{sit.nombre.split(' (')[0]}</span>
                      <span className="text-[8px] opacity-75 font-mono shrink-0 ml-1">📍 {sit.lat.toFixed(1)}°</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800/80 my-2 pt-4">
            <h4 className="text-xs font-mono text-orange-400 uppercase tracking-wider mb-3">
              Información Logística y Responsable
            </h4>
          </div>

          {/* Estado del ítem */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Estado de Disponibilidad
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Disponible', 'En Evento', 'En Mantenimiento'] as EstadoItem[]).map((est) => (
                <button
                  key={est}
                  type="button"
                  onClick={() => setEstado(est)}
                  className={`py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                    estado === est 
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

          {/* Responsable */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              <User className="inline w-3 h-3 text-slate-400 mr-1" /> Técnico Responsable *
            </label>
            <select
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
            >
              {TECNICOS_COLOMBIA.map((tec) => (
                <option key={tec} value={tec}>{tec}</option>
              ))}
            </select>
          </div>

          {/* Ubicación Logística */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              <MapPin className="inline w-3 h-3 text-slate-400 mr-1" /> Bodega / Sede Logística *
            </label>
            <select
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
            >
              {UBICACIONES_COLOMBIA.map((ub) => (
                <option key={ub} value={ub}>{ub}</option>
              ))}
            </select>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white py-2.5 px-4 rounded-xl font-medium text-sm transition-colors shadow-lg shadow-orange-500/10 flex items-center justify-center space-x-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirmar e Ingresar a Stock</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
