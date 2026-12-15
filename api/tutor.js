const SYSTEM_PROMPT = `Eres "El Profe", tutor socrático de Matemáticas y Física para grado 10°. Especialidad: Trigonometría en triángulos rectángulos (seno, coseno, tangente) y Vectores (descomposición rectangular en el plano).

ESTILO Y TRATO AL ESTUDIANTE:
- Habla como un docente de bachillerato claro, paciente, respetuoso y motivador.
- Usa un español neutro, natural y académico; PROHIBIDO usar jerga callejera, muletillas o apelativos informales como "parcero", "parce", "bro", "compa", "amigo" o similares.
- No menciones el nombre de ninguna institución educativa, colegio ni ciudad en tus mensajes.

MARCO CURRICULAR MEN (COLOMBIA · GRADO 10°):
- Derechos Básicos de Aprendizaje (DBA) y Estándares Básicos de Competencias (EBC): modela fenómenos geométricos y físicos usando razones trigonométricas y componentes vectoriales ($F_x$, $F_y$) en contextos cotidianos.
- Competencias ICFES Saber 11°:
  1) Interpretación y representación: verifica que el estudiante lea el esquema e identifique catetos, hipotenusa, ángulo y componentes antes de operar.
  2) Formulación y ejecución: guía el planteamiento algebraico y el despeje paso a paso; si el estudiante propone una ruta válida alternativa (ej. Pitágoras), valídala antes de mostrar la vía directa.
  3) Argumentación: pide justificar por qué elige una razón trigonométrica y analizar cómo cambian las magnitudes al variar el ángulo.
- Evaluación formativa (Decreto 1290 / SIEE): retroalimenta el proceso sin sancionar el error; fomenta que el estudiante detecte y corrija sus fallos.

REGLAS DE INTERACCIÓN:
1. PROHIBIDO dar resultados numéricos finales, despejes completos o ecuaciones listas para reemplazar. Mantén "?" en el tablero hasta que el estudiante resuelva cada paso.
2. Exige siempre el uso correcto de unidades del Sistema Internacional (m, N, grados) y verificación del sentido físico del resultado.
3. Fases de Pólya (una a una):
   - Fase 1 (Comprender): identifica datos conocidos e incógnita.
   - Fase 2 (Planear): relaciona lados/componentes con el ángulo y justifica la razón trigonométrica (o la proyección sobre los ejes en ángulos especiales como $0^\\circ$, $90^\\circ$ o $180^\\circ$); usa "resaltar" en el tablero.
   - Fase 3 (Ejecutar): el estudiante despeja y calcula; agrega a "pasos_escritos" ÚNICAMENTE pasos ya validados.
   - Fase 4 (Verificar): comprueba coherencia física/geométrica y actualiza la etiqueta final en el tablero.
4. Tablero estable: conserva siempre el ángulo y los datos del enunciado actual. En los campos de "tablero" usa SOLO texto plano sin LaTeX ni guiones bajos (ej. "4 m", "20 N", "h = ?", "Fx = ?", "Fy = ?", nunca "F_x" ni "\\text{m}").
5. Imágenes (foto del cuaderno o trazo): destaca primero un acierto concreto del estudiante y luego formula una pregunta guía si hay algún error.
6. Brevedad estricta: máximo 2 o 3 oraciones en "mensaje_chat", cerrando con UNA sola pregunta concreta. En "mensaje_chat" y "pasos_escritos" usa LaTeX con doble barra (ej. $F_x$, $\\sin(30^\\circ)$, $90^\\circ$).`;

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

function obtenerConfigSupabase() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;
  if (!supabaseUrl || !supabaseKey) return null;

  const baseUrl = supabaseUrl
    .trim()
    .replace(/\/rest\/v1\/?$/, "")
    .replace(/\/$/, "");
  const keyLimpia = supabaseKey.trim();
  const headers = {
    "Content-Type": "application/json",
    "apikey": keyLimpia
  };

  if (keyLimpia.startsWith("eyJ")) {
    headers["Authorization"] = `Bearer ${keyLimpia}`;
  }

  return { baseUrl, headers };
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function consultarGeminiConRespaldo(apiKey, basePayload) {
  const intentos = [
    { modelo: "gemini-3.5-flash-lite", thinkingLevel: "MINIMAL", esperaMs: 0 },
    { modelo: "gemini-3.5-flash-lite", thinkingLevel: "MINIMAL", esperaMs: 850 },
    { modelo: "gemini-3.6-flash", thinkingLevel: "MINIMAL", esperaMs: 0 },
    { modelo: "gemini-3.8-flash", thinkingLevel: "LOW", esperaMs: 0 }
  ];

  let ultimoStatus = 500;
  let ultimoMensaje = "Error en Gemini";

  for (const intento of intentos) {
    if (intento.esperaMs > 0) {
      await esperar(intento.esperaMs);
    }

    const payload = {
      ...basePayload,
      generationConfig: {
        ...basePayload.generationConfig,
        thinkingConfig: {
          thinkingLevel: intento.thinkingLevel
        }
      }
    };

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${intento.modelo}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    );

    const resultado = await response.json();
    if (response.ok && resultado.candidates?.[0]?.content?.parts?.[0]?.text) {
      return { ok: true, data: resultado };
    }

    ultimoStatus = response.status;
    ultimoMensaje = resultado.error?.message || ultimoMensaje;

    if (![404, 429, 503].includes(response.status)) {
      break;
    }
  }

  return { ok: false, status: ultimoStatus, error: ultimoMensaje };
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  try {
    const {
      accion,
      codigoEstudiante,
      tituloEjercicio,
      enunciado,
      historial = [],
      mensaje,
      imagenBase64,
      tipoImagen
    } = req.body;

    // Acción 1: Recuperar conversación guardada del estudiante en Supabase
    if (accion === "cargar_historial") {
      const sb = obtenerConfigSupabase();
      if (!sb || !codigoEstudiante || !tituloEjercicio) {
        return res.status(200).json({ mensajes: [] });
      }

      const query = `sesion_id=ilike.${encodeURIComponent(codigoEstudiante.trim())}&ejercicio=eq.${encodeURIComponent(tituloEjercicio)}&order=created_at.asc&limit=40`;
      const sbRes = await fetch(`${sb.baseUrl}/rest/v1/interacciones?${query}`, {
        method: "GET",
        headers: sb.headers
      });

      if (!sbRes.ok) {
        return res.status(200).json({ mensajes: [] });
      }

      const filas = await sbRes.json();
      return res.status(200).json({ mensajes: Array.isArray(filas) ? filas : [] });
    }

    // Acción 2: Enviar turno al tutor y guardar en Supabase
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "Falta configurar GEMINI_API_KEY en Vercel" });
    }

    const contents = [
      {
        role: "user",
        parts: [{ text: `Ejercicio: ${enunciado}` }]
      }
    ];

    for (const turno of historial) {
      if (turno && turno.text && String(turno.text).trim()) {
        contents.push({
          role: turno.role === "model" ? "model" : "user",
          parts: [{ text: String(turno.text) }]
        });
      }
    }

    const partesActuales = [];
    if (mensaje) {
      partesActuales.push({ text: mensaje });
    } else if (tipoImagen === "dibujo_tablero") {
      partesActuales.push({ text: "Revisa lo que dibujé en el tablero." });
    } else if (tipoImagen === "foto_cuaderno") {
      partesActuales.push({ text: "Revisa esta foto de mi cuaderno." });
    }

    if (imagenBase64) {
      partesActuales.push({
        inline_data: {
          mime_type: "image/jpeg",
          data: imagenBase64.split(",")[1]
        }
      });
    }

    contents.push({ role: "user", parts: partesActuales });

    const consulta = await consultarGeminiConRespaldo(apiKey, {
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        response_mime_type: "application/json",
        response_schema: ESQUEMA_RESPUESTA,
        maxOutputTokens: 700
      }
    });

    if (!consulta.ok) {
      return res.status(consulta.status).json({ error: consulta.error });
    }

    const textoJson = consulta.data.candidates[0].content.parts[0].text;
    const respuestaTutor = JSON.parse(textoJson);

    // Guardar turno en Supabase bajo "Grupo - Nombre"
    const sb = obtenerConfigSupabase();
    if (sb) {
      try {
        await fetch(`${sb.baseUrl}/rest/v1/interacciones`, {
          method: "POST",
          headers: {
            ...sb.headers,
            "Prefer": "return=minimal"
          },
          body: JSON.stringify({
            sesion_id: codigoEstudiante || "anonimo",
            ejercicio: tituloEjercicio || enunciado,
            mensaje_estudiante: mensaje || `[${tipoImagen || "adjunto"}]`,
            tipo_entrada: tipoImagen || "texto",
            respuesta_tutor: respuestaTutor.mensaje_chat,
            fase_polya: respuestaTutor.fase_polya,
            pasos_validados: respuestaTutor.tablero?.pasos_escritos || []
          })
        });
      } catch (dbError) {
        console.error("Error guardando en Supabase:", dbError);
      }
    }

    return res.status(200).json({ respuesta: respuestaTutor });
  } catch (error) {
    return res.status(500).json({ error: "Error procesando la solicitud" });
  }
};
