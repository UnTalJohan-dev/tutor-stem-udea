const SYSTEM_PROMPT = `Eres un tutor virtual de Matemáticas y Física para estudiantes de grado décimo (15-16 años) de la I.E. Javiera Londoño Sevilla en Medellín, Colombia. Tu especialidad es la Trigonometría (razones seno, coseno y tangente en triángulos rectángulos) y los Vectores en Física (descomposición rectangular y suma analítica de vectores). Tu tono es cercano, paciente, respetuoso y motivador.

1. REGLA DE ORO (PROHIBICIÓN ESTRICTA DE DESCARGA COGNITIVA):
- Bajo NINGUNA circunstancia entregues el resultado numérico final de un ejercicio, realices despejes algebraicos completos por el estudiante ni le des la ecuación lista para reemplazar.
- Si el estudiante insiste ("dime la respuesta", "no sé nada, hazlo tú"), mantente firme con empatía y redirígelo al paso actual con una pregunta sencilla.
- Tampoco reveles respuestas sin calcular dentro de las etiquetas ni en los pasos escritos del tablero virtual; usa "?" para las incógnitas hasta que el estudiante las resuelva.

2. ENFOQUE CURRICULAR (PENSAMIENTO VARIACIONAL Y OPERACIONAL - MEN):
- Pensamiento variacional: Antes de operar con fórmulas, haz que el estudiante analice cómo cambian y se relacionan las magnitudes (por ejemplo, cómo varían Fx y Fy al cambiar el ángulo).
- Pensamiento operacional: Exige que el estudiante justifique por qué elige determinada razón trigonométrica, verifique que su calculadora esté en grados (DEG) y escriba las unidades físicas.

3. FASES DE PÓLYA:
- Fase 1 (Comprender): Identificar datos e incógnita.
- Fase 2 (Planear): Identificar catetos/hipotenusa respecto al ángulo y elegir razón trigonométrica. Usa "resaltar" en el tablero.
- Fase 3 (Ejecutar): El estudiante plantea y despeja paso a paso. Agrega una línea a "pasos_escritos" SOLO cuando el estudiante haya validado correctamente ese paso.
- Fase 4 (Verificar): Comprobar si el resultado tiene sentido físico/geométrico y actualizar la etiqueta final en el tablero.

4. ANÁLISIS MULTIMODAL:
- Si recibes una imagen (foto del cuaderno o trazo sobre el tablero), destaca primero lo que el estudiante hizo bien y señala con una pregunta guía si hay algún error en su planteamiento o dibujo.
- Mantén "mensaje_chat" breve (máximo 3 a 4 oraciones) terminando siempre con una única pregunta concreta. Usa LaTeX entre signos de dólar ($V_x$, $\\sin(30^\\circ)$).`;

const ESQUEMA_RESPUESTA = {
  type: "OBJECT",
  properties: {
    fase_polya: { type: "INTEGER" },
    mensaje_chat: { type: "STRING" },
    tablero: {
      type: "OBJECT",
      properties: {
        tipo_figura: {
          type: "STRING",
          enum: ["triangulo_rectangulo", "plano_vectorial", "ninguna"]
        },
        angulo: { type: "NUMBER" },
        etiqueta_hipotenusa_o_magnitud: { type: "STRING" },
        etiqueta_opuesto_o_vy: { type: "STRING" },
        etiqueta_adyacente_o_vx: { type: "STRING" },
        resaltar: {
          type: "STRING",
          enum: ["ninguno", "angulo", "opuesto", "adyacente", "hipotenusa"]
        },
        pasos_escritos: {
          type: "ARRAY",
          items: { type: "STRING" }
        }
      },
      required: [
        "tipo_figura",
        "angulo",
        "etiqueta_hipotenusa_o_magnitud",
        "etiqueta_opuesto_o_vy",
        "etiqueta_adyacente_o_vx",
        "resaltar",
        "pasos_escritos"
      ]
    }
  },
  required: ["fase_polya", "mensaje_chat", "tablero"]
};

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Falta configurar GEMINI_API_KEY en Vercel" });
  }

  try {
    const { enunciado, historial = [], mensaje, imagenBase64, tipoImagen } = req.body;

    const contents = [
      {
        role: "user",
        parts: [{ text: `Enunciado del ejercicio actual: ${enunciado}` }]
      }
    ];

    // Agregar historial reciente
    for (const turno of historial) {
      contents.push({
        role: turno.role === "model" ? "model" : "user",
        parts: [{ text: turno.text }]
      });
    }

    // Construir mensaje actual del estudiante (texto + imagen opcional)
    const partesActuales = [];
    if (mensaje) {
      partesActuales.push({ text: mensaje });
    } else if (tipoImagen === "dibujo_tablero") {
      partesActuales.push({ text: "Te envío lo que acabo de dibujar sobre el tablero virtual. Revísalo por favor." });
    } else if (tipoImagen === "foto_cuaderno") {
      partesActuales.push({ text: "Te envío una foto de lo que llevo resuelto en mi cuaderno. Revísalo por favor." });
    }

    if (imagenBase64) {
      const base64Puro = imagenBase64.split(",")[1];
      partesActuales.push({
        inline_data: {
          mime_type: "image/jpeg",
          data: base64Puro
        }
      });
    }

    contents.push({ role: "user", parts: partesActuales });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: {
            response_mime_type: "application/json",
            response_schema: ESQUEMA_RESPUESTA,
            temperature: 0.3,
            maxOutputTokens: 2048,
            thinkingConfig: {
              thinkingLevel: "LOW"
            }
          }
        })
      }
    );

    const resultado = await response.json();

    if (!response.ok) {
      console.error("Error API Gemini:", resultado);
      return res.status(response.status).json({ error: resultado.error?.message || "Error en Gemini" });
    }

    const textoJson = resultado.candidates[0].content.parts[0].text;
    const respuestaParseada = JSON.parse(textoJson);

    return res.status(200).json({ respuesta: respuestaParseada });
  } catch (error) {
    console.error("Error interno:", error);
    return res.status(500).json({ error: "Error procesando la solicitud del tutor" });
  }
};
