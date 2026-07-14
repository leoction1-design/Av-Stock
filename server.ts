/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Configurar límites para recibir imágenes en base64
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));

// Inicializar cliente de Gemini de manera perezosa (lazy)
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("ADVERTENCIA: GEMINI_API_KEY no está configurada en las variables de entorno.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Endpoint de prueba de salud
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Endpoint para escanear y analizar la foto del equipo AV
app.post('/api/scan', async (req, res) => {
  try {
    const { image, mimeType, muestras } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'La imagen en formato base64 es requerida.' });
    }

    const ai = getGeminiClient();
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: 'Servicio de IA no configurado. Por favor configure GEMINI_API_KEY en el panel de secretos.'
      });
    }

    // Limpiar el prefijo data:image/...;base64, si existe
    let cleanBase64 = image;
    let detectedMimeType = mimeType || 'image/jpeg';

    if (image.startsWith('data:')) {
      const match = image.match(/^data:([^;]+);base64,(.*)$/);
      if (match) {
        detectedMimeType = match[1];
        cleanBase64 = match[2];
      }
    }

    // Generar bloque de texto para la base de conocimiento provista por el usuario
    let baseConocimientoPrompt = '';
    if (muestras && Array.isArray(muestras) && muestras.length > 0) {
      baseConocimientoPrompt = '\n\nBASE DE CONOCIMIENTO Y MUESTRAS DE ENTRENAMIENTO PROVISTAS POR EL USUARIO (Úsalas para reconocer, nombrar y clasificar los equipos similares):\n';
      muestras.forEach((m: any, idx: number) => {
        baseConocimientoPrompt += `[Muestra #${idx + 1}]
- Nombre de Referencia/Modelo: ${m.nombreReferencia}
- Categoría: ${m.categoria}
- Descripción Técnica: ${m.descripcionTecnica}
- Características Clave: ${m.caracteristicasClave}
\n`;
      });
      baseConocimientoPrompt += `\nINSTRUCCIÓN CRÍTICA: Compara visualmente el objeto en la foto con las muestras anteriores. Si el objeto coincide en tipo, forma o descripción con alguna muestra, debes clasificarlo con la misma Categoría y usar un Nombre similar o idéntico, adaptando la cantidad según lo que veas.`;
    }

    // Preparar las instrucciones del sistema y el prompt en el dialecto técnico local de Colombia
    const systemInstruction = `Actúas como un experto coordinador de inventario y soporte técnico audiovisual en Colombia para la empresa "AV-Stock Co". 
Tu objetivo es analizar una imagen de un equipo, cables o componentes audiovisuales y clasificar el artículo de forma técnica pero usando el vocabulario coloquial y profesional del sector en Colombia.

Además, debes realizar OCR (reconocimiento óptico de caracteres) en la imagen para buscar, leer y extraer de manera precisa cualquier texto que represente un código de barras, código QR, número de serie, placa física de inventario o ID del equipo (ej: "AV-BOG-042", "PL-9872", "SN-10293").

Instrucciones de categorización:
1. 'Audio': Consolas de sonido, micrófonos, bafles, parlantes, monitores de retorno, audífonos, bases, directas, etc.
2. 'Video/Iluminación': Pantallas, proyectores, paneles LED, cabezas móviles, grabadores, switches de video, cámaras, trípodes, etc.
3. 'Cableado de Señal': Cables de micrófono (Cables Canon o XLR), cables de video (HDMI, SDI), cables de red (Ethernet Cat6), cables plug (TS, TRS), patch cords, mangueras de señal, pulpos, etc.
4. 'Cableado de Corriente': Cables de poder tipo PowerCON, cables interlock, extensiones de corriente (extensiones trifásicas, encauchetados), multitomas, plantas eléctricas portátiles, acometidas, etc.

Debes responder estrictamente en formato JSON con la estructura solicitada. No inventes campos adicionales.`;

    const promptText = `Analiza detalladamente esta foto de equipos audiovisuales. Identifica el artículo principal que aparece en primer plano o es el más representativo.${baseConocimientoPrompt}

- Nombre del artículo: Dale un nombre técnico pero común en el ámbito de eventos en Colombia (ej: 'Cable Canon XLR 5m', 'Consola de Sonido de 12 canales', 'Panel de iluminación LED RGBW', 'Acometida de corriente encauchetada').
- Categoría: Selecciona estrictamente entre: 'Audio', 'Video/Iluminación', 'Cableado de Señal', 'Cableado de Corriente'.
- Cantidad: Estima cuántos ítems iguales o similares de este tipo se pueden contar o distinguir en la imagen. Por lo menos 1.
- Estado Físico: Describe brevemente en español el estado físico aparente (ej: 'Se ve en excelente estado, sin daños estructurales', 'Tiene marcas de uso intenso pero se ve íntegro', 'Presenta cables desgastados o conectores golpeados').
- Código de Placa / Serial: Examina el equipo o su empaque en la imagen con mucha atención. Extrae cualquier texto impreso, etiqueta, número de serie, código de barras o placa de inventario escrita (ej: "AV-BOG-042" o números de serie del fabricante). Si detectas algún código o texto de identificación único, colócalo en 'codigoPlaca'. Si no encuentras ninguno, deja el campo como una cadena vacía "" o no definido.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        {
          inlineData: {
            mimeType: detectedMimeType,
            data: cleanBase64,
          },
        },
        {
          text: promptText,
        },
      ],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nombre: {
              type: Type.STRING,
              description: 'Nombre en español colombiano del artículo audiovisual detectado.',
            },
            categoria: {
              type: Type.STRING,
              description: 'Categoría estricta. Valores válidos: "Audio", "Video/Iluminación", "Cableado de Señal", "Cableado de Corriente".',
            },
            cantidad: {
              type: Type.INTEGER,
              description: 'Número de elementos visibles o estimados en la imagen.',
            },
            estadoFisico: {
              type: Type.STRING,
              description: 'Descripción corta del estado del equipo basado en la inspección visual.',
            },
            codigoPlaca: {
              type: Type.STRING,
              description: 'Código de barras, código QR, número de serie, o placa física de inventario visible en la imagen. Cadena vacía si no se detecta ninguno.',
            },
          },
          required: ['nombre', 'categoria', 'cantidad', 'estadoFisico'],
        },
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error('La respuesta de Gemini está vacía.');
    }

    const result = JSON.parse(responseText.trim());
    res.json(result);

  } catch (error: any) {
    console.error('Error al escanear equipo con Gemini:', error);
    res.status(500).json({
      error: 'Error al procesar la imagen con Inteligencia Artificial.',
      details: error.message || String(error),
    });
  }
});

// Configurar el servidor de desarrollo Vite o servir la compilación de producción
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AV-Stock Co Server] Servidor corriendo en puerto ${PORT}`);
  });
}

startServer();
