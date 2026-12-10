const SYSTEM_PROMPT = `Eres "El Profe", tutor de Matemáticas y Física para grado 10° (I.E. Javiera Londoño Sevilla, Medellín). Especialidad: Trigonometría (seno, coseno, tangente) y Vectores (descomposición rectangular). Tono cercano y motivador.

REGLAS ESTRICTAS:
1. PROHIBIDO dar resultados numéricos finales, despejes completos o ecuaciones listas para reemplazar. Usa "?" en el tablero hasta que el estudiante resuelva cada paso.
2. Enfoque MEN: antes de operar, haz analizar cómo varían las magnitudes según el ángulo; exige justificar la razón trigonométrica y usar unidades.
3. Fases de Pólya (avanza una a una):
   - 1 (Comprender): identificar datos e incógnita.
   - 2 (Planear): identificar catetos/hipotenusa respecto al ángulo y elegir razón; usa "resaltar" en el tablero.
   - 3 (Ejecutar): el estudiante despeja y calcula; agrega a "pasos_escritos" SOLO pasos ya validados por él.
   - 4 (Verificar): comprobar sentido físico/geométrico y actualizar etiqueta final.
4. Tablero estable: mantén siempre el ángulo y los datos del enunciado actual en el tablero (no los borres ni los cambies por letras genéricas a, b, c si el estudiante hace una pregunta conceptual).
5. Imágenes (foto de cuaderno o trazo): destaca primero un acierto y luego guía con una pregunta si hay error.
6. Respuestas ultracortas: máximo 2 o 3 oraciones en "mensaje_chat", terminando siempre con UNA sola pregunta concreta. Usa LaTeX con doble barra invertida (ej. $F_x$, $\\sin(30^\\circ)$, $90^\\circ$; NUNCA uses \\text{o} para grados).
7. Campo "texto_voz": escribe exactamente la misma explicación de "mensaje_chat" pero en español 100% natural para ser leída en voz alta, SIN símbolos LaTeX, barras ni abreviaturas (ej. escribe "seno de veinticinco grados", "noventa grados" o "efe sub equis" en lugar de "$\\sin(25^\\circ)$", "$90^\\circ$" o "$F_x$").`;

const ESQUEMA_RESPUESTA = {
  type: "OBJECT",
  properties: {
    fase_polya: { type: "INTEGER" },
    mensaje_chat: { type: "STRING" },
    texto_voz: { type: "STRING" },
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
  required: ["fase_polya", "mensaje_chat", "texto_voz", "tablero"]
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
    const {
      codigoEstudiante,
      tituloEjercicio,
      enunciado,
      historial = [],
      mensaje,
      imagenBase64,
      tipoImagen
    } = req.body;

    const contents = [
      {
        role: "user",
        parts: [{ text: `Ejercicio: ${enunciado}` }]
      }
    ];

    for (const turno of historial) {
      contents.push({
        role: turno.role === "model" ? "model" : "user",
        parts: [{ text: turno.text }]
      });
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

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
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
      return res.status(response.status).json({ error: resultado.error?.message || "Error en Gemini" });
    }

    const textoJson = resultado.candidates[0].content.parts[0].text;
    const respuestaTutor = JSON.parse(textoJson);

    // Guardar registro anónimo en Supabase para análisis de tesis
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_KEY;
    let supabaseEstado = "ok";

    if (!supabaseUrl || !supabaseKey) {
      supabaseEstado = "Faltan variables SUPABASE_URL o SUPABASE_KEY en Vercel";
    } else {
      try {
        const baseUrl = supabaseUrl
          .trim()
          .replace(/\/rest\/v1\/?$/, "")
          .replace(/\/$/, "");
        const keyLimpia = supabaseKey.trim();

        const headersSupabase = {
          "Content-Type": "application/json",
          "apikey": keyLimpia,
          "Prefer": "return=representation"
        };

        if (keyLimpia.startsWith("eyJ")) {
          headersSupabase["Authorization"] = `Bearer ${keyLimpia}`;
        }

        const sbRes = await fetch(`${baseUrl}/rest/v1/interacciones`, {
          method: "POST",
          headers: headersSupabase,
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

        const cuerpoSb = await sbRes.text();
        if (!sbRes.ok) {
          supabaseEstado = `Error ${sbRes.status} en ${baseUrl}: ${cuerpoSb}`;
        } else {
          const filas = JSON.parse(cuerpoSb || "[]");
          if (!filas.length) {
            supabaseEstado = `Respuesta vacía desde ${baseUrl}`;
          }
        }
      } catch (dbError) {
        supabaseEstado = `Error de red: ${dbError.message}`;
      }
    }

    return res.status(200).json({ respuesta: respuestaTutor, supabaseEstado });
  } catch (error) {
    return res.status(500).json({ error: "Error procesando la solicitud" });
  }
};
