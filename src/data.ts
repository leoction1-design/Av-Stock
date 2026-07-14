/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ItemInventario, RegistroMovimiento, MuestraEntrenamiento } from './types';

export const TECNICOS_COLOMBIA = [
  'Carlos Restrepo (Coordinador)',
  'Mateo Gómez (Ing. Sonido)',
  'Santiago Uribe (Luminotécnico)',
  'Diana Cardona (Videonivel)',
  'Andrés Montoya (Montajista)',
  'Valentina Ospina (Auxiliar AV)'
];

export const UBICACIONES_COLOMBIA = [
  'Bodega Principal (Sabaneta)',
  'Plaza Mayor (Medellín)',
  'Corferias (Bogotá)',
  'Centro de Convenciones (Cartagena)',
  'Teatro Mayor Julio Mario Santo Domingo (Bogotá)',
  'Estadio Atanasio Girardot',
  'Movistar Arena (Bogotá)',
  'Taller de Soporte Técnico'
];

export const INVENTARIO_INICIAL: ItemInventario[] = [
  {
    id: 'AVS-1001',
    nombre: 'Consola de Sonido Yamaha MG16XU',
    categoria: 'Audio',
    cantidad: 2,
    estado: 'Disponible',
    responsable: 'Carlos Restrepo (Coordinador)',
    ubicacion: 'Bodega Principal (Sabaneta)',
    estadoFisico: 'Excelente estado, en estuche rack rígido.',
    fechaRegistro: '2026-07-01',
    codigoPlaca: 'YAM-MG16-01',
    ubicacionGeorreferenciada: 'Bodega Principal (Sabaneta) (6.1512° N, 75.6154° W)'
  },
  {
    id: 'AVS-1002',
    nombre: 'Cables XLR Canon 10 metros Proel',
    categoria: 'Cableado de Señal',
    cantidad: 15,
    estado: 'En Evento',
    responsable: 'Mateo Gómez (Ing. Sonido)',
    ubicacion: 'Plaza Mayor (Medellín)',
    estadoFisico: 'Probados y limpios, amarrados con velcro.',
    fechaRegistro: '2026-07-05',
    codigoPlaca: 'CAB-XLR-10M',
    ubicacionGeorreferenciada: 'Plaza Mayor (Medellín) (6.2442° N, 75.5736° W)'
  },
  {
    id: 'AVS-1003',
    nombre: 'Cabezas Móviles Chauvet Intimidator 375',
    categoria: 'Video/Iluminación',
    cantidad: 4,
    estado: 'En Mantenimiento',
    responsable: 'Santiago Uribe (Luminotécnico)',
    ubicacion: 'Taller de Soporte Técnico',
    estadoFisico: 'Dos unidades requieren cambio de ventilador interno.',
    fechaRegistro: '2026-07-08',
    codigoPlaca: 'CH-MOV-375',
    ubicacionGeorreferenciada: 'Taller de Soporte Técnico (6.2518° N, 75.5636° W)'
  },
  {
    id: 'AVS-1004',
    nombre: 'Acometida Eléctrica PowerCON de 10m',
    categoria: 'Cableado de Corriente',
    cantidad: 8,
    estado: 'Disponible',
    responsable: 'Andrés Montoya (Montajista)',
    ubicacion: 'Bodega Principal (Sabaneta)',
    estadoFisico: 'Buen estado, testeado contra sobrecargas.',
    fechaRegistro: '2026-07-10',
    codigoPlaca: 'POW-CON-10',
    ubicacionGeorreferenciada: 'Bodega Principal (Sabaneta) (6.1512° N, 75.6154° W)'
  },
  {
    id: 'AVS-1005',
    nombre: 'Sistema de Video Switcher Blackmagic ATEM Television Studio',
    categoria: 'Video/Iluminación',
    cantidad: 1,
    estado: 'En Evento',
    responsable: 'Diana Cardona (Videonivel)',
    ubicacion: 'Corferias (Bogotá)',
    estadoFisico: 'Perfecto estado, firmware actualizado.',
    fechaRegistro: '2026-07-03',
    codigoPlaca: 'BM-ATEM-TV',
    ubicacionGeorreferenciada: 'Corferias (Bogotá) (4.6283° N, 74.0900° W)'
  },
  {
    id: 'AVS-1006',
    nombre: 'Micrófono de Mano Shure SM58',
    categoria: 'Audio',
    cantidad: 8,
    estado: 'Disponible',
    responsable: 'Mateo Gómez (Ing. Sonido)',
    ubicacion: 'Bodega Principal (Sabaneta)',
    estadoFisico: 'Limpios, con rejillas desinfectadas.',
    fechaRegistro: '2026-07-12',
    codigoPlaca: 'SH-SM58-08',
    ubicacionGeorreferenciada: 'Bodega Principal (Sabaneta) (6.1512° N, 75.6154° W)'
  }
];

export const HISTORIAL_INICIAL: RegistroMovimiento[] = [
  {
    id: 'MOV-2001',
    itemId: 'AVS-1002',
    nombreItem: 'Cables XLR Canon 10 metros Proel',
    tipoMovimiento: 'Salida',
    cantidad: 15,
    origen: 'Bodega Principal (Sabaneta)',
    destino: 'Plaza Mayor (Medellín)',
    responsable: 'Mateo Gómez (Ing. Sonido)',
    fecha: '2026-07-14T08:00:00-05:00',
    notas: 'Salida para el montaje del Congreso de Tecnología.'
  },
  {
    id: 'MOV-2002',
    itemId: 'AVS-1003',
    nombreItem: 'Cabezas Móviles Chauvet Intimidator 375',
    tipoMovimiento: 'Cambio de Estado',
    cantidad: 2,
    origen: 'Bodega Principal (Sabaneta)',
    destino: 'Taller de Soporte Técnico',
    responsable: 'Santiago Uribe (Luminotécnico)',
    fecha: '2026-07-14T08:30:00-05:00',
    notas: 'Ingreso a taller por ruido extraño en motor de pan.'
  },
  {
    id: 'MOV-2003',
    itemId: 'AVS-1005',
    nombreItem: 'Sistema de Video Switcher Blackmagic ATEM Television Studio',
    tipoMovimiento: 'Salida',
    cantidad: 1,
    origen: 'Bodega Principal (Sabaneta)',
    destino: 'Corferias (Bogotá)',
    responsable: 'Diana Cardona (Videonivel)',
    fecha: '2026-07-13T14:20:00-05:00',
    notas: 'Montaje en Feria del Libro.'
  }
];

export const MUESTRAS_PREDETERMINADAS: MuestraEntrenamiento[] = [
  {
    id: 'REF-M1',
    nombreReferencia: 'Conector Neutrik Speakon NL4FX',
    categoria: 'Cableado de Señal',
    descripcionTecnica: 'Conector de cable Speakon de 4 polos, alivio de tensión tipo mandril, buje gris oscuro para conexiones de amplificación de alta gama.',
    caracteristicasClave: 'Conector cilíndrico de acoplamiento por giro de seguridad, marca Neutrik grabada en el chasis, anillo de color gris oscuro o azul en el centro.',
    fotoUrl: 'https://images.unsplash.com/photo-1618220179428-22790b461013?w=300&auto=format&fit=crop&q=60',
    fechaAgregado: '2026-07-14'
  },
  {
    id: 'REF-M2',
    nombreReferencia: 'Micrófono de Mano Shure SM58',
    categoria: 'Audio',
    descripcionTecnica: 'Micrófono vocal dinámico profesional, patrón polar cardioide, respuesta de frecuencia adaptada para voces con atenuación de graves.',
    caracteristicasClave: 'Rejilla metálica redonda cromada, mango metálico color gris oscuro mate, anillo negro de Shure de goma en la junta de la rejilla.',
    fotoUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=60',
    fechaAgregado: '2026-07-14'
  },
  {
    id: 'REF-M3',
    nombreReferencia: 'Reflector de Iluminación Par LED RGBW',
    categoria: 'Video/Iluminación',
    descripcionTecnica: 'Reflector Par LED de 54 focos de 3W, mezcla de color suave RGBW, operación DMX-512 o autónoma para montajes en truss.',
    caracteristicasClave: 'Múltiples focos emisores LED en panel circular plano, doble brazo de soporte metálico de color negro con perillas de apriete laterales.',
    fotoUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=60',
    fechaAgregado: '2026-07-14'
  }
];
