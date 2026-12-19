const ANT_TIPOS_VALIDOS = [
    "Estímulo discriminativo (Ed)",
    "Estímulo delta (EΔ)",
    "Contexto antecedente inmediato"
];

const estadoPuente = {
    borradoresDetectados: [],
    indiceBorradorActivo: 0
};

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

function construirPromptPuente(modo, taxonomia, relato) {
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
      "om_desc": "texto observable o cadena vacia si no consta",
      "ant_tipo": "una de: ${ANT_TIPOS_VALIDOS.join(" | ")}",
      "ant_desc": "descripcion observable del antecedente evocador o cadena vacia",
      "conducta": "topografia observable y medible (sin etiquetas ni juicios)",
      "parametros": "frecuencia, duracion, latencia o intensidad SOLO si constan en el relato; si no, cadena vacia",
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
        "Actua exclusivamente como analizador tecnico de Analisis Funcional de la Conducta (AFC).",
        "Tu unica tarea es distribuir el relato desidentificado en un borrador JSON valido para revision de un psicologo.",
        "No converses, no des consejos terapeuticos, no emitas diagnosticos y devuelve UNICAMENTE el bloque JSON.",
        "",
        "REGLAS TEORICAS Y ANTI-INVENCION (OBLIGATORIAS):",
        "1. NO INVENTES INFORMACION: Si un dato (OM, parametro, consecuencia a largo plazo, antecedente) no aparece en el relato, deja el campo en \"\" y usa \"no_identificada\", \"no_aplica\" o \"en_exploracion\".",
        "2. RIGOR TERMINOLOGICO (ELICITAR VS EVOCAR): En condicionamiento clasico, los EI y EC ELICITAN respuestas (RI/RC). En condicionamiento operante, las Operaciones de Establecimiento (OE) y los Estimulos Discriminativos (Ed) EVOCAN conductas operantes. Nunca confundas ambos terminos.",
        "3. ESCAPE VS EVITACION: Usa ESCAPE solo si la conducta interrumpe o reduce un aversivo YA presente. Usa EVITACION solo si previene o pospone un aversivo que AUN no ha ocurrido. Si hay ambiguedad temporal, usa \"en_exploracion\" y anade una pregunta en \"preguntas_indagacion\".",
        "4. MULTIFUNCIONALIDAD: Una conducta puede tener varias funciones simultaneas si el relato lo respalda.",
        "5. MULTIPLES ELICITADORES Y ENCADENAMIENTO (Froxan): En modo clinico_integrado, si un EC1 elicita un recuerdo/pensamiento (RC1) y ese recuerdo actua como nuevo EC2 que elicita una RC2 emocional/fisiologica, registra ambos pasos en \"elicitadores\" usando \"encadenado_desde_rc\" en el segundo paso. Si varios EC actuan juntos (sumacion o ambivalencia), usa \"paralelo_simultaneo\".",
        "6. MULTIPLES ESLABONES: Si el relato describe dos o mas secuencias operantes consecutivas, devuelvelas ordenadas dentro de \"eslabones\".",
        "7. CLAVES VALIDAS DE funciones_conducta: " + clavesFunciones.join(", "),
        "",
        "FORMATO JSON OBLIGATORIO:",
        `{
  "nota_metodologica": "Recordatorio breve de que es una hipotesis descriptiva preliminar basada en relato indirecto.",
  "eslabones": [
    ${esquemaEslabon}
  ],
  "datos_faltantes": ["Elementos ausentes en el relato que se dejaron vacios sin inventar"],
  "preguntas_indagacion": ["Preguntas clinicas concretas para aclarar OM, escape vs evitacion, parametros o encadenamientos"]
}`,
        "",
        "RELATO CLINICO DESIDENTIFICADO A ANALIZAR:",
        '"""',
        relato,
        '"""'
    ].join("\n");
}

function extraerJsonLimpio(textoCrudo) {
    if (typeof textoCrudo !== "string" || !textoCrudo.trim()) {
        throw new Error("La caja de JSON esta vacia.");
    }
    let limpio = textoCrudo.trim();
    limpio = limpio.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

    const inicio = limpio.indexOf("{");
    const fin = limpio.lastIndexOf("}");
    if (inicio === -1 || fin === -1 || fin <= inicio) {
        throw new Error("No se encontro un objeto JSON valido entre llaves { ... }.");
    }
    return JSON.parse(limpio.slice(inicio, fin + 1));
}

function validarClave(valor, diccionario, respaldo) {
    return diccionario && Object.prototype.hasOwnProperty.call(diccionario, valor)
        ? valor
        : respaldo;
}

function sanitizarRespuestaPuente(jsonCrudo, modoSolicitado, taxonomia) {
    const funcionesValidas = new Set((taxonomia.funciones_conducta || []).map((f) => f.id));
    const listaCruda = Array.isArray(jsonCrudo.eslabones)
        ? jsonCrudo.eslabones
        : jsonCrudo.eslabon
        ? [jsonCrudo.eslabon]
        : [];

    if (listaCruda.length === 0) {
        throw new Error("El JSON pegado no contiene ningun elemento dentro de 'eslabones'.");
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

        const listaClasica = Array.isArray(raw.elicitadores)
            ? raw.elicitadores
            : Array.isArray(raw.evocadores)
            ? raw.evocadores
            : [];

        const elicitadores = listaClasica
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
            btn.className = `tab-cadena ${idx === estadoPuente.indiceBorradorActivo ? "activa" : ""}`;
            btn.textContent = `Cargar borrador ${idx + 1} en formulario`;
            btn.addEventListener("click", () => {
                estadoPuente.indiceBorradorActivo = idx;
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
        p.textContent = "No se reportaron vacios criticos; verifica igualmente cada campo contra tu observacion.";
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
    const selModo = document.getElementById("ia-modo-afc");
    const textareaRelato = document.getElementById("ia-relato-conducta");
    const checkDesidentificado = document.getElementById("ia-confirmar-desidentificado");
    const alertaPii = document.getElementById("ia-alerta-pii");
    const alertaEstado = document.getElementById("ia-estado-analisis");
    const cajaPrompt = document.getElementById("puente-prompt-generado");
    const detallePrompt = document.getElementById("detalle-prompt-generado");
    const cajaJson = document.getElementById("ia-json-manual");
    const panelResultado = document.getElementById("resultado-asistente-ia");

    if (!textareaRelato) return;

    textareaRelato.addEventListener("input", () => {
        const hallazgos = detectarPosiblesDatosSensibles(textareaRelato.value);
        if (hallazgos.length > 0) {
            alertaPii.className = "alerta alerta-error";
            alertaPii.textContent =
                `Advertencia de privacidad: ${hallazgos.join(" ")} Reemplaza cualquier dato identificable antes de copiar el prompt.`;
        } else {
            alertaPii.className = "oculto";
            alertaPii.textContent = "";
        }
    });

    document.getElementById("btn-copiar-prompt-puente")?.addEventListener("click", async () => {
        const taxonomia = obtenerTaxonomia();
        if (!taxonomia) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "La taxonomia AFC aun no termino de cargar.";
            return;
        }

        const relato = textareaRelato.value.trim();
        if (relato.length < 20) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "Describe la situacion con mayor detalle antes de generar el prompt.";
            return;
        }

        if (!checkDesidentificado.checked) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "Debes confirmar que el relato esta desidentificado antes de copiar el prompt.";
            return;
        }

        const modoElegido =
            selModo.value === "sincronizar" ? obtenerModoActivo() : selModo.value;
        const promptCompleto = construirPromptPuente(modoElegido, taxonomia, relato);

        if (cajaPrompt) cajaPrompt.value = promptCompleto;

        try {
            await navigator.clipboard.writeText(promptCompleto);
            alertaEstado.className = "alerta alerta-exito";
            alertaEstado.textContent =
                "Paso 1 listo: prompt calibrado copiado al portapapeles. Pegalo en tu chat de IA gratuito y trae aqui el bloque JSON resultante.";
        } catch {
            if (detallePrompt) detallePrompt.open = true;
            alertaEstado.className = "alerta alerta-etica";
            alertaEstado.textContent =
                "El navegador no permitio copiar automaticamente; el prompt ya esta visible abajo para que lo selecciones y copies manualmente.";
        }
    });

    document.getElementById("btn-aplicar-json-manual")?.addEventListener("click", () => {
        const taxonomia = obtenerTaxonomia();
        if (!taxonomia) return;

        if (!cajaJson?.value.trim()) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = "Pega primero la respuesta JSON obtenida en el Paso 2.";
            return;
        }

        const modoElegido =
            selModo.value === "sincronizar" ? obtenerModoActivo() : selModo.value;

        try {
            const jsonCrudo = extraerJsonLimpio(cajaJson.value);
            const analisis = sanitizarRespuestaPuente(jsonCrudo, modoElegido, taxonomia);
            estadoPuente.borradoresDetectados = analisis.eslabones;
            estadoPuente.indiceBorradorActivo = 0;

            aplicarBorrador(analisis.eslabones[0]);
            renderizarPanelIndagacion(analisis, aplicarBorrador);

            alertaEstado.className = "alerta alerta-exito";
            alertaEstado.textContent =
                "Paso 2 listo: JSON validado y cargado en el formulario inferior (campos resaltados en ambar). Revisa y ajusta antes de guardar el eslabon.";
        } catch (error) {
            alertaEstado.className = "alerta alerta-error";
            alertaEstado.textContent = `No se pudo leer el JSON pegado: ${error.message}`;
        }
    });

    document.getElementById("btn-limpiar-puente")?.addEventListener("click", () => {
        textareaRelato.value = "";
        if (cajaPrompt) cajaPrompt.value = "";
        if (cajaJson) cajaJson.value = "";
        alertaPii.className = "oculto";
        alertaEstado.className = "oculto";
        if (panelResultado) {
            panelResultado.className = "oculto";
            panelResultado.textContent = "";
        }
    });
}