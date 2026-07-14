/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CategoriaItem = 'Audio' | 'Video/Iluminación' | 'Cableado de Señal' | 'Cableado de Corriente';

export type EstadoItem = 'Disponible' | 'En Evento' | 'En Mantenimiento';

export interface ItemInventario {
  id: string;
  nombre: string;
  categoria: CategoriaItem;
  cantidad: number;
  estado: EstadoItem;
  responsable: string;
  ubicacion: string;
  estadoFisico: string;
  fechaRegistro: string;
  fotoUrl?: string;
  codigoPlaca?: string; // Código de barras, QR o placa física de inventario
  ubicacionGeorreferenciada?: string; // Ubicación en coordenadas GPS o traducida a sitio clave
}

export interface MuestraEntrenamiento {
  id: string;
  nombreReferencia: string;
  categoria: CategoriaItem;
  descripcionTecnica: string;
  caracteristicasClave: string; // Ej: conectores Neutrik, marcas específicas, dimensiones
  fotoUrl: string; // Almacenado como Data URL (base64)
  fechaAgregado: string;
}

export interface RegistroMovimiento {
  id: string;
  itemId: string;
  nombreItem: string;
  tipoMovimiento: 'Entrada' | 'Salida' | 'Cambio de Estado';
  cantidad: number;
  origen?: string;
  destino?: string;
  responsable: string;
  fecha: string;
  notas?: string;
}

export interface AnalisisEquipo {
  nombre: string;
  categoria: CategoriaItem;
  cantidad: number;
  estadoFisico: string;
  codigoPlaca?: string;
}
