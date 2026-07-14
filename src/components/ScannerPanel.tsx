/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Sparkles, RefreshCw, AlertTriangle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { AnalisisEquipo, CategoriaItem, MuestraEntrenamiento } from '../types';
import ScanReviewModal from './ScanReviewModal';

interface ScannerPanelProps {
  onItemConfirmed: (item: {
    nombre: string;
    categoria: CategoriaItem;
    cantidad: number;
    estado: 'Disponible' | 'En Evento' | 'En Mantenimiento';
    responsable: string;
    ubicacion: string;
    estadoFisico: string;
    codigoPlaca?: string;
    ubicacionGeorreferenciada?: string;
  }) => void;
  muestras: MuestraEntrenamiento[];
}

// Plantillas de simulación de equipos AV comunes en Colombia para pruebas rápidas
const SIMULACIONES_AV = [
  {
    id: 'sim-1',
    nombre: 'Cables Canon XLR (Mesa de Audio)',
    descripcion: 'Simular escaneo de cables de micrófono apilados.',
    imagenUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=150&auto=format&fit=crop&q=60',
    // Base64 de un punto gris diminuto para mandar al servidor
    base64: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    offlineResult: {
      nombre: 'Cables XLR Canon Neutrik 5m',
      categoria: 'Cableado de Señal' as CategoriaItem,
      cantidad: 6,
      estadoFisico: 'Buen estado, amarrados con cinta velcro de color azul.',
      codigoPlaca: 'AV-XLR-7729'
    }
  },
  {
    id: 'sim-2',
    nombre: 'Consola Análoga (Mezcladora)',
    descripcion: 'Simular escaneo de mezcladora de sonido de 12 canales.',
    imagenUrl: 'https://images.unsplash.com/photo-1516280440614-37939bbacd6a?w=150&auto=format&fit=crop&q=60',
    base64: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    offlineResult: {
      nombre: 'Consola de Sonido Análoga de 12 Ch',
      categoria: 'Audio' as CategoriaItem,
      cantidad: 1,
      estadoFisico: 'Se ve en buen estado, todos los faders y potenciómetros intactos.',
      codigoPlaca: 'AV-YAM-0428'
    }
  },
  {
    id: 'sim-3',
    nombre: 'Reflector Par LED (Iluminación)',
    descripcion: 'Simular escaneo de panel de iluminación LED en trípode.',
    imagenUrl: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=150&auto=format&fit=crop&q=60',
    base64: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    offlineResult: {
      nombre: 'Panel LED RGBW de 64 Canales',
      categoria: 'Video/Iluminación' as CategoriaItem,
      cantidad: 2,
      estadoFisico: 'Presenta ligeras marcas de raspaduras en el chasis, pero los diodos LED están perfectos.',
      codigoPlaca: 'AV-LED-9801'
    }
  }
];

export default function ScannerPanel({ onItemConfirmed, muestras }: ScannerPanelProps) {
  const [streamActive, setStreamActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState('');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<AnalisisEquipo | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Mensajes divertidos e inmersivos en el dialecto técnico de Colombia para el cargador
  const mensajeriaProgreso = [
    'Estableciendo canal seguro con Gemini AI...',
    'Analizando pixeles en primer plano...',
    'Buscando conectores (XLR, HDMI, PowerCON)...',
    'Calculando mangueras de señal y acometidas...',
    'Consultando base técnica de AV-Stock Co...',
    'Determinando estado del chasis y cantidad de elementos...',
    'Adaptando ficha al estándar logístico colombiano...'
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (analyzing) {
      let idx = 0;
      setAnalysisProgress(mensajeriaProgreso[0]);
      interval = setInterval(() => {
        idx = (idx + 1) % mensajeriaProgreso.length;
        setAnalysisProgress(mensajeriaProgreso[idx]);
      }, 2200);
    }
    return () => clearInterval(interval);
  }, [analyzing]);

  // Limpiar recursos de cámara al desmontar
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCapturedImage(null);
    setAnalysisError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' } // Cámara trasera preferente
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setStreamActive(true);
    } catch (err: any) {
      console.error('Error al acceder a la cámara:', err);
      alert('No se pudo acceder a la cámara. Verifique los permisos o use el botón de "Subir Foto".');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setStreamActive(false);
  };

  const captureSnapshot = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setCapturedImage(dataUrl);
      stopCamera();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setCapturedImage(event.target.result as string);
        stopCamera();
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const scanWithGemini = async (base64Image: string, offlineFallbackData?: AnalisisEquipo) => {
    setAnalyzing(true);
    setAnalysisError(null);
    
    try {
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: base64Image,
          mimeType: 'image/jpeg',
          muestras: muestras.map(m => ({
            nombreReferencia: m.nombreReferencia,
            categoria: m.categoria,
            descripcionTecnica: m.descripcionTecnica,
            caracteristicasClave: m.caracteristicasClave
          }))
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Error del servidor (${response.status})`);
      }

      const result = await response.json();
      setScannedResult(result);
      setIsReviewOpen(true);
    } catch (err: any) {
      console.error('Error en escaneo con IA:', err);
      
      // Si hay un error, pero el usuario seleccionó una simulación o queremos un flujo sin caídas,
      // podemos usar un fallback local instructivo pero funcional:
      if (offlineFallbackData) {
        console.log('Usando simulación de datos offline debido a error de API.');
        setTimeout(() => {
          setScannedResult(offlineFallbackData);
          setIsReviewOpen(true);
          setAnalyzing(false);
        }, 3000);
        return;
      }

      // Si fue una foto real, ofrecemos un fallback inteligente para que el usuario pueda registrar manualmente
      // en vez de frustrarse con un error de red o falta de API key
      const fallbackManual: AnalisisEquipo = {
        nombre: 'Equipo Audiovisual No Identificado',
        categoria: 'Audio',
        cantidad: 1,
        estadoFisico: 'Inspeccionado visualmente (Ingreso Manual)'
      };

      setAnalysisError(
        err.message?.includes('GEMINI_API_KEY') 
          ? 'La API Key de Gemini no está configurada o es inválida. ¿Deseas ingresar los datos manualmente para probar el sistema de inventario?'
          : `Ocurrió un inconveniente: ${err.message || 'Verifica la conexión.'}. ¿Deseas hacer un ingreso manual?`
      );
      
      setScannedResult(fallbackManual);
    } finally {
      // Solo desactivamos el loader si no entramos al timer del fallback
      if (!offlineFallbackData) {
        setAnalyzing(false);
      }
    }
  };

  const handleQuickSimulation = (sim: typeof SIMULACIONES_AV[0]) => {
    // Almacenamos la URL de la imagen de Unsplash para mostrarla en el modal
    setCapturedImage(sim.imagenUrl);
    scanWithGemini(sim.base64, sim.offlineResult);
  };

  const handleRetry = () => {
    setCapturedImage(null);
    setScannedResult(null);
    setAnalysisError(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Tarjeta del Escáner Principal */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800/60 bg-slate-900/40 flex items-center justify-between">
          <div>
            <h2 className="text-md font-display font-semibold text-slate-100 flex items-center space-x-2">
              <Camera className="w-5 h-5 text-orange-400" />
              <span>Escáner de Equipos Audiovisuales</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Toma una foto de bafles, cables, consolas o paneles para cargarlos con IA.
            </p>
          </div>
          <Sparkles className="w-5 h-5 text-orange-500 animate-pulse hidden sm:block" />
        </div>

        <div className="p-6 flex flex-col items-center justify-center min-h-[300px] relative">
          
          {/* 1. Loader de análisis con IA */}
          {analyzing && (
            <div className="absolute inset-0 bg-slate-950/95 z-20 flex flex-col items-center justify-center p-6 text-center animate-fade-in">
              <div className="relative mb-6">
                <div className="w-16 h-16 border-4 border-orange-500/20 border-t-orange-400 rounded-full animate-spin"></div>
                <Sparkles className="w-6 h-6 text-orange-400 absolute inset-0 m-auto animate-pulse" />
              </div>
              <h3 className="font-display font-bold text-lg text-white">Analizando con Gemini AI</h3>
              <p className="text-xs text-slate-400 mt-2 max-w-xs font-mono h-12 flex items-center justify-center">
                {analysisProgress}
              </p>
              <div className="mt-4 px-3 py-1 bg-orange-950/30 border border-orange-800/40 rounded text-[10px] text-orange-400 font-mono tracking-wider">
                PROCESAMIENTO MULTIMODAL ACTIVO
              </div>
            </div>
          )}

          {/* 2. Capturando desde Cámara en Vivo */}
          {streamActive && !capturedImage && (
            <div className="w-full max-w-md bg-black rounded-xl overflow-hidden border border-slate-800 relative shadow-inner">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-64 object-cover transform scale-x-100"
              />
              <div className="absolute top-3 left-3 bg-red-600 text-[10px] font-mono text-white px-2 py-0.5 rounded-full flex items-center space-x-1 animate-pulse">
                <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
                <span>CAMARA EN VIVO</span>
              </div>
              <div className="absolute bottom-4 inset-x-0 flex justify-center space-x-3 px-4">
                <button
                  type="button"
                  onClick={captureSnapshot}
                  className="bg-orange-500 hover:bg-orange-400 text-slate-950 font-semibold px-4 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-lg shadow-orange-500/20 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capturar Equipo</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-xl text-xs cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {/* 3. Mostrar Foto Capturada / Cargada */}
          {capturedImage && !streamActive && (
            <div className="w-full max-w-md flex flex-col items-center space-y-4">
              <div className="relative rounded-xl overflow-hidden border border-slate-700 shadow-lg bg-black">
                <img 
                  src={capturedImage} 
                  alt="Capturado" 
                  className="w-full max-h-64 object-contain" 
                />
                <button
                  type="button"
                  onClick={handleRetry}
                  className="absolute top-3 right-3 bg-slate-900/80 hover:bg-slate-950 text-slate-300 hover:text-white p-2 rounded-lg text-xs flex items-center space-x-1 backdrop-blur-sm transition-colors border border-slate-800"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tomar otra</span>
                </button>
              </div>

              {analysisError ? (
                <div className="w-full bg-slate-950 border border-amber-500/20 rounded-xl p-4 space-y-3">
                  <div className="flex items-start space-x-2.5 text-amber-400">
                    <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="text-xs font-semibold text-slate-200">Aviso del Sistema</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        {analysisError}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 pt-1 border-t border-slate-900">
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs px-3 py-1.5 rounded-lg"
                    >
                      Intentar de Nuevo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAnalysisError(null);
                        setIsReviewOpen(true);
                      }}
                      className="bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs px-3 py-1.5 rounded-lg font-medium"
                    >
                      Ingreso Manual Rápido
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => scanWithGemini(capturedImage)}
                  className="w-full bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white font-medium py-2.5 px-4 rounded-xl text-sm shadow-lg shadow-orange-500/15 flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Analizar Equipo con Gemini AI</span>
                </button>
              )}
            </div>
          )}

          {/* 4. Estado de Espera Inicial */}
          {!streamActive && !capturedImage && (
            <div className="text-center space-y-6 max-w-sm py-4 animate-fade-in">
              <div className="w-16 h-16 bg-slate-800/40 rounded-2xl flex items-center justify-center mx-auto border border-slate-700/50">
                <Camera className="w-8 h-8 text-slate-400" />
              </div>
              <div className="space-y-2">
                <p className="text-slate-300 font-medium text-sm">¿Cómo quieres registrar el equipo?</p>
                <p className="text-xs text-slate-500">
                  Usa la cámara del celular desde el set o sube una foto de tu galería en segundos.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={startCamera}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer border border-slate-700"
                >
                  <Camera className="w-4 h-4 text-orange-400" />
                  <span>Usar Cámara en Vivo</span>
                </button>

                <button
                  type="button"
                  onClick={triggerFileInput}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer border border-slate-700"
                >
                  <Upload className="w-4 h-4 text-orange-400" />
                  <span>Subir de Galería / Archivo</span>
                </button>
              </div>

              {/* Input de archivo oculto */}
              <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                className="hidden" 
              />
            </div>
          )}

        </div>
      </div>

      {/* Panel de Simulaciones Rápidas (Especial para Pruebas en AI Studio) */}
      <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5">
        <div className="flex items-center space-x-2 mb-3">
          <Sparkles className="w-4 h-4 text-orange-400" />
          <h3 className="text-xs font-mono text-slate-300 uppercase tracking-wider">
            Plantilla de Prueba Rápida (Recomendado para Demo)
          </h3>
        </div>
        <p className="text-xs text-slate-400 mb-4 leading-relaxed">
          ¿No tienes una foto a la mano? Selecciona una plantilla representativa de un montaje audiovisual en Colombia para simular el análisis inmediato de Gemini.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SIMULACIONES_AV.map((sim) => (
            <button
              key={sim.id}
              type="button"
              disabled={analyzing}
              onClick={() => handleQuickSimulation(sim)}
              className="flex items-center space-x-3 bg-slate-950 hover:bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-xl p-2.5 text-left transition-all cursor-pointer group disabled:opacity-50"
            >
              <img 
                src={sim.imagenUrl} 
                alt={sim.nombre} 
                className="w-12 h-12 rounded-lg object-cover border border-slate-800 shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-semibold text-slate-200 truncate group-hover:text-orange-400 transition-colors">
                  {sim.nombre}
                </h4>
                <p className="text-[10px] text-slate-500 truncate">{sim.descripcion}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Modal de Revisión de Datos */}
      <ScanReviewModal
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        scannedData={scannedResult}
        fotoUrl={capturedImage}
        onConfirm={onItemConfirmed}
      />

    </div>
  );
}
