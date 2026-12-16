const ENUNCIADO_LIBRE_DEFAULT = "Escribe el enunciado de tu ejercicio de trigonometría o vectores, o tómale una foto a tu cuaderno con el botón 📷.";

const EJERCICIOS = [
  {
    titulo: "Rampa de acceso (Trigonometría)",
    enunciado: "Para construir una rampa de acceso en la institución, se instala una tabla de $4\\text{ m}$ de longitud formando un ángulo de $25^\\circ$ con el suelo horizontal. ¿Qué altura alcanza el extremo superior de la rampa?",
    saludo: "¡Hola! Vamos a analizar esta rampa juntos. Ya dibujé el triángulo rectángulo en el tablero con los $4\\text{ m}$ y el ángulo de $25^\\circ$. Para empezar, ¿qué lado del triángulo representa la altura $h$ que buscamos y qué datos tenemos?",
    tableroInicial: {
      tipo_figura: "triangulo_rectangulo",
      angulo: 25,
      etiqueta_hipotenusa_o_magnitud: "4 m",
      etiqueta_opuesto_o_vy: "h = ?",
      etiqueta_adyacente_o_vx: "",
      resaltar: "ninguno",
      pasos_escritos: []
    }
  },
  {
    titulo: "Fuerza inclinada (Vectores)",
    enunciado: "Un estudiante hala una caja con una cuerda aplicando una fuerza de $20\\text{ N}$ con un ángulo de $30^\\circ$ respecto al suelo horizontal. Determina el valor de las componentes horizontal ($F_x$) y vertical ($F_y$) de esa fuerza.",
    saludo: "¡Hola! Ya ubiqué el vector de fuerza de $20\\text{ N}$ a $30^\\circ$ en el plano del tablero. Antes de usar cualquier fórmula, observando esa inclinación de $30^\\circ$, ¿cuál de las dos componentes ($F_x$ o $F_y$) crees que tendrá mayor valor y por qué?",
    tableroInicial: {
      tipo_figura: "plano_vectorial",
      angulo: 30,
      etiqueta_hipotenusa_o_magnitud: "20 N",
      etiqueta_opuesto_o_vy: "Fy = ?",
      etiqueta_adyacente_o_vx: "Fx = ?",
      resaltar: "ninguno",
      pasos_escritos: []
    }
  },
  {
    titulo: "Sombra de un poste (Trigonometría)",
    enunciado: "Un poste vertical proyecta una sombra horizontal de $6.5\\text{ m}$ cuando los rayos del sol forman un ángulo de $50^\\circ$ con el suelo. ¿Cuál es la altura del poste?",
    saludo: "¡Hola! Observa el esquema en el tablero: tenemos la sombra en el suelo de $6.5\\text{ m}$ y el ángulo de $50^\\circ$. ¿Qué lados del triángulo rectángulo relacionan el dato que conocemos con la altura $h$ que queremos hallar?",
    tableroInicial: {
      tipo_figura: "triangulo_rectangulo",
      angulo: 50,
      etiqueta_hipotenusa_o_magnitud: "",
      etiqueta_opuesto_o_vy: "h = ?",
      etiqueta_adyacente_o_vx: "6.5 m",
      resaltar: "ninguno",
      pasos_escritos: []
    }
  },
  {
    titulo: "Ejercicio libre",
    enunciado: ENUNCIADO_LIBRE_DEFAULT,
    saludo: "¡Hola! Escribe aquí el ejercicio que estás trabajando en clase o sube una foto de tu cuaderno con el botón de cámara para que lo resolvamos paso a paso.",
    tableroInicial: {
      tipo_figura: "ninguna",
      angulo: 0,
      etiqueta_hipotenusa_o_magnitud: "",
      etiqueta_opuesto_o_vy: "",
      etiqueta_adyacente_o_vx: "",
      resaltar: "ninguno",
      pasos_escritos: []
    }
  }
];

let indiceEjercicioActual = 0;
let historial = [];
let fotoCuadernoBase64 = null;
let hayTrazosUsuario = false;
let dibujando = false;
let colorLapiz = "#e11d48";
let vozActiva = localStorage.getItem("elprofe_voz_activa") !== "false";
let vocesDisponibles = [];
let vozSeleccionada = null;
let grabandoVoz = false;
let tableroActual = null;
let firmaTableroAnterior = null;
let cantidadPasosAnteriores = 0;
let estudianteActual = null;

// Elementos del DOM
const pantallaLogin = document.getElementById("pantalla-login");
const loginGrado = document.getElementById("login-grado");
const loginNombre = document.getElementById("login-nombre");
const btnEntrarLogin = document.getElementById("btn-entrar-login");
const badgeEstudiante = document.getElementById("badge-estudiante");
const textoEstudiante = document.getElementById("texto-estudiante");
const btnSalir = document.getElementById("btn-salir");

const selectorEjercicio = document.getElementById("selector-ejercicio");
const enunciadoEl = document.getElementById("enunciado-problema");
const barraEjercicioLibre = document.getElementById("barra-ejercicio-libre");
const btnReiniciarLibre = document.getElementById("btn-reiniciar-libre");
const svgTablero = document.getElementById("tablero-profesor");
const canvasDibujo = document.getElementById("capa-dibujo");
const ctx = canvasDibujo.getContext("2d");
const listaPasos = document.getElementById("lista-pasos");
const historialChat = document.getElementById("historial-chat");
const inputMensaje = document.getElementById("input-mensaje");
const btnEnviar = document.getElementById("btn-enviar");
const btnFoto = document.getElementById("btn-foto");
const btnMicrofono = document.getElementById("btn-microfono");
const inputFoto = document.getElementById("input-foto");
const previewAdjunto = document.getElementById("preview-adjunto");
const imgPreview = document.getElementById("img-preview");
const btnQuitarFoto = document.getElementById("btn-quitar-foto");
const estadoDibujo = document.getElementById("estado-dibujo");
const btnVoz = document.getElementById("btn-voz");
const selectorVoz = document.getElementById("selector-voz");
const btnTema = document.getElementById("btn-tema");

// Inyectar estilos de animación para los pasos algebraicos
(function inyectarEstilosAnimacionTablero() {
  if (document.getElementById("estilos-animacion-tablero")) return;
  const style = document.createElement("style");
  style.id = "estilos-animacion-tablero";
  style.textContent = `
    @keyframes escribirPasoTablero {
      0% {
        opacity: 0;
        transform: translateX(-12px);
        background-color: rgba(37, 99, 235, 0.22);
      }
      65% {
        opacity: 1;
        transform: translateX(0);
        background-color: rgba(37, 99, 235, 0.14);
      }
      100% {
        opacity: 1;
        transform: translateX(0);
        background-color: transparent;
      }
    }
    .paso-animado {
      animation: escribirPasoTablero 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
      border-radius: 6px;
    }
  `;
  document.head.appendChild(style);
})();

// --- PERSISTENCIA LOCAL DEL ESTADO DEL TABLERO Y ENUNCIADO ---
function obtenerClaveEstadoEjercicio(indice) {
  const id = estudianteActual ? estudianteActual.sesionId : "anonimo";
  return `elprofe_estado_${id}_${indice}`;
}

function obtenerClaveResetLibre() {
  const id = estudianteActual ? estudianteActual.sesionId : "anonimo";
  return `elprofe_reset_libre_${id}`;
}

function guardarEstadoEjercicioLocal(indice, enunciadoTexto, tableroObj) {
  if (!estudianteActual) return;
  try {
    localStorage.setItem(
      obtenerClaveEstadoEjercicio(indice),
      JSON.stringify({
        enunciado: enunciadoTexto,
        tablero: tableroObj
      })
    );
  } catch (e) {
    console.warn("No se pudo guardar estado local:", e);
  }
}

function leerEstadoEjercicioLocal(indice) {
  if (!estudianteActual) return null;
  try {
    const raw = localStorage.getItem(obtenerClaveEstadoEjercicio(indice));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

// --- LÓGICA DE ACCESO SIMPLE (GRUPO Y NOMBRE) ---
function formatearNombre(texto) {
  return texto
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}

function activarSesionEstudiante(grado, nombre) {
  const nombreLimpio = formatearNombre(nombre);
  const sesionId = `${grado} - ${nombreLimpio}`;
  estudianteActual = { grado, nombre: nombreLimpio, sesionId };

  sessionStorage.setItem("elprofe_estudiante", JSON.stringify(estudianteActual));
  textoEstudiante.textContent = `👤 ${grado} · ${nombreLimpio}`;
  badgeEstudiante.classList.remove("oculto");
  pantallaLogin.classList.add("oculto");
}

function procesarIngresoEstudiante() {
  const grado = loginGrado ? loginGrado.value : "";
  const nombre = loginNombre ? loginNombre.value.trim() : "";

  if (!grado) {
    alert("Por favor selecciona tu grupo (10-1 a 10-4).");
    if (loginGrado) loginGrado.focus();
    return;
  }
  if (nombre.length < 2) {
    alert("Por favor escribe tu nombre y apellido.");
    if (loginNombre) loginNombre.focus();
    return;
  }

  activarSesionEstudiante(grado, nombre);
  const indiceGuardado = Number(sessionStorage.getItem("elprofe_ejercicio_actual")) || 0;
  cargarEjercicio(indiceGuardado);
}

window.__elProfeLoginListo = true;

if (btnEntrarLogin) {
  btnEntrarLogin.addEventListener("click", procesarIngresoEstudiante);
}

if (loginNombre) {
  loginNombre.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      procesarIngresoEstudiante();
    }
  });
}

if (btnSalir) {
  btnSalir.addEventListener("click", () => {
    sessionStorage.removeItem("elprofe_estudiante");
    sessionStorage.removeItem("elprofe_ejercicio_actual");
    estudianteActual = null;
    historial = [];
    historialChat.innerHTML = "";
    limpiarCanvasUsuario();
    quitarFoto();
    detenerAudioTutor();
    if (grabandoVoz && reconocimiento) reconocimiento.stop();

    badgeEstudiante.classList.add("oculto");
    loginNombre.value = "";
    pantallaLogin.classList.remove("oculto");
    loginNombre.focus();
  });
}

// --- IMÁGENES DEL AVATAR (.png) Y PRECARGA ---
let srcBocaCerrada = "logo2.png";
let srcBocaAbierta = "logo.png";

const precargaCerrada = new Image();
precargaCerrada.src = srcBocaCerrada;
const precargaAbierta = new Image();
precargaAbierta.src = srcBocaAbierta;

function resolverImagenAvatar(candidatos, asignarCallback) {
  let idx = 0;
  function probarSiguiente() {
    if (idx >= candidatos.length) return;
    const ruta = candidatos[idx++];
    const tester = new Image();
    tester.onload = () => asignarCallback(ruta);
    tester.onerror = probarSiguiente;
    tester.src = ruta;
  }
  probarSiguiente();
}

resolverImagenAvatar(
  ["logo2.png", "logo2.PNG", "logo2.jpg", "logo.png"],
  (rutaValida) => {
    srcBocaCerrada = rutaValida;
    document.querySelectorAll(".avatar-tutor:not(.hablando)").forEach((img) => {
      img.src = srcBocaCerrada;
    });
  }
);

resolverImagenAvatar(
  ["logo.png", "logo.PNG", "logo.jpg"],
  (rutaValida) => {
    srcBocaAbierta = rutaValida;
  }
);

let intervaloHabla = null;
let timeoutHabla = null;
let avatarHablandoActual = null;

function detenerAnimacionHabla() {
  if (intervaloHabla) {
    clearInterval(intervaloHabla);
    intervaloHabla = null;
  }
  if (timeoutHabla) {
    clearTimeout(timeoutHabla);
    timeoutHabla = null;
  }
  if (avatarHablandoActual) {
    avatarHablandoActual.src = srcBocaCerrada;
    avatarHablandoActual.classList.remove("hablando");
    avatarHablandoActual = null;
  }
}

function detenerAudioTutor() {
  detenerAnimacionHabla();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.pause();
    window.speechSynthesis.cancel();
  }
}

function iniciarAnimacionHabla(avatarEl, duracionMs = 0) {
  detenerAnimacionHabla();
  if (!avatarEl || !vozActiva) return;

  avatarHablandoActual = avatarEl;
  avatarEl.classList.add("hablando");
  let bocaAbierta = false;

  intervaloHabla = setInterval(() => {
    bocaAbierta = !bocaAbierta;
    avatarEl.src = bocaAbierta ? srcBocaAbierta : srcBocaCerrada;
  }, 160);

  if (duracionMs > 0) {
    timeoutHabla = setTimeout(detenerAnimacionHabla, duracionMs);
  }
}

// --- LÓGICA DE TEMA OSCURO / CLARO ---
function aplicarTema(oscuro) {
  if (oscuro) {
    document.body.classList.add("tema-oscuro");
    if (btnTema) {
      btnTema.textContent = "☀️ Claro";
      btnTema.style.background = "#f59e0b";
      btnTema.style.color = "#0f172a";
      btnTema.style.borderColor = "#d97706";
    }
  } else {
    document.body.classList.remove("tema-oscuro");
    if (btnTema) {
      btnTema.textContent = "🌙 Oscuro";
      btnTema.style.background = "#334155";
      btnTema.style.color = "#ffffff";
      btnTema.style.borderColor = "#475569";
    }
  }
  localStorage.setItem("elprofe_tema", oscuro ? "oscuro" : "claro");
  if (tableroActual) dibujarTablero(tableroActual, { animar: false });
}

if (localStorage.getItem("elprofe_tema") === "oscuro") {
  aplicarTema(true);
}

if (btnTema) {
  btnTema.addEventListener("click", () => {
    const esOscuroAhora = document.body.classList.contains("tema-oscuro");
    aplicarTema(!esOscuroAhora);
  });
}

// --- LÓGICA DE SALIDA DE VOZ Y CONVERSIÓN LATEX -> LECTURA NATURAL ---
function actualizarInterfazVoz() {
  if (!btnVoz) return;
  if (vozActiva) {
    btnVoz.textContent = "🔊 Voz: ON";
    btnVoz.style.background = "#2563eb";
    if (selectorVoz) {
      selectorVoz.disabled = false;
      selectorVoz.style.opacity = "1";
    }
  } else {
    btnVoz.textContent = "🔇 Voz: OFF";
    btnVoz.style.background = "#475569";
    if (selectorVoz) {
      selectorVoz.disabled = true;
      selectorVoz.style.opacity = "0.6";
    }
    detenerAudioTutor();
  }
}

actualizarInterfazVoz();

function poblarVocesEspanol() {
  if (!("speechSynthesis" in window)) {
    if (selectorVoz) selectorVoz.style.display = "none";
    return;
  }

  const todas = window.speechSynthesis.getVoices();
  if (!todas.length) return;

  const enEspanol = todas.filter((v) => v.lang.toLowerCase().startsWith("es"));
  vocesDisponibles = enEspanol.length ? enEspanol : todas;

  const vozGuardada = localStorage.getItem("elprofe_voz_preferida");
  selectorVoz.innerHTML = "";

  vocesDisponibles.forEach((voz) => {
    const opt = document.createElement("option");
    opt.value = voz.name;
    const nombreLimpio = voz.name
      .replace("Microsoft ", "")
      .replace("Google ", "")
      .replace("Online (Natural) - ", "")
      .replace("Spanish ", "");
    opt.textContent = `${nombreLimpio} (${voz.lang})`;
    selectorVoz.appendChild(opt);
  });

  const encontrada =
    vocesDisponibles.find((v) => v.name === vozGuardada) ||
    vocesDisponibles.find((v) => /Gonzalo|Jorge|Alonso|Raúl|Pablo|Álvaro/i.test(v.name)) ||
    vocesDisponibles.find((v) => v.lang === "es-CO" || v.lang === "es-MX" || v.lang === "es-US") ||
    vocesDisponibles[0];

  if (encontrada) {
    vozSeleccionada = encontrada;
    selectorVoz.value = encontrada.name;
  }
}

if ("speechSynthesis" in window) {
  poblarVocesEspanol();
  window.speechSynthesis.onvoiceschanged = poblarVocesEspanol;
} else if (selectorVoz) {
  selectorVoz.style.display = "none";
}

if (selectorVoz) {
  selectorVoz.addEventListener("change", () => {
    const elegida = vocesDisponibles.find((v) => v.name === selectorVoz.value);
    if (elegida) {
      vozSeleccionada = elegida;
      localStorage.setItem("elprofe_voz_preferida", elegida.name);
      if (vozActiva) {
        const ultimoAvatar = historialChat.querySelector(".fila-mensaje-tutor:last-of-type .avatar-tutor");
        hablarTexto("Hola, así suena mi voz para ayudarte en clase.", true, ultimoAvatar);
      }
    }
  });
}

function prepararTextoParaVoz(texto) {
  if (!texto) return "";
  return limpiarLatexCorrupto(texto)
    .replace(/\\sin/g, "seno")
    .replace(/\\cos/g, "coseno")
    .replace(/\\tan/g, "tangente")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 sobre $2")
    .replace(/\\sqrt\{([^}]+)\}/g, "raíz de $1")
    .replace(/\\cdot|\\times/g, " por ")
    .replace(/\\theta/g, "teta")
    .replace(/\^\\circ|\^\{\\circ\}|°/g, " grados")
    .replace(/F_x/g, "efe sub equis")
    .replace(/F_y/g, "efe sub ye")
    .replace(/V_x/g, "uve sub equis")
    .replace(/V_y/g, "uve sub ye")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/[$\\{}^_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hablarTexto(texto, forzar = false, avatarEl = null) {
  if (!texto || !vozActiva) {
    detenerAudioTutor();
    return;
  }

  if (!("speechSynthesis" in window)) return;

  detenerAudioTutor();

  const limpio = prepararTextoParaVoz(texto);
  const duracionMaxSeguridad = Math.max(2500, limpio.length * 85);
  const locucion = new SpeechSynthesisUtterance(limpio);
  locucion.lang = vozSeleccionada ? vozSeleccionada.lang : "es-CO";
  if (vozSeleccionada) locucion.voice = vozSeleccionada;
  locucion.rate = 1.03;
  locucion.pitch = 1.0;

  locucion.onstart = () => {
    if (vozActiva && avatarEl) iniciarAnimacionHabla(avatarEl, duracionMaxSeguridad);
  };
  locucion.onend = () => detenerAnimacionHabla();
  locucion.onerror = () => detenerAnimacionHabla();

  if (avatarEl) {
    iniciarAnimacionHabla(avatarEl, duracionMaxSeguridad);
  }
  window.speechSynthesis.speak(locucion);
}

btnVoz.addEventListener("click", () => {
  vozActiva = !vozActiva;
  localStorage.setItem("elprofe_voz_activa", vozActiva ? "true" : "false");
  actualizarInterfazVoz();
});

// --- LÓGICA DE MICRÓFONO (ESTUDIANTE DICTA RESPUESTA) ---
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let reconocimiento = null;

if (SpeechRecognition) {
  reconocimiento = new SpeechRecognition();
  reconocimiento.lang = "es-CO";
  reconocimiento.interimResults = false;
  reconocimiento.maxAlternatives = 1;

  reconocimiento.onstart = () => {
    grabandoVoz = true;
    btnMicrofono.textContent = "🔴";
    btnMicrofono.style.background = "#fee2e2";
    btnMicrofono.title = "Detener grabación";
    inputMensaje.placeholder = "Escuchando... habla ahora";
  };

  reconocimiento.onresult = (event) => {
    const transcripcion = event.results[0][0].transcript;
    const actual = inputMensaje.value.trim();
    inputMensaje.value = actual ? `${actual} ${transcripcion}` : transcripcion;
    inputMensaje.focus();
  };

  reconocimiento.onerror = (event) => {
    grabandoVoz = false;
    btnMicrofono.textContent = "🎙️";
    btnMicrofono.style.background = "";
    inputMensaje.placeholder = "Escribe tu respuesta, dicta con 🎙️, dibuja en el tablero o sube foto...";

    if (event.error === "not-allowed") {
      alert("Permite el acceso al micrófono en el ícono de la barra de direcciones para poder dictar.");
    } else if (event.error === "audio-capture") {
      alert("No se detectó ningún micrófono conectado en este computador.");
    } else if (event.error === "network") {
      alert("Este navegador bloquea el dictado por voz. Ábrelo en Google Chrome o Microsoft Edge.");
    } else if (event.error !== "aborted" && event.error !== "no-speech") {
      alert("No se pudo usar el micrófono (" + event.error + ").");
    }
  };

  reconocimiento.onend = () => {
    grabandoVoz = false;
    btnMicrofono.textContent = "🎙️";
    btnMicrofono.style.background = "";
    btnMicrofono.title = "Dictar respuesta con el micrófono";
    inputMensaje.placeholder = "Escribe tu respuesta, dicta con 🎙️, dibuja en el tablero o sube foto...";
  };
}

if (btnMicrofono) {
  btnMicrofono.addEventListener("click", () => {
    if (!reconocimiento) {
      alert("Tu navegador no soporta dictado por voz. Prueba en Google Chrome o Microsoft Edge.");
      return;
    }

    if (grabandoVoz) {
      reconocimiento.stop();
    } else {
      detenerAudioTutor();
      inputMensaje.placeholder = "Activando micrófono...";
      setTimeout(() => {
        try {
          reconocimiento.start();
        } catch (err) {
          console.error(err);
        }
      }, 120);
    }
  });
}

// Repara comandos LaTeX corruptos o exponentes de grados truncados (ej. 90^)
function limpiarLatexCorrupto(texto) {
  if (!texto) return "";
  return texto
    .replace(/(\^\{\\circ\}|\^\\circ|°)\s*\$?\s*\r?ango\b/gi, "$1")
    .replace(/\^\s*ext\{o\}/g, "^\\circ")
    .replace(/(\d|\))\s*\\circ\b/g, "$1^\\circ")
    .replace(/(\d+)\^\s*(?:circ\b)?(?=\$|\s|$|[.,;?!])/g, "$1^\\circ")
    .replace(/\t(ext|an|heta|imes|riangle|o\b)/g, "\\t$1")
    .replace(/\f(rac)/g, "\\f$1")
    .replace(/\r(ight|ho)/g, "\\r$1")
    .replace(/\x08(eta|egin|ar)/g, "\\b$1");
}

// Limpia cualquier comando LaTeX, guion bajo o etiquetas inventadas de las etiquetas del tablero SVG
function limpiarEtiquetaTablero(valor) {
  if (valor === null || valor === undefined) return "";
  const limpio = limpiarLatexCorrupto(String(valor))
    .replace(/\$/g, "")
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\^\s*\{\\circ\}|\^\\circ|\\circ/g, "°")
    .replace(/\\(sin|cos|tan)/g, "$1")
    .replace(/[{}]/g, "")
    .replace(/_/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (/^(adx|ady|opu|hip)\s*=\s*\?$/i.test(limpio)) return "";
  return limpio;
}

// Asegura que los pasos de la pizarra tengan delimitadores $ y espacios bien formateados en KaTeX
function formatearPasoMatematico(paso) {
  const texto = limpiarLatexCorrupto(paso)
    .replace(/\bAngulo\b/g, "Ángulo")
    .replace(/(\d+)\s*grados\b/gi, "$1^\\circ");

  if (texto.includes("$")) return texto;

  const matchEtiqueta = texto.match(/^([^:]+:\s*)(.+)$/);
  if (matchEtiqueta) {
    const etiqueta = matchEtiqueta[1];
    const valor = matchEtiqueta[2].trim();
    if (/\\|[=^_{}]/.test(valor)) {
      const valorConUnidades = valor.replace(/(\d)\s+([A-Za-z]+)\b/g, "$1\\text{ $2}");
      return `${etiqueta}$${valorConUnidades}$`;
    }
    return texto;
  }

  if (/\\|[=^_{}]/.test(texto)) {
    const textoConUnidades = texto
      .replace(/^([A-Za-zÁÉÍÓÚáéíóúñÑ\s]+)(=)/, (_, izq, eq) => `\\text{${izq.trim()}} ${eq}`)
      .replace(/(\d)\s+([A-Za-z]+)\b/g, "$1\\text{ $2}");
    return `$${textoConUnidades}$`;
  }

  return texto;
}

function renderizarMatematica(elemento) {
  if (window.renderMathInElement) {
    renderMathInElement(elemento, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }
}

function agregarMensajeChat(rol, texto, imagenUrl = null) {
  const div = document.createElement("div");
  div.className = `mensaje ${rol}`;

  const textoLimpio = rol === "tutor" ? limpiarLatexCorrupto(texto) : texto;
  const spanTexto = document.createElement("span");
  spanTexto.textContent = textoLimpio;
  div.appendChild(spanTexto);

  let avatarEl = null;

  if (rol === "tutor") {
    const fila = document.createElement("div");
    fila.className = "fila-mensaje-tutor";

    avatarEl = document.createElement("img");
    avatarEl.src = srcBocaCerrada;
    avatarEl.alt = "El Profe";
    avatarEl.className = "avatar-tutor";

    if ("speechSynthesis" in window) {
      const btnEscuchar = document.createElement("button");
      btnEscuchar.type = "button";
      btnEscuchar.textContent = " 🔈";
      btnEscuchar.title = "Escuchar este mensaje (requiere Voz: ON)";
      btnEscuchar.style.cssText = "background: none; border: none; cursor: pointer; font-size: 1rem; margin-left: 6px; vertical-align: middle;";
      btnEscuchar.addEventListener("click", () => {
        if (!vozActiva) return;
        hablarTexto(textoLimpio, false, avatarEl);
      });
      div.appendChild(btnEscuchar);
    }

    if (imagenUrl) {
      const img = document.createElement("img");
      img.src = imagenUrl;
      div.appendChild(img);
    }

    fila.appendChild(avatarEl);
    fila.appendChild(div);
    historialChat.appendChild(fila);
  } else {
    if (imagenUrl) {
      const img = document.createElement("img");
      img.src = imagenUrl;
      div.appendChild(img);
    }
    historialChat.appendChild(div);
  }

  renderizarMatematica(spanTexto);
  historialChat.scrollTop = historialChat.scrollHeight;
  return avatarEl;
}

// Helpers para construir atributos de animación mano alzada en SVG
function attrTrazo(animar, duracionMs, retrasoMs) {
  if (!animar) return "";
  return `pathLength="100" class="trazo-mano" style="--dur:${duracionMs}ms; --del:${retrasoMs}ms;"`;
}

function attrTexto(animar, retrasoMs, duracionMs = 300) {
  if (!animar) return "";
  return `class="texto-mano" style="--dur:${duracionMs}ms; --del:${retrasoMs}ms;"`;
}

function dibujarTablero(t, opciones = {}) {
  const { animar = true, forzarRedibujo = false } = opciones;
  const tableroPrevio = tableroActual ? JSON.parse(JSON.stringify(tableroActual)) : null;
  tableroActual = JSON.parse(JSON.stringify(t));

  const esOscuro = document.body.classList.contains("tema-oscuro");
  const colorGrid = esOscuro ? "#1e293b" : "#f1f5f9";
  const colorNormal = esOscuro ? "#f1f5f9" : "#1e293b";
  const colorAngRecto = esOscuro ? "#94a3b8" : "#64748b";
  const colorResaltado = "#f59e0b";

  const etiqHip = limpiarEtiquetaTablero(t.etiqueta_hipotenusa_o_magnitud);
  const etiqOpu = limpiarEtiquetaTablero(t.etiqueta_opuesto_o_vy);
  const etiqAdy = limpiarEtiquetaTablero(t.etiqueta_adyacente_o_vx);

  const anguloNumero = parseFloat(String(t.angulo ?? "").replace(/[^0-9.-]/g, ""));
  const tieneAnguloValido = !Number.isNaN(anguloNumero) && anguloNumero >= 0 && anguloNumero <= 360;
  const anguloLimpio = tieneAnguloValido
    ? `${limpiarEtiquetaTablero(t.angulo).replace(/°+$/, "")}°`
    : "θ";

  // Detectar si cambió la geometría principal o solo se actualizó una etiqueta
  const firmaGeometria = `${t.tipo_figura}|${tieneAnguloValido ? anguloNumero : "none"}`;
  const cambioGeometria = forzarRedibujo || firmaGeometria !== firmaTableroAnterior;
  firmaTableroAnterior = firmaGeometria;

  const animarGeometria = animar && cambioGeometria;
  const animarEtiqHip = animar && (cambioGeometria || limpiarEtiquetaTablero(tableroPrevio?.etiqueta_hipotenusa_o_magnitud) !== etiqHip);
  const animarEtiqOpu = animar && (cambioGeometria || limpiarEtiquetaTablero(tableroPrevio?.etiqueta_opuesto_o_vy) !== etiqOpu);
  const animarEtiqAdy = animar && (cambioGeometria || limpiarEtiquetaTablero(tableroPrevio?.etiqueta_adyacente_o_vx) !== etiqAdy);

  let svgHtml = `<defs>
    <style>
      @keyframes trazarLineaMano {
        from { stroke-dashoffset: 100; }
        to { stroke-dashoffset: 0; }
      }
      @keyframes aparecerElementoMano {
        0% {
          opacity: 0;
          transform: scale(0.88);
        }
        100% {
          opacity: 1;
          transform: scale(1);
        }
      }
      .trazo-mano {
        stroke-dasharray: 100;
        stroke-dashoffset: 100;
        animation: trazarLineaMano var(--dur, 400ms) cubic-bezier(0.25, 0.8, 0.25, 1) var(--del, 0ms) forwards;
      }
      .texto-mano {
        opacity: 0;
        transform-box: fill-box;
        transform-origin: center;
        animation: aparecerElementoMano var(--dur, 300ms) cubic-bezier(0.22, 1, 0.36, 1) var(--del, 0ms) forwards;
      }
    </style>
    <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse">
      <path d="M 25 0 L 0 0 0 25" fill="none" stroke="${colorGrid}" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="500" height="300" fill="url(#grid)" />`;

  if (t.tipo_figura === "triangulo_rectangulo") {
    const cHip = t.resaltar === "hipotenusa" ? colorResaltado : colorNormal;
    const cOpu = t.resaltar === "opuesto" ? colorResaltado : colorNormal;
    const cAdy = t.resaltar === "adyacente" ? colorResaltado : colorNormal;
    const cAng = t.resaltar === "angulo" ? colorResaltado : (esOscuro ? "#60a5fa" : "#2563eb");

    const angVisual = tieneAnguloValido ? Math.max(5, Math.min(89, anguloNumero)) : 32;
    const rad = (angVisual * Math.PI) / 180;

    const x0 = 95;
    const y0 = 245;
    let base = 280;
    let altura = base * Math.tan(rad);
    if (altura > 175) {
      altura = 175;
      base = altura / Math.tan(rad);
    }

    const x1 = x0 + base;
    const y1 = y0 - altura;

    const sq = Math.min(16, base * 0.24, altura * 0.24);

    const rArc = Math.min(50, Math.max(26, base * 0.5));
    const arcX = x0 + rArc * Math.cos(rad);
    const arcY = y0 - rArc * Math.sin(rad);
    const angTextX = x0 + (rArc + 14) * Math.cos(rad / 2);
    const angTextY = Math.min(y0 - 8, y0 - (rArc + 14) * Math.sin(rad / 2) + 4);

    const hipMidX = (x0 + x1) / 2 - Math.sin(rad) * 12;
    const hipMidY = (y0 + y1) / 2 - Math.cos(rad) * 12;

    svgHtml += `
      <!-- Cateto adyacente (base) -->
      <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${cAdy}" stroke-width="${t.resaltar === 'adyacente' ? 5 : 3}" stroke-linecap="round" ${attrTrazo(animarGeometria, 360, 0)}/>
      <!-- Cateto opuesto (altura) -->
      <line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${cOpu}" stroke-width="${t.resaltar === 'opuesto' ? 5 : 3}" stroke-linecap="round" ${attrTrazo(animarGeometria, 360, 260)}/>
      <!-- Hipotenusa -->
      <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${cHip}" stroke-width="${t.resaltar === 'hipotenusa' ? 5 : 3}" stroke-linecap="round" ${attrTrazo(animarGeometria, 420, 520)}/>
      <!-- Ángulo recto -->
      <polyline points="${x1 - sq},${y0} ${x1 - sq},${y0 - sq} ${x1},${y0 - sq}" fill="none" stroke="${colorAngRecto}" stroke-width="2" ${attrTrazo(animarGeometria, 240, 740)}/>
      <!-- Arco del ángulo -->
      <path d="M ${x0 + rArc} ${y0} A ${rArc} ${rArc} 0 0 0 ${arcX} ${arcY}" fill="none" stroke="${cAng}" stroke-width="3" ${attrTrazo(animarGeometria, 280, 860)}/>
      <text x="${angTextX}" y="${angTextY}" font-family="sans-serif" font-size="14" font-weight="bold" fill="${cAng}" ${attrTexto(animarGeometria, 1020)}>${anguloLimpio}</text>
      <!-- Etiquetas -->
      <text x="${hipMidX}" y="${hipMidY}" text-anchor="end" font-family="sans-serif" font-size="15" font-weight="bold" fill="${cHip}" ${attrTexto(animarEtiqHip, cambioGeometria ? 880 : 0)}>${etiqHip}</text>
      <text x="${x1 + 12}" y="${(y0 + y1) / 2 + 5}" text-anchor="start" font-family="sans-serif" font-size="15" font-weight="bold" fill="${cOpu}" ${attrTexto(animarEtiqOpu, cambioGeometria ? 600 : 0)}>${etiqOpu}</text>
      <text x="${(x0 + x1) / 2}" y="${y0 + 24}" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="bold" fill="${cAdy}" ${attrTexto(animarEtiqAdy, cambioGeometria ? 340 : 0)}>${etiqAdy}</text>
    `;
  } else if (t.tipo_figura === "plano_vectorial") {
    const cMag = t.resaltar === "hipotenusa" ? colorResaltado : (esOscuro ? "#60a5fa" : "#2563eb");
    const cVy = t.resaltar === "opuesto" ? colorResaltado : (esOscuro ? "#4ade80" : "#16a34a");
    const cVx = t.resaltar === "adyacente" ? colorResaltado : (esOscuro ? "#f87171" : "#dc2626");
    const cAng = t.resaltar === "angulo" ? colorResaltado : (esOscuro ? "#c084fc" : "#7c3aed");

    const angVisual = tieneAnguloValido ? anguloNumero : 32;
    const rad = (angVisual * Math.PI) / 180;
    const enPrimerCuadrante = angVisual >= 0 && angVisual <= 90;

    const x0 = enPrimerCuadrante ? 130 : 250;
    const y0 = enPrimerCuadrante ? 235 : 155;
    const magVisual = enPrimerCuadrante ? 175 : 112;

    const cosVal = Math.abs(Math.cos(rad)) < 1e-6 ? 0 : Math.cos(rad);
    const sinVal = Math.abs(Math.sin(rad)) < 1e-6 ? 0 : Math.sin(rad);

    const vxLen = magVisual * cosVal;
    const vyLen = magVisual * sinVal;
    const x1 = x0 + vxLen;
    const y1 = y0 - vyLen;

    const arrowLen = 14;
    const arrowWidth = 6;
    const baseFlechaX = x1 - arrowLen * cosVal;
    const baseFlechaY = y1 + arrowLen * sinVal;
    const p1x = baseFlechaX - arrowWidth * sinVal;
    const p1y = baseFlechaY - arrowWidth * cosVal;
    const p2x = baseFlechaX + arrowWidth * sinVal;
    const p2y = baseFlechaY + arrowWidth * cosVal;

    const es90 = Math.abs(angVisual - 90) < 0.01;
    const es0 = Math.abs(angVisual) < 0.01 || Math.abs(angVisual - 360) < 0.01;
    const esVertical = Math.abs(vxLen) < 1;
    const esHorizontal = Math.abs(vyLen) < 1;

    // Arco o cuadro de ángulo
    let indicadorAnguloHtml = "";
    if (es90) {
      const sq = 18;
      indicadorAnguloHtml = `
        <polyline points="${x0 + sq},${y0} ${x0 + sq},${y0 - sq} ${x0},${y0 - sq}" fill="none" stroke="${cAng}" stroke-width="2.5" ${attrTrazo(animarGeometria, 250, 950)}/>
        <text x="${x0 + sq + 8}" y="${y0 - 8}" font-family="sans-serif" font-size="14" font-weight="bold" fill="${cAng}" ${attrTexto(animarGeometria, 1120)}>${anguloLimpio}</text>
      `;
    } else if (es0) {
      indicadorAnguloHtml = `
        <text x="${x0 + 38}" y="${y0 - 10}" font-family="sans-serif" font-size="14" font-weight="bold" fill="${cAng}" ${attrTexto(animarGeometria, 950)}>${anguloLimpio}</text>
      `;
    } else {
      const rArc = enPrimerCuadrante ? 42 : 30;
      const arcX = x0 + rArc * cosVal;
      const arcY = y0 - rArc * sinVal;
      const largeArc = angVisual > 180 ? 1 : 0;
      const angTextX = x0 + (rArc + 15) * Math.cos(rad / 2);
      const angTextY = y0 - (rArc + 15) * Math.sin(rad / 2) + 4;
      indicadorAnguloHtml = `
        <path d="M ${x0 + rArc} ${y0} A ${rArc} ${rArc} 0 ${largeArc} 0 ${arcX} ${arcY}" fill="none" stroke="${cAng}" stroke-width="3" ${attrTrazo(animarGeometria, 280, 960)}/>
        <text x="${angTextX}" y="${angTextY}" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="${cAng}" ${attrTexto(animarGeometria, 1140)}>${anguloLimpio}</text>
      `;
    }

    // Posiciones limpias para etiquetas sin colisiones
    const esEmpinado = angVisual > 58 && angVisual < 122;
    const magMidX = esEmpinado ? x0 - 14 : (x0 + x1) / 2 - sinVal * 14;
    const magMidY = esHorizontal ? y0 - 14 : (y0 + y1) / 2 - (esEmpinado ? 0 : cosVal * 14);
    const magAnchor = esEmpinado ? "end" : (vxLen < 0 ? "start" : (esHorizontal ? "middle" : "end"));

    const vxTextX = esVertical ? x0 + 12 : (x0 + x1) / 2;
    const vxTextY = vyLen < 0 ? y0 - 12 : y0 + 24;
    const vxAnchor = esVertical ? "start" : "middle";

    const vyTextX = vxLen < 0 ? x1 - 12 : x1 + 14;
    const vyTextY = esHorizontal ? y0 + 24 : (y0 + y1) / 2 + 5;
    const vyAnchor = vxLen < 0 ? "end" : "start";

    // Máscaras para animar el trazado de las líneas punteadas Vx y Vy sin deformar los guiones
    const masksHtml = animarGeometria
      ? `
      <mask id="mask-vx" maskUnits="userSpaceOnUse">
        <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="white" stroke-width="12" ${attrTrazo(true, 320, 620)}/>
      </mask>
      <mask id="mask-vy" maskUnits="userSpaceOnUse">
        <line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="white" stroke-width="12" ${attrTrazo(true, 320, 780)}/>
      </mask>`
      : "";

    svgHtml += `
      ${masksHtml}
      <!-- Ejes X y Y -->
      <line x1="55" y1="${y0}" x2="445" y2="${y0}" stroke="#94a3b8" stroke-width="2" ${attrTrazo(animarGeometria, 280, 0)}/>
      <polygon points="445,${y0} 435,${y0 - 5} 435,${y0 + 5}" fill="#94a3b8" ${attrTexto(animarGeometria, 240, 180)}/>
      <text x="450" y="${y0 + 4}" font-family="sans-serif" font-size="13" fill="#94a3b8" ${attrTexto(animarGeometria, 260, 200)}>X</text>

      <line x1="${x0}" y1="275" x2="${x0}" y2="30" stroke="#94a3b8" stroke-width="2" ${attrTrazo(animarGeometria, 280, 120)}/>
      <polygon points="${x0},30 ${x0 - 5},40 ${x0 + 5},40" fill="#94a3b8" ${attrTexto(animarGeometria, 360, 180)}/>
      <text x="${x0 - 5}" y="22" font-family="sans-serif" font-size="13" fill="#94a3b8" ${attrTexto(animarGeometria, 380, 200)}>Y</text>

      <!-- Componente Vx -->
      ${!esVertical ? `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="${cVx}" stroke-width="${t.resaltar === 'adyacente' ? 5 : 3}" stroke-dasharray="6,4" ${animarGeometria ? 'mask="url(#mask-vx)"' : ""}/>` : ""}
      <text x="${vxTextX}" y="${vxTextY}" text-anchor="${vxAnchor}" font-family="sans-serif" font-size="15" font-weight="bold" fill="${cVx}" ${attrTexto(animarEtiqAdy, cambioGeometria ? 860 : 0)}>${etiqAdy}</text>

      <!-- Componente Vy -->
      ${!esHorizontal ? `<line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${cVy}" stroke-width="${t.resaltar === 'opuesto' ? 5 : 3}" stroke-dasharray="6,4" ${animarGeometria ? 'mask="url(#mask-vy)"' : ""}/>` : ""}
      <text x="${vyTextX}" y="${vyTextY}" text-anchor="${vyAnchor}" font-family="sans-serif" font-size="15" font-weight="bold" fill="${cVy}" ${attrTexto(animarEtiqOpu, cambioGeometria ? 1020 : 0)}>${etiqOpu}</text>

      <!-- Vector principal -->
      <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${cMag}" stroke-width="4" stroke-linecap="round" ${attrTrazo(animarGeometria, 420, 340)}/>
      <polygon points="${x1},${y1} ${p1x},${p1y} ${p2x},${p2y}" fill="${cMag}" ${attrTexto(animarGeometria, 720, 180)}/>
      <text x="${magMidX}" y="${magMidY}" text-anchor="${magAnchor}" font-family="sans-serif" font-size="15" font-weight="bold" fill="${cMag}" ${attrTexto(animarEtiqHip, cambioGeometria ? 760 : 0)}>${etiqHip}</text>

      <!-- Indicador del ángulo -->
      ${indicadorAnguloHtml}
    `;
  } else {
    svgHtml += `<text x="250" y="150" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#94a3b8" ${attrTexto(animar, 80)}>Tablero listo para representar tu problema</text>`;
  }

  svgTablero.innerHTML = svgHtml;

  // Actualizar pasos algebraicos (animando únicamente los pasos recién agregados)
  const pasos = Array.isArray(t.pasos_escritos) ? t.pasos_escritos : [];
  listaPasos.innerHTML = "";
  if (pasos.length === 0) {
    cantidadPasosAnteriores = 0;
    listaPasos.innerHTML = `<li class="paso-vacio">Aquí aparecerán tus ecuaciones a medida que las resuelvas en el chat...</li>`;
  } else {
    const inicioAnimacion = animar && !forzarRedibujo ? cantidadPasosAnteriores : 0;
    pasos.forEach((paso, idx) => {
      const li = document.createElement("li");
      li.textContent = formatearPasoMatematico(paso);
      if (animar && idx >= inicioAnimacion) {
        li.classList.add("paso-animado");
        li.style.animationDelay = `${(idx - inicioAnimacion) * 180}ms`;
      }
      listaPasos.appendChild(li);
    });
    cantidadPasosAnteriores = pasos.length;
    renderizarMatematica(listaPasos);
  }
}

async function cargarEjercicio(indice, opciones = {}) {
  const { reiniciarLibre = false } = opciones;
  const indiceValido = EJERCICIOS[indice] ? indice : 0;
  const ej = EJERCICIOS[indiceValido];

  indiceEjercicioActual = indiceValido;
  if (selectorEjercicio) {
    selectorEjercicio.value = String(indiceValido);
  }
  sessionStorage.setItem("elprofe_ejercicio_actual", String(indiceValido));

  if (indiceValido === 3) {
    if (barraEjercicioLibre) barraEjercicioLibre.classList.remove("oculto");
    if (reiniciarLibre) {
      ej.enunciado = ENUNCIADO_LIBRE_DEFAULT;
      if (estudianteActual) {
        localStorage.removeItem(obtenerClaveEstadoEjercicio(3));
        localStorage.setItem(obtenerClaveResetLibre(), new Date().toISOString());
      }
    }
  } else if (barraEjercicioLibre) {
    barraEjercicioLibre.classList.add("oculto");
  }

  historial = [];
  historialChat.innerHTML = "";
  firmaTableroAnterior = null;
  cantidadPasosAnteriores = 0;
  limpiarCanvasUsuario();
  quitarFoto();
  detenerAudioTutor();
  if (grabandoVoz && reconocimiento) reconocimiento.stop();

  const estadoLocal = reiniciarLibre ? null : leerEstadoEjercicioLocal(indiceValido);
  const enunciadoMostrar = estadoLocal?.enunciado || ej.enunciado;
  if (indiceValido === 3) {
    ej.enunciado = enunciadoMostrar;
  }

  enunciadoEl.textContent = enunciadoMostrar;
  renderizarMatematica(enunciadoEl);
  dibujarTablero(estadoLocal?.tablero || ej.tableroInicial, { animar: true, forzarRedibujo: true });

  const avatarSaludo = agregarMensajeChat("tutor", ej.saludo);
  historial.push({ role: "model", text: ej.saludo });

  // Consultar si el estudiante ya tiene conversación guardada (excepto al reiniciar ejercicio libre)
  if (!reiniciarLibre && estudianteActual && estudianteActual.sesionId) {
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "cargar_historial",
          codigoEstudiante: estudianteActual.sesionId,
          tituloEjercicio: ej.titulo
        })
      });

      const data = await res.json();
      let mensajesFiltrados = Array.isArray(data.mensajes) ? data.mensajes : [];

      if (indiceValido === 3) {
        const fechaReset = localStorage.getItem(obtenerClaveResetLibre());
        if (fechaReset) {
          mensajesFiltrados = mensajesFiltrados.filter(
            (fila) => !fila.created_at || new Date(fila.created_at) >= new Date(fechaReset)
          );
        }
      }

      if (mensajesFiltrados.length > 0) {
        const aviso = document.createElement("div");
        aviso.className = "aviso-historial";
        aviso.textContent = `📌 Conversación anterior recuperada (${estudianteActual.grado} · ${estudianteActual.nombre})`;
        historialChat.appendChild(aviso);

        let ultimosPasos = [];
        mensajesFiltrados.forEach((fila) => {
          agregarMensajeChat("estudiante", fila.mensaje_estudiante);
          agregarMensajeChat("tutor", fila.respuesta_tutor);
          historial.push({ role: "user", text: fila.mensaje_estudiante });
          historial.push({ role: "model", text: fila.respuesta_tutor });

          if (Array.isArray(fila.pasos_validados) && fila.pasos_validados.length > 0) {
            ultimosPasos = fila.pasos_validados;
          }
        });

        if (ultimosPasos.length > 0 && tableroActual) {
          tableroActual.pasos_escritos = ultimosPasos;
          dibujarTablero(tableroActual, { animar: false });
        }
        return;
      }
    } catch (e) {
      console.error("No se pudo recuperar historial previo:", e);
    }
  }

  if (vozActiva) {
    hablarTexto(ej.saludo, false, avatarSaludo);
  }
}

if (btnReiniciarLibre) {
  btnReiniciarLibre.addEventListener("click", () => {
    cargarEjercicio(3, { reiniciarLibre: true });
    if (inputMensaje) inputMensaje.focus();
  });
}

// --- LÓGICA DEL LÁPIZ SOBRE EL TABLERO ---
function obtenerPosicion(e) {
  const rect = canvasDibujo.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * canvasDibujo.width,
    y: ((e.clientY - rect.top) / rect.height) * canvasDibujo.height
  };
}

canvasDibujo.addEventListener("pointerdown", (e) => {
  dibujando = true;
  const pos = obtenerPosicion(e);
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
});

canvasDibujo.addEventListener("pointermove", (e) => {
  if (!dibujando) return;
  const pos = obtenerPosicion(e);
  ctx.strokeStyle = colorLapiz;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
  hayTrazosUsuario = true;
  estadoDibujo.classList.remove("oculto");
});

window.addEventListener("pointerup", () => {
  dibujando = false;
});

function limpiarCanvasUsuario() {
  ctx.clearRect(0, 0, canvasDibujo.width, canvasDibujo.height);
  hayTrazosUsuario = false;
  estadoDibujo.classList.add("oculto");
}

document.getElementById("btn-limpiar-dibujo").addEventListener("click", limpiarCanvasUsuario);

document.querySelectorAll(".btn-color").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".btn-color").forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    colorLapiz = btn.dataset.color;
  });
});

// Fusionar el tablero SVG del profesor con el dibujo a mano del estudiante
function exportarTableroCombinado() {
  return new Promise((resolve) => {
    const esOscuro = document.body.classList.contains("tema-oscuro");
    const svgClon = svgTablero.cloneNode(true);
    svgClon.querySelectorAll(".trazo-mano").forEach((el) => {
      el.classList.remove("trazo-mano");
      el.removeAttribute("stroke-dasharray");
      el.removeAttribute("stroke-dashoffset");
    });
    svgClon.querySelectorAll(".texto-mano").forEach((el) => {
      el.classList.remove("texto-mano");
      el.style.opacity = "1";
    });

    const svgString = new XMLSerializer().serializeToString(svgClon);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      const combinado = document.createElement("canvas");
      combinado.width = 500;
      combinado.height = 300;
      const cCtx = combinado.getContext("2d");
      cCtx.fillStyle = esOscuro ? "#0f172a" : "#ffffff";
      cCtx.fillRect(0, 0, 500, 300);
      cCtx.drawImage(img, 0, 0);
      cCtx.drawImage(canvasDibujo, 0, 0);
      URL.revokeObjectURL(url);
      resolve(combinado.toDataURL("image/jpeg", 0.8));
    };
    img.src = url;
  });
}

// --- LÓGICA DE CÁMARA / FOTO DEL CUADERNO ---
btnFoto.addEventListener("click", () => inputFoto.click());

inputFoto.addEventListener("change", (e) => {
  const archivo = e.target.files[0];
  if (!archivo) return;

  const lector = new FileReader();
  lector.onload = (evento) => {
    const img = new Image();
    img.onload = () => {
      const maxAncho = 768;
      const escala = img.width > maxAncho ? maxAncho / img.width : 1;
      const canvasTemp = document.createElement("canvas");
      canvasTemp.width = img.width * escala;
      canvasTemp.height = img.height * escala;
      canvasTemp.getContext("2d").drawImage(img, 0, 0, canvasTemp.width, canvasTemp.height);

      fotoCuadernoBase64 = canvasTemp.toDataURL("image/jpeg", 0.65);
      imgPreview.src = fotoCuadernoBase64;
      previewAdjunto.classList.remove("oculto");
    };
    img.src = evento.target.result;
  };
  lector.readAsDataURL(archivo);
});

function quitarFoto() {
  fotoCuadernoBase64 = null;
  inputFoto.value = "";
  previewAdjunto.classList.add("oculto");
}

btnQuitarFoto.addEventListener("click", quitarFoto);

// --- ENVÍO AL BACKEND ---
async function enviarMensaje() {
  if (btnEnviar.disabled) return;
  if (!estudianteActual) {
    pantallaLogin.classList.remove("oculto");
    return;
  }

  const textoUsuario = inputMensaje.value.trim();
  if (!textoUsuario && !fotoCuadernoBase64 && !hayTrazosUsuario) return;

  detenerAudioTutor();
  if (grabandoVoz && reconocimiento) reconocimiento.stop();

  let imagenAEnviar = null;
  let tipoImagen = null;

  if (fotoCuadernoBase64) {
    imagenAEnviar = fotoCuadernoBase64;
    tipoImagen = "foto_cuaderno";
  } else if (hayTrazosUsuario) {
    imagenAEnviar = await exportarTableroCombinado();
    tipoImagen = "dibujo_tablero";
  }

  const textoMostrado = textoUsuario || (tipoImagen === "foto_cuaderno" ? "📷 [Foto de mi cuaderno]" : "✏️ [Dibujo en el tablero]");
  agregarMensajeChat("estudiante", textoMostrado, imagenAEnviar);

  const indiceActual = indiceEjercicioActual;
  const ejActual = EJERCICIOS[indiceActual];
  if (indiceActual === 3 && ejActual.enunciado === ENUNCIADO_LIBRE_DEFAULT && textoUsuario) {
    ejActual.enunciado = textoUsuario;
    enunciadoEl.textContent = textoUsuario;
    renderizarMatematica(enunciadoEl);
  }

  inputMensaje.value = "";
  btnEnviar.disabled = true;
  btnEnviar.textContent = "Pensando...";

  try {
    const respuesta = await fetch("/api/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        codigoEstudiante: estudianteActual.sesionId,
        tituloEjercicio: ejActual.titulo,
        enunciado: ejActual.enunciado,
        tableroActual: tableroActual,
        historial: historial.slice(-6),
        mensaje: textoUsuario,
        imagenBase64: imagenAEnviar,
        tipoImagen: tipoImagen
      })
    });

    const textoCrudo = await respuesta.text();
    const data = JSON.parse(textoCrudo);

    if (!respuesta.ok || !data.respuesta) {
      throw new Error(data.error || `Error ${respuesta.status}`);
    }

    const tutor = data.respuesta;

    // Si estamos en Ejercicio libre, sincronizar el enunciado detectado (ej. desde foto o nuevo problema)
    if (indiceActual === 3 && tutor.enunciado_detectado && tutor.enunciado_detectado.trim()) {
      const nuevoDetectado = limpiarLatexCorrupto(tutor.enunciado_detectado.trim());
      const anteriorEraProblemaReal =
        ejActual.enunciado &&
        ejActual.enunciado !== ENUNCIADO_LIBRE_DEFAULT &&
        ejActual.enunciado !== "Ejercicio libre (imagen del cuaderno)";

      // Si el estudiante planteó un problema nuevo sin usar "Nuevo ejercicio libre", limpiar contexto previo
      if (anteriorEraProblemaReal && nuevoDetectado.toLowerCase() !== ejActual.enunciado.toLowerCase()) {
        historial = [{ role: "model", text: ejActual.saludo }];
        cantidadPasosAnteriores = 0;
        firmaTableroAnterior = null;
      }

      ejActual.enunciado = nuevoDetectado;
      enunciadoEl.textContent = nuevoDetectado;
      renderizarMatematica(enunciadoEl);
    }

    dibujarTablero(tutor.tablero, { animar: true });
    guardarEstadoEjercicioLocal(indiceActual, ejActual.enunciado, tableroActual);

    const avatarRespuesta = agregarMensajeChat("tutor", tutor.mensaje_chat);
    if (vozActiva) {
      hablarTexto(tutor.mensaje_chat, false, avatarRespuesta);
    }

    historial.push({ role: "user", text: textoMostrado });
    historial.push({ role: "model", text: tutor.mensaje_chat });

    limpiarCanvasUsuario();
    quitarFoto();
  } catch (err) {
    const avatarError = agregarMensajeChat("tutor", `⚠️ No se pudo conectar (${err.message}). Intenta enviar de nuevo.`);
    if (vozActiva) {
      iniciarAnimacionHabla(avatarError, 1800);
    }
    console.error(err);
  } finally {
    btnEnviar.disabled = false;
    btnEnviar.textContent = "Enviar";
  }
}

btnEnviar.addEventListener("click", enviarMensaje);
inputMensaje.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    enviarMensaje();
  }
});

selectorEjercicio.addEventListener("change", (e) => {
  const nuevoIndice = Number(e.target.value);
  if (Number.isNaN(nuevoIndice) || !EJERCICIOS[nuevoIndice]) return;

  if (historial.length > 1 && nuevoIndice !== indiceEjercicioActual) {
    const confirmar = confirm("¿Quieres cambiar de ejercicio? Se abrirá el nuevo problema en el tablero.");
    if (!confirmar) {
      selectorEjercicio.value = String(indiceEjercicioActual);
      return;
    }
  }
  cargarEjercicio(nuevoIndice);
});

window.addEventListener("DOMContentLoaded", () => {
  const guardado = sessionStorage.getItem("elprofe_estudiante");
  if (guardado) {
    try {
      const datos = JSON.parse(guardado);
      if (datos.grado && datos.nombre) {
        activarSesionEstudiante(datos.grado, datos.nombre);
        const indiceGuardado = Number(sessionStorage.getItem("elprofe_ejercicio_actual")) || 0;
        cargarEjercicio(indiceGuardado);
        return;
      }
    } catch (e) {}
  }
  pantallaLogin.classList.remove("oculto");
});
// FIN_APP_EL_PROFE
