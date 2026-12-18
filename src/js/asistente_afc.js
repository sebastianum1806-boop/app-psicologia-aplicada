const CLAVE_STORAGE_CONFIG = "psico_app_byok_config_v1";

const DEFAULTS_PROVEEDOR = {
    gemini: {
        modelo: "gemini-2.5-flash",
        endpoint: "https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent",
        ayuda: "Usa tu clave de Google AI Studio. Se envia en la cabecera x-goog-api-key sin guardarse en el repositorio."
    },
    openai_compatible: {
        modelo: "gpt-4o-mini",
        endpoint: "https://api.openai.com/v1/chat/completions",
        ayuda: "Compatible con OpenAI, OpenRouter, Groq o servidores locales (p. ej. Ollama en http://localhost:11434/v1/chat/completions)."
    }
};

const ANT_TIPOS_VALIDOS = [
    "Estímulo discriminativo (Ed)",
    "Estímulo delta (EΔ)",
    "Contexto antecedente inmediato"
];

const estadoAsistente = {
    borradoresDetectados: [],
    indiceBorradorActivo: 0,
    ultimoAnalisis: null
};

function leerConfigByok() {
    const crudo =
        sessionStorage.getItem(CLAVE_STORAGE_CONFIG) ||
        localStorage.getItem(CLAVE_STORAGE_CONFIG);
    if (!crudo) {
        return {
            proveedor: "gemini",
            modelo: DEFAULTS_PROVEEDOR.gemini.modelo,
            endpoint: DEFAULTS_PROVEEDOR.gemini.endpoint,
            apiKey: "",
            recordarLocal: false
        };
    }
    try {
        return JSON.parse(crudo);
    } catch {
        return {
            proveedor: "gemini",
            modelo: DEFAULTS_PROVEEDOR.gemini.modelo,
            endpoint: DEFAULTS_PROVEEDOR.gemini.endpoint,
            apiKey: "",
            recordarLocal: false
        };
    }
}

function guardarConfigByok(config) {
    const serializado = JSON.stringify(config);
    sessionStorage.setItem(CLAVE_STORAGE_CONFIG, serializado);
    if (config.recordarLocal) {
        localStorage.setItem(CLAVE_STORAGE_CONFIG, serializado);
    } else {
        localStorage.removeItem(CLAVE_STORAGE_CONFIG);
    }
}

function borrarConfigByok() {
    sessionStorage.removeItem(CLAVE_STORAGE_CONFIG);
    localStorage.removeItem(CLAVE_STORAGE_CONFIG);
}

function detectarPosiblesDatosSensibles(texto) {
    const alertas = [];
    if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(texto)) {
        alertas.push("Se detecto un posible correo electronico.");
    }
    if (/\b\d{8,12}\b/.test(texto) || /(\+?\d{1,3}[\s-]?)?\b9\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/.test(texto)) {
        alertas.push("Se detecto una secuencia numerica compatible con DNI o numero telefonico.");
    }
    if (/\b(dni|direccion|domicilio|calle|av\.|avenida|jr\.|jiron|telefono|celular)\b/i.test(texto)) {
        alertas.push("El relato menciona terminos de identificacion o ubicacion (DNI, direccion o telefono).");
    }
    return alertas;
}

function construirPromptSistema(modo, taxonomia) {
    const clavesOmEfecto = Object.keys(taxonomia.tipos_om_efecto || {});
    const clavesOmOrigen = Object.keys(taxonomia.tipos_om_origen || {});
    const clavesElicTipo = Object.keys(taxonomia.tipos_elicitador_clasico || {});
    const clavesElicRel = Object.keys(taxonomia.relaciones_elicitador || {});
    const clavesElicVal = Object.keys(taxonomia.valencias_elicitador || {});
    const clavesProcesos = Object.keys(taxonomia.procesos_consecuencia || {});
    const clavesFunciones = (taxonomia.funciones_conducta || []).map((f) => f.id);

    const esquemaEslabon =
        modo === "aba_cuatro_terminos"
            ? `{
      "modo": "aba_cuatro_terminos",
      "om_efecto": "una de: ${clavesOmEfecto.join(" | ")}",
      "om_origen": "una de: ${clavesOmOrigen.join(" | ")}",
      "om_desc": "texto o cadena vacia si no consta",
      "ant_tipo": "una de: ${ANT_TIPOS_VALIDOS.join(" | ")}",
      "ant_desc": "descripcion observable del antecedente evocador o cadena vacia",
      "conducta": "topografia observable y medible (sin etiquetas diagnosticas ni juicios)",
      "parametros": "frecuencia, duracion, latencia o intensidad SOLO si aparecen en el relato; si no, cadena vacia",
      "consecuencia": "cambio ambiental inmediato posterior a la conducta o cadena vacia",
      "proceso": "una de: ${clavesProcesos.join(" | ")}",
      "funciones": ["una o mas claves validas de funciones_conducta"]
    }`
            : `{
      "modo": "clinico_integrado",
      "disp_organismo": "variables disposicionales del organismo presentes en el relato o cadena vacia",
      "disp_entorno": "variables disposicionales del entorno presentes en el relato o cadena vacia",
      "om_efecto": "una de: ${clavesOmEfecto.join(" | ")}",
      "om_origen": "una de: ${clavesOmOrigen.join(" | ")}",
      "elicitadores": [
        {
          "relacion": "una de: ${clavesElicRel.join(" | ")} (el primero siempre inicial)",
          "tipo": "una de: ${clavesElicTipo.join(" | ")}",
          "valencia": "una de: ${clavesElicVal.join(" | ")}",
          "estimulo": "EI o EC externo, interoceptivo o evento privado/recuerdo con funcion elicitadora",
          "respuesta": "RI o RC fisiologica, emocional o cognitiva elicitada"
        }
      ],
      "puente_ed": "como la RC o el contexto actua como antecedente evocador (Ed/Edelta u OM) para la operante, o cadena vacia",
      "conducta": "conducta operante manifiesta o encubierta o cadena vacia",
      "consecuencia": "consecuencia inmediata a corto plazo o cadena vacia",
      "proceso": "una de: ${clavesProcesos.join(" | ")}",
      "cons_largo": "coste clinico o consecuencia a mediano/largo plazo SOLO si consta; si no, cadena vacia",
      "funciones": ["una o mas claves validas de funciones_conducta"]
    }`;

    return [
        "Eres un analizador tecnico especializado exclusivamente en Analisis Funcional de la Conducta (AFC).",
        "Tu unica funcion es transformar un relato clinico desidentificado en un borrador JSON estructurado para revision de un psicologo.",
        "No converses, no des consejos terapeuticos, no emitas diagnosticos y responde UNICAMENTE con JSON valido.",
        "",
        "REGLAS TEORICAS Y ANTI-INVENCION (ESTRICTAS):",
        "1. NO INVENTES INFORMACION: Si un dato (OM, parametro, consecuencia a largo plazo, antecedente) no aparece explicitamente o con respaldo directo en el relato, deja el texto en \"\" y usa \"no_identificada\", \"no_aplica\" o \"en_exploracion\".",
        "2. RIGOR TERMINOLOGICO (ELICITAR VS EVOCAR): En condicionamiento clasico, los EI y EC ELICITAN respuestas (RI/RC) mediante funcion elicitadora. En condicionamiento operante, las Operaciones de Establecimiento (OE) y los Estimulos Discriminativos (Ed) EVOCAN conductas operantes. Nunca confundas ambos terminos en tus redacciones.",
        "3. DIFERENCIA ESCAPE VS EVITACION: Marca ESCAPE solo si la conducta interrumpe/reduce un evento aversivo YA presente. Marca EVITACION solo si previene o pospone un aversivo que AUN no ha ocurrido. Si el relato es ambiguo sobre el momento temporal, usa \"en_exploracion\" y agrega una pregunta en \"preguntas_indagacion\".",
        "4. MULTIFUNCIONALIDAD: Una misma conducta puede tener mas de una funcion simultanea si la evidencia del relato lo respalda.",
        "5. MULTIPLES ELICITADORES Y ENCADENAMIENTO RESPONDIENTE (Froxan): En modo clinico_integrado, si un EC1 elicita un recuerdo/pensamiento (RC1) y ese recuerdo actua como nuevo EC2 que elicita una RC2 emocional/fisiologica, registra ambos pasos en \"elicitadores\" usando \"encadenado_desde_rc\" en el segundo paso. Si varios EC actuan juntos (sumacion o ambivalencia), usa \"paralelo_simultaneo\".",
        "6. CADENAS MULTIPLES: Si el relato describe claramente dos o mas secuencias operantes consecutivas, devuelvelas ordenadas dentro del arreglo \"eslabones\".",
        "7. CLAVES VALIDAS DE funciones_conducta: " + clavesFunciones.join(", "),
        "",
        "ESTRUCTURA JSON OBLIGATORIA:",
        `{
  "nota_metodologica": "Recordatorio breve de que se trata de hipotesis descriptiva preliminar basada en relato indirecto.",
  "eslabones": [
    ${esquemaEslabon}
  ],
  "datos_faltantes": ["Lista concreta de elementos no presentes en el relato que se dejaron vacios sin inventar"],
  "preguntas_indagacion": ["Preguntas clinicas especificas para aclarar OM, escape vs evitacion, parametros o encadenamientos"]
}`
    ].join("\n");
}

function extraerJsonLimpio(textoCrudo) {
    if (typeof textoCrudo !== "string" || !textoCrudo.trim()) {
        throw new Error("La API devolvio una respuesta vacia.");
    }
    let limpio = textoCrudo.trim();
    limpio = limpio.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

    const inicio = limpio.indexOf("{");
    const fin = limpio.lastIndexOf("}");
    if (inicio === -1 || fin === -1 || fin <= inicio) {
        throw new Error("No se encontro un objeto JSON valido en la respuesta.");
    }
    return JSON.parse(limpio.slice(inicio, fin + 1));
}

function validarClave(valor, diccionario, respaldo) {
    return diccionario && Object.prototype.hasOwnProperty.call(diccionario, valor)
        ? valor
        : respaldo;
}

function sanitizarRespuestaAnalisis(jsonCrudo, modoSolicitado, taxonomia) {
    const funcionesValidas = new Set((taxonomia.funciones_conducta || []).map((f) => f.id));
    const listaCruda = Array.isArray(jsonCrudo.eslabones)
        ? jsonCrudo.eslabones
        : jsonCrudo.eslabon
        ? [jsonCrudo.eslabon]
        : [];

    if (listaCruda.length === 0) {
        throw new Error("El JSON recibido no contiene ningun eslabon en el arreglo 'eslabones'.");
    }

    const eslabonesLimpios = listaCruda.map((raw) => {
        const modo =
            raw.modo === "clinico_integrado" || raw.modo === "aba_cuatro_terminos"
                ? raw.modo
                : modoSolicitado;

        const funcionesFiltradas = Array.isArray(raw.funciones)
            ? [...new Set(raw.funciones.filter((id) => funcionesValidas.has(id)))]
            : [];

        if (funcionesFiltradas.length === 0) {
            funcionesFiltradas.push("en_exploracion");
        }

        const omEfecto = validarClave(raw.om_efecto, taxonomia.tipos_om_efecto, "no_identificada");
        const omOrigen = validarClave(raw.om_origen, taxonomia.tipos_om_origen, "no_aplica");
        const proceso = validarClave(raw.proceso, taxonomia.procesos_consecuencia, "en_exploracion");

        if (modo === "aba_cuatro_terminos") {
            const antTipo = ANT_TIPOS_VALIDOS.includes(raw.ant_tipo)
                ? raw.ant_tipo
                : ANT_TIPOS_VALIDOS[0];

            return {
                modo: "aba_cuatro_terminos",
                omEfecto,
                omOrigen,
                omDesc: String(raw.om_desc || "").trim(),
                antTipo,
                antDesc: String(raw.ant_desc || "").trim(),
                conducta: String(raw.conducta || "").trim(),
                parametros: String(raw.parametros || "").trim(),
                consecuencia: String(raw.consecuencia || "").trim(),
                proceso,
                funciones: funcionesFiltradas
            };
        }

        const listaClasicaCruda = Array.isArray(raw.elicitadores)
            ? raw.elicitadores
            : Array.isArray(raw.evocadores)
            ? raw.evocadores
            : [];

        const elicitadores = listaClasicaCruda
            .filter((el) => el && (String(el.estimulo || "").trim() || String(el.respuesta || "").trim()))
            .map((el, idx) => ({
                relacion:
                    idx === 0
                        ? "inicial"
                        : validarClave(el.relacion, taxonomia.relaciones_elicitador, "paralelo_simultaneo"),
                tipo: validarClave(el.tipo, taxonomia.tipos_elicitador_clasico, "ec_primero"),
                valencia: validarClave(el.valencia, taxonomia.valencias_elicitador, "aversiva"),
                estimulo: String(el.estimulo || "").trim(),
                respuesta: String(el.respuesta || "").trim()
            }));

        if (elicitadores.length > 0 && !funcionesFiltradas.includes("funcion_elicitadora_clasica")) {
            funcionesFiltradas.push("funcion_elicitadora_clasica");
        }

        return {
            modo: "clinico_integrado",
            dispOrganismo: String(raw.disp_organismo || "").trim(),
            dispEntorno: String(raw.disp_entorno || "").trim(),
            omEfecto,
            omOrigen,
            elicitadores,
            puenteEd: String(raw.puente_ed || "").trim(),
            conducta: String(raw.conducta || "").trim(),
            consecuencia: String(raw.consecuencia || "").trim(),
            proceso,
            consLargo: String(raw.cons_largo || "").trim(),
            funciones: funcionesFiltradas
        };
    });

    return {
        notaMetodologica:
            String(jsonCrudo.nota_metodologica || "").trim() ||
            "Hipotesis descriptiva preliminar basada en relato indirecto; requiere contraste observacional y juicio clinico.",
        eslabones: eslabonesLimpios,
        datosFaltantes: Array.isArray(jsonCrudo.datos_faltantes)
            ? jsonCrudo.datos_faltantes.map((x) => String(x).trim()).filter(Boolean)
            : [],
        preguntasIndagacion: Array.isArray(jsonCrudo.preguntas_indagacion)
            ? jsonCrudo.preguntas_indagacion.map((x) => String(x).trim()).filter(Boolean)
            : []
    };
}

async function consultarApiByok({ proveedor, modelo, endpoint, apiKey, promptSistema, relato }) {
    const promptUsuario = `Analiza el siguiente relato clinico desidentificado siguiendo estrictamente las reglas anti-invencion y la distincion entre elicitar (clasico) y evocar (operante):\n\n"""\n${relato}\n"""`;

    if (proveedor === "gemini") {
        if (!apiKey) {
            throw new Error("Debes ingresar tu clave de API de Google Gemini en la configuracion BYOK.");
        }
        const urlFinal = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`;
        const resp = await fetch(urlFinal, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey
            },
            body: JSON.stringify({
                system_instruction: { parts: [{ text: promptSistema }] },
                contents: [{ role: "user", parts: [{ text: promptUsuario }] }],
                generationConfig: {
                    temperature: 0.1,
                    responseMimeType: "application/json"
                }
            })
        });

        const cuerpo = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            const detalle = cuerpo?.error?.message || `HTTP ${resp.status}`;
            throw new Error(`Error de Gemini API: ${detalle}`);
        }
        const texto = cuerpo?.candidates?.[0]?.content?.parts?.[0]?.text;
        return extraerJsonLimpio(texto);
    }

    const urlFinal = endpoint.trim();
    if (!urlFinal) {
        throw new Error("Debes indicar la URL del endpoint compatible con OpenAI.");
    }
    const headers = { "Content-Type": "application/json" };
    if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
    }

    const resp = await fetch(urlFinal, {
        method: "POST",
        headers,
        body: JSON.stringify({
            model: modelo,
            temperature: 0.1,
            response_format: { type: "json_object" },
            messages: [
                { role: "system", content: promptSistema },
                { role: "user", content: promptUsuario }
            ]
        })
    });

    const cuerpo = await resp.json().catch(() => ({}));
    if (!resp.ok) {
        const detalle = cuerpo?.error?.message || `HTTP ${resp.status}`;
        throw new Error(`Error del endpoint API: ${detalle}`);
    }
    const texto = cuerpo?.choices?.[0]?.message?.content;
    return extraerJsonLimpio(texto);
}

function renderizarPanelIndagacion(analisis, aplicarBorrador) {
    const panel = document.getElementById("resultado-asistente-ia");
    if (!panel) return;
    panel.classList.remove("oculto");
    panel.textContent = "";

    const nota = document.createElement("div");
    nota.className = "alerta alerta-etica";
    nota.textContent = `Borrador cargado para revision humana: ${analisis.notaMetodologica}`;
    panel.appendChild(nota);

    if (analisis.eslabones.length > 1) {
        const selector = document.createElement("div");
        selector.className = "selector-borradores";

        const label = document.createElement("strong");
        label.textContent = `Se detectaron ${analisis.eslabones.length} eslabones consecutivos en el relato (revisa y guarda uno por uno):`;
        selector.appendChild(label);

        const filaBtns = document.createElement("div");
        filaBtns.className = "tabs-cadenas";
        filaBtns.style.margin = "8px 0 0 0";

        analisis.eslabones.forEach((esl, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `tab-cadena ${idx === estadoAsistente.indiceBorradorActivo ? "activa" : ""}`;
            btn.textContent = `Cargar borrador ${idx + 1} en formulario`;
            btn.addEventListener("click", () => {
                estadoAsistente.indiceBorradorActivo = idx;
                aplicarBorrador(esl);
                renderizarPanelIndagacion(analisis, aplicarBorrador);
            });
            filaBtns.appendChild(btn);
        });

        selector.appendChild(filaBtns);
        panel.appendChild(selector);
    }

    const grid = document.createElement("div");
    grid.className = "grid-form";
    grid.style.marginTop = "12px";

    const cajaFaltantes = document.createElement("div");
    cajaFaltantes.className = "panel-indagacion";
    const hFalt = document.createElement("h4");
    hFalt.textContent = "Vacios detectados (no inventados)";
    cajaFaltantes.appendChild(hFalt);

    if (analisis.datosFaltantes.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent = "No se reportaron vacios criticos; verifica igualmente cada campo contra tu observacion directa.";
        cajaFaltantes.appendChild(p);
    } else {
        const ul = document.createElement("ul");
        analisis.datosFaltantes.forEach((item) => {
            const li = document.createElement("li");
            li.textContent = item;
            ul.appendChild(li);
        });
        cajaFaltantes.appendChild(ul);
    }

    const cajaPreguntas = document.createElement("div");
    cajaPreguntas.className = "panel-indagacion panel-indagacion-preguntas";
    const hPreg = document.createElement("h4");
    hPreg.textContent = "Preguntas sugeridas de indagacion clinica";
    cajaPreguntas.appendChild(hPreg);

    if (analisis.preguntasIndagacion.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent = "Sin preguntas adicionales sugeridas.";
        cajaPreguntas.appendChild(p);
    } else {
        const ul = document.createElement("ul");
        analisis.preguntasIndagacion.forEach((item) => {
            const li = document.createElement("li");
            li.textContent = item;
            ul.appendChild(li);
        });
        cajaPreguntas.appendChild(ul);
    }

    grid.append(cajaFaltantes, cajaPreguntas);
    panel.appendChild(grid);
}

export function inicializarAsistenteAfc({ obtenerTaxonomia, obtenerModoActivo, aplicarBorrador }) {
    const selProveedor = document.getElementById("byok-proveedor");
    const inputModelo = document.getElementById("byok-modelo");
    const inputEndpoint = document.getElementById("byok-endpoint");
    const grupoEndpoint = document.getElementById("byok-grupo-endpoint");
    const inputKey = document.getElementById("byok-apikey");
    const checkRecordar = document.getElementById("byok-recordar");
    const textoAyuda = document.getElementById("byok-ayuda-proveedor");
    const estadoKey = document.getElementById("byok-estado-clave");

    const selModoIa = document.getElementById("ia-modo-afc");
    const textareaRelato = document.getElementById("ia-relato-conducta");
    const checkDesidentificado = document.getElementById("ia-confirmar-desidentificado");
    const alertaPii = document.getElementById("ia-alerta-pii");
    const alertaEstado = document.getElementById("ia-estado-analisis");
    const btnAnalizar = document.getElementById("btn-analizar-relato-ia");

    if (!selProveedor || !btnAnalizar) return;

    function actualizarUiProveedor(proveedor, restaurarDefaults = false) {
        const def = DEFAULTS_PROVEEDOR[proveedor] || DEFAULTS_PROVEEDOR.gemini;
        if (textoAyuda) textoAyuda.textContent = def.ayuda;
        if (grupoEndpoint) {
            grupoEndpoint.classList.toggle("oculto", proveedor === "gemini");
        }
        if (restaurarDefaults) {
            inputModelo.value = def.modelo;
            inputEndpoint.value = def.endpoint;
        }
    }

    function refrescarEstadoClave(config) {
        if (!estadoKey) return;
        if (config.apiKey) {
            estadoKey.className = "badge badge-activo";
            estadoKey.textContent = config.recordarLocal
                ? "Clave guardada en este navegador"
                : "Clave activa solo en esta sesion";
        } else {
            estadoKey.className = "badge badge-pendiente";
            estadoKey.textContent = "Sin clave API configurada";
        }
    }

    const configInicial = leerConfigByok();
    selProveedor.value = configInicial.proveedor || "gemini";
    inputModelo.value = configInicial.modelo || DEFAULTS_PROVEEDOR.gemini.modelo;
    inputEndpoint.value = configInicial.endpoint || DEFAULTS_PROVEEDOR.openai_compatible.endpoint;
    inputKey.value = configInicial.apiKey || "";
    checkRecordar.checked = Boolean(configInicial.recordarLocal);
    actualizarUiProveedor(selProveedor.value, false);
    refrescarEstadoClave(configInicial);

    selProveedor.addEventListener("change", () => {
        actualizarUiProveedor(selProveedor.value, true);
    });

    document.getElementById("btn-guardar-byok")?.addEventListener("click", () => {
        const nuevaConfig = {
            proveedor: selProveedor.value,
            modelo: inputModelo.value.trim() || DEFAULTS_PROVEEDOR[selProveedor.value].modelo,
            endpoint: inputEndpoint.value.trim(),
            apiKey: inputKey.value.trim(),
            recordarLocal: checkRecordar.checked
        };
        guardarConfigByok(nuevaConfig);
        refrescarEstadoClave(nuevaConfig);
        alertaEstado.className = "alerta alerta-exito";
        alertaEstado.textContent = nuevaConfig.recordarLocal
            ? "Configuracion BYOK guardada en este navegador (nunca se sube a GitHub)."
            : "Configuracion BYOK guardada solo para esta sesion (se borrara al cerrar la pestana).";
    });

    document.getElementById("btn-borrar-byok")?.addEventListener("click", () => {
        borrarConfigByok();
        inputKey.value = "";
        checkRecordar.checked = false;
        refrescarEstadoClave({ apiKey: "", recordarLocal: false });
        alertaEstado.className = "alerta alerta-etica";
        alertaEstado.textContent = "Clave API eliminada del navegador.";
    });

    textareaRelato?.addEventListener("input", () => {
        const hallazgos = detectarPosiblesDatosSensibles(textareaRelato.value);
        if (hallazgos.length > 0) {
            alertaPii.className = "alerta alerta-error";
            alertaPii.textContent = `Advertencia de privacidad: ${hallazgos.join(" ")} Reemplaza cualquier dato identificable por un pseudonimo antes de analizar.`;
        } else {
            alertaPii.className = "oculto";
            alertaPii.textContent = "";
        }
    });

    function procesarYAplicarJson(jsonCrudo, modoUsado) {
        const taxonomia = obtenerTaxonomia();
        const analisis = sanitizarRespuestaAnalisis(jsonCrudo, modoUsado, taxonomia);
        estadoAsistente.ultimoAnalisis = analisis;
        estadoAsistente.borradoresDetectados = analisis.eslabones;
        estadoAsistente.indiceBorradorActivo = 0;

        aplicarBorrador(analisis.eslabones[0]);
        renderizarPanelIndagacion(analisis, aplicarBorrador);
    }

    btnAnalizar.addEventListener("click", async () => {
        const taxonomia = obtenerTaxonomia();
        if (!taxonomia) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "La taxonomia AFC aun no termino de cargar.";
            return;
        }

        const relato = textareaRelato.value.trim();
        if (relato.length < 25) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "Describe la situacion con mayor detalle (al menos una oracion completa con contexto, conducta y efecto observado).";
            return;
        }

        if (!checkDesidentificado.checked) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "Debes confirmar que el relato esta completamente desidentificado antes de enviarlo a una API externa.";
            return;
        }

        const modoElegido =
            selModoIa.value === "sincronizar" ? obtenerModoActivo() : selModoIa.value;

        const configActual = {
            proveedor: selProveedor.value,
            modelo: inputModelo.value.trim() || DEFAULTS_PROVEEDOR[selProveedor.value].modelo,
            endpoint: inputEndpoint.value.trim(),
            apiKey: inputKey.value.trim(),
            recordarLocal: checkRecordar.checked
        };
        guardarConfigByok(configActual);
        refrescarEstadoClave(configActual);

        btnAnalizar.disabled = true;
        btnAnalizar.textContent = "Analizando relato...";
        alertaEstado.className = "alerta alerta-etica";
        alertaEstado.textContent = "Consultando modelo via BYOK bajo reglas anti-invencion...";

        try {
            const promptSistema = construirPromptSistema(modoElegido, taxonomia);
            const jsonCrudo = await consultarApiByok({
                ...configActual,
                promptSistema,
                relato
            });
            procesarYAplicarJson(jsonCrudo, modoElegido);
            alertaEstado.className = "alerta alerta-exito";
            alertaEstado.textContent =
                "Borrador generado y cargado en el formulario inferior (campos resaltados en ambar). Revisalo antes de guardar el eslabon.";
        } catch (error) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent =
                `${error.message} Si tu navegador bloquea CORS con un proveedor especifico, puedes usar el Puente JSON manual justo abajo.`;
            console.error(error);
        } finally {
            btnAnalizar.disabled = false;
            btnAnalizar.textContent = "Analizar relato y rellenar borrador (BYOK)";
        }
    });

    document.getElementById("btn-copiar-prompt-manual")?.addEventListener("click", async () => {
        const taxonomia = obtenerTaxonomia();
        const relato = textareaRelato.value.trim();
        if (!taxonomia || !relato) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "Escribe primero el relato desidentificado para generar el prompt.";
            return;
        }
        const modoElegido =
            selModoIa.value === "sincronizar" ? obtenerModoActivo() : selModoIa.value;
        const promptCompleto =
            `${construirPromptSistema(modoElegido, taxonomia)}\n\nRELATO DESIDENTIFICADO:\n"""\n${relato}\n"""`;

        try {
            await navigator.clipboard.writeText(promptCompleto);
            alertaEstado.className = "alerta alerta-exito";
            alertaEstado.textContent = "Prompt tecnico copiado al portapapeles. Pega la respuesta JSON en la caja manual.";
        } catch {
            alertaEstado.className = "alerta alerta-etica";
            alertaEstado.textContent = "No se pudo acceder al portapapeles automaticamente; verifica permisos del navegador.";
        }
    });

    document.getElementById("btn-aplicar-json-manual")?.addEventListener("click", () => {
        const cajaManual = document.getElementById("ia-json-manual");
        if (!cajaManual?.value.trim()) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "Pega primero el bloque JSON antes de aplicarlo.";
            return;
        }
        const modoElegido =
            selModoIa.value === "sincronizar" ? obtenerModoActivo() : selModoIa.value;
        try {
            const jsonCrudo = extraerJsonLimpio(cajaManual.value);
            procesarYAplicarJson(jsonCrudo, modoElegido);
            alertaEstado.className = "alerta alerta-exito";
            alertaEstado.textContent = "JSON manual validado y cargado en borrador dentro del formulario inferior.";
        } catch (error) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = `No se pudo interpretar el JSON pegado: ${error.message}`;
        }
    });
}