import { inicializarAsistenteAfc } from "./asistente_afc.js";
import { actualizarGuiaModo, inicializarGuiaAfc } from "./guia_afc.js";
import { exportarSintesisPdf } from "./exportar_afc_pdf.js";

const estadoAfc = {
    taxonomia: null,
    casoActivo: null,
    modoActivo: "aba_cuatro_terminos",
    cadenasPorCaso: new Map(),
    cadenaActivaId: null,
    elicitadoresBorrador: []
};

const NOTAS_TEORICAS = {
    aba_cuatro_terminos:
        "Enfoque ABA de cuatro términos (Skinner, 1953; Michael, 1993; Laraway et al., 2003; Cooper et al., 2020): registra Operaciones Motivadoras (efecto evocador de la OE o abativo de la OA; origen OMI, OMC-S, OMC-R u OMC-T), Antecedente discriminativo evocador (Ed/EΔ), Conducta operante (B) y Consecuencia inmediata (C).",
    clinico_integrado:
        "Enfoque clínico integrado para adultos (Froxán Parga, 2020; Skinner, 1953): combina variables disposicionales, estímulos elicitadores en condicionamiento clásico (EC1 -> RC1/EC2 -> RC2) y secuencia operante donde Ed u OM evocan la conducta R con consecuencias a corto y largo plazo."
};

async function cargarTaxonomiaAfc() {
    const respuesta = await fetch("../data/afc_taxonomia.json", { cache: "no-store" });
    if (!respuesta.ok) {
        throw new Error(`Error HTTP ${respuesta.status} al cargar afc_taxonomia.json.`);
    }
    return respuesta.json();
}

function poblarSelect(id, diccionario) {
    const select = document.getElementById(id);
    if (!select || !diccionario) return;
    select.textContent = "";

    for (const [clave, texto] of Object.entries(diccionario)) {
        const opt = document.createElement("option");
        opt.value = clave;
        opt.textContent = texto;
        select.appendChild(opt);
    }
}

function renderizarChecklistFunciones() {
    const contenedor = document.getElementById("contenedor-funciones-afc");
    if (!contenedor || !estadoAfc.taxonomia) return;
    contenedor.textContent = "";

    for (const func of estadoAfc.taxonomia.funciones_conducta) {
        const label = document.createElement("label");
        label.className = "funcion-opcion";

        const check = document.createElement("input");
        check.type = "checkbox";
        check.name = "funcion_afc";
        check.value = func.id;

        const cuerpo = document.createElement("div");
        const titulo = document.createElement("strong");
        titulo.style.fontSize = "0.86rem";
        titulo.textContent = func.etiqueta;

        const desc = document.createElement("small");
        desc.textContent = func.descripcion;

        cuerpo.append(titulo, desc);
        label.append(check, cuerpo);
        contenedor.appendChild(label);
    }
}

const PREFIJO_STORAGE_AFC = "psico_app_afc_caso_v1_";

function cargarAfcLocal(codigo) {
    try {
        const crudo = localStorage.getItem(`${PREFIJO_STORAGE_AFC}${codigo}`);
        if (!crudo) return null;
        const parsed = JSON.parse(crudo);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch {
        return null;
    }
}

function guardarAfcLocal(codigoEspecifico = null) {
    const codigo = codigoEspecifico || estadoAfc.casoActivo?.codigo;
    if (!codigo) return;
    const cadenas = estadoAfc.cadenasPorCaso.get(codigo) || [];
    try {
        localStorage.setItem(`${PREFIJO_STORAGE_AFC}${codigo}`, JSON.stringify(cadenas));
    } catch (err) {
        console.error("No se pudo guardar el AFC en localStorage:", err);
    }
}

function obtenerCadenasCasoActual() {
    if (!estadoAfc.casoActivo) return [];
    const clave = estadoAfc.casoActivo.codigo;
    if (!estadoAfc.cadenasPorCaso.has(clave)) {
        const guardadas = cargarAfcLocal(clave);
        if (guardadas) {
            estadoAfc.cadenasPorCaso.set(clave, guardadas);
            estadoAfc.cadenaActivaId = guardadas[0]?.id || null;
        } else {
            const cadenaInicial = {
                id: `cad-${Date.now()}`,
                nombre: "Cadena 1 - Secuencia principal",
                contexto: "Contexto inicial del caso",
                eslabones: []
            };
            estadoAfc.cadenasPorCaso.set(clave, [cadenaInicial]);
            estadoAfc.cadenaActivaId = cadenaInicial.id;
        }
    }
    const cadenas = estadoAfc.cadenasPorCaso.get(clave);
    if (!cadenas.some((c) => c.id === estadoAfc.cadenaActivaId)) {
        estadoAfc.cadenaActivaId = cadenas[0]?.id || null;
    }
    return cadenas;
}

function obtenerCadenaActiva() {
    const cadenas = obtenerCadenasCasoActual();
    return cadenas.find((c) => c.id === estadoAfc.cadenaActivaId) || null;
}

function actualizarModoVisual(nuevoModo) {
    estadoAfc.modoActivo = nuevoModo;

    document.querySelectorAll(".btn-modo-afc").forEach((btn) => {
        btn.classList.toggle("activo", btn.dataset.modo === nuevoModo);
    });

    const bloqueAba = document.getElementById("bloque-aba");
    const bloqueClinico = document.getElementById("bloque-clinico");
    const nota = document.getElementById("nota-teorica-afc");

    if (bloqueAba && bloqueClinico) {
        bloqueAba.classList.toggle("oculto", nuevoModo !== "aba_cuatro_terminos");
        bloqueClinico.classList.toggle("oculto", nuevoModo !== "clinico_integrado");
    }
    if (nota) {
        nota.textContent = NOTAS_TEORICAS[nuevoModo] || "";
    }
    actualizarGuiaModo(nuevoModo);
}

function obtenerInfoFuncion(idFuncion) {
    const lista = estadoAfc.taxonomia?.funciones_conducta || [];
    return (
        lista.find((f) => f.id === idFuncion) || {
            id: idFuncion,
            etiqueta: idFuncion,
            clase_badge: "badge-nivel"
        }
    );
}

function crearCajaTermino(titulo, contenido, claseExtra = "") {
    const box = document.createElement("div");
    box.className = `termino-box ${claseExtra}`.trim();

    const strong = document.createElement("strong");
    strong.textContent = titulo;

    const p = document.createElement("p");
    p.textContent = contenido || "No registrado";

    box.append(strong, p);
    return box;
}

function crearCajaClasica(elicitadores) {
    const box = document.createElement("div");
    box.className = "termino-box clasico";

    const titulo = document.createElement("strong");
    titulo.textContent = `2. Cond. Clásico (${elicitadores.length} elicitador/es)`;
    box.appendChild(titulo);

    if (!elicitadores || elicitadores.length === 0) {
        const p = document.createElement("p");
        p.textContent = "Sin componente clásico registrado";
        box.appendChild(p);
        return box;
    }

    const dicTipo = estadoAfc.taxonomia?.tipos_elicitador_clasico || {};
    const dicVal = estadoAfc.taxonomia?.valencias_elicitador || {};

    elicitadores.forEach((el, idx) => {
        if (idx > 0) {
            const conector = document.createElement("div");
            conector.className = "evocador-conector";
            conector.textContent =
                el.relacion === "encadenado_desde_rc"
                    ? `↳ RC${idx} actúa ahora como EC${idx + 1} (encadenamiento respondiente)`
                    : `+ En paralelo / compuesto con EC${idx}`;
            box.appendChild(conector);
        }

        const paso = document.createElement("div");
        const esEncadenado = idx > 0 && el.relacion === "encadenado_desde_rc";
        paso.className = `evocador-paso-visual ${esEncadenado ? "es-encadenado" : ""}`.trim();

        const meta = document.createElement("div");
        meta.style.fontSize = "0.78rem";
        meta.style.color = "#6B21A8";
        meta.style.fontWeight = "600";
        meta.textContent = `Paso ${idx + 1}: ${dicTipo[el.tipo] || el.tipo} | ${dicVal[el.valencia] || el.valencia}`;

        const lineaEc = document.createElement("p");
        lineaEc.textContent = `EC${idx + 1}/EI: ${el.estimulo || "-"}`;

        const lineaRc = document.createElement("p");
        lineaRc.textContent = `-> RC${idx + 1}/RI: ${el.respuesta || "-"}`;

        paso.append(meta, lineaEc, lineaRc);
        box.appendChild(paso);
    });

    return box;
}

function renderizarElicitadoresBorrador() {
    const contenedor = document.getElementById("lista-elicitadores-borrador");
    if (!contenedor) return;
    contenedor.textContent = "";

    if (estadoAfc.elicitadoresBorrador.length === 0) {
        return;
    }

    const dicTipo = estadoAfc.taxonomia?.tipos_elicitador_clasico || {};
    const dicVal = estadoAfc.taxonomia?.valencias_elicitador || {};

    estadoAfc.elicitadoresBorrador.forEach((el, idx) => {
        if (idx > 0) {
            const conector = document.createElement("div");
            conector.className = "evocador-conector";
            conector.textContent =
                el.relacion === "encadenado_desde_rc"
                    ? `↳ Encadenado: la RC${idx} previa actúa como EC${idx + 1}`
                    : `+ En paralelo / compuesto (sumación o ambivalencia)`;
            contenedor.appendChild(conector);
        }

        const item = document.createElement("div");
        const esEncadenado = idx > 0 && el.relacion === "encadenado_desde_rc";
        item.className = `evocador-borrador-item ${esEncadenado ? "es-encadenado" : ""}`.trim();

        const cab = document.createElement("div");
        cab.className = "instrumento-cabecera";

        const titulo = document.createElement("strong");
        titulo.style.color = "#6B21A8";
        titulo.textContent = `Elicitador ${idx + 1} (${dicVal[el.valencia] || el.valencia})`;

        const btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-peligro";
        btnQuitar.style.padding = "2px 8px";
        btnQuitar.style.fontSize = "0.78rem";
        btnQuitar.textContent = "Quitar";
        btnQuitar.addEventListener("click", () => {
            estadoAfc.elicitadoresBorrador.splice(idx, 1);
            renderizarElicitadoresBorrador();
        });

        cab.append(titulo, btnQuitar);

        const tipoTxt = document.createElement("p");
        tipoTxt.className = "texto-suave";
        tipoTxt.textContent = dicTipo[el.tipo] || el.tipo;

        const det = document.createElement("p");
        det.textContent = `EC/EI: ${el.estimulo || "-"}  ->  RC/RI: ${el.respuesta || "-"}`;

        item.append(cab, tipoTxt, det);
        contenedor.appendChild(item);
    });
}

function agregarElicitadorDesdeCampos({ silencioso = false } = {}) {
    const elRel = document.getElementById("cli-elic-relacion");
    const elTipo = document.getElementById("cli-elic-tipo");
    const elVal = document.getElementById("cli-elic-valencia");
    const elEst = document.getElementById("cli-elic-estimulo");
    const elResp = document.getElementById("cli-elic-respuesta");
    const alerta = document.getElementById("alerta-form-afc");

    const estimulo = elEst?.value.trim() || "";
    const respuesta = elResp?.value.trim() || "";

    if (!estimulo && !respuesta) {
        if (!silencioso && alerta) {
            alerta.className = "alerta alerta-error";
            alerta.textContent =
                "Escribe al menos el Estímulo elicitador (EC/EI) o la Respuesta elicitada (RC/RI) antes de agregarlo.";
        }
        return false;
    }

    const relacionEfectiva =
        estadoAfc.elicitadoresBorrador.length === 0 ? "inicial" : elRel?.value || "paralelo_simultaneo";

    estadoAfc.elicitadoresBorrador.push({
        relacion: relacionEfectiva,
        tipo: elTipo?.value || "ec_primero",
        valencia: elVal?.value || "aversiva",
        estimulo,
        respuesta
    });

    elEst.value = "";
    elResp.value = "";
    if (elRel) elRel.value = "paralelo_simultaneo";
    if (!silencioso && alerta) {
        alerta.className = "oculto";
        alerta.textContent = "";
    }

    renderizarElicitadoresBorrador();
    return true;
}

function prepararEncadenamientoDesdeRc() {
    const elEst = document.getElementById("cli-elic-estimulo");
    const elResp = document.getElementById("cli-elic-respuesta");
    const elRel = document.getElementById("cli-elic-relacion");
    const elTipo = document.getElementById("cli-elic-tipo");
    const elVal = document.getElementById("cli-elic-valencia");
    const alerta = document.getElementById("alerta-form-afc");

    if (elEst?.value.trim() || elResp?.value.trim()) {
        agregarElicitadorDesdeCampos({ silencioso: true });
    }

    if (estadoAfc.elicitadoresBorrador.length === 0) {
        if (alerta) {
            alerta.className = "alerta alerta-error";
            alerta.textContent =
                "Primero escribe un estímulo elicitador y su respuesta (p. ej., un recuerdo) para poder encadenarla como nuevo EC.";
        }
        return;
    }

    const ultimo = estadoAfc.elicitadoresBorrador[estadoAfc.elicitadoresBorrador.length - 1];
    const textoRcPrevia = ultimo.respuesta || ultimo.estimulo;

    if (elRel) elRel.value = "encadenado_desde_rc";
    if (elTipo) elTipo.value = "ec_recuerdo_imagen";
    if (elVal) elVal.value = "aversiva";
    if (elEst) elEst.value = `RC previa actuando como nuevo EC: ${textoRcPrevia}`;
    if (elResp) {
        elResp.value = "";
        elResp.focus();
    }

    if (alerta) {
        alerta.className = "alerta alerta-exito";
        alerta.textContent =
            "Listo: la RC anterior quedó cargada como nuevo EC. Ahora escribe la nueva respuesta elicitada (RC) y agrégala.";
    }
}

function renderizarTabsCadenas() {
    const contenedor = document.getElementById("lista-tabs-cadenas");
    const tituloActiva = document.getElementById("titulo-cadena-activa");
    const contextoActiva = document.getElementById("contexto-cadena-activa");
    const btnEnlazar = document.getElementById("btn-enlazar-anterior");
    if (!contenedor) return;

    const cadenas = obtenerCadenasCasoActual();
    const activa = obtenerCadenaActiva();
    contenedor.textContent = "";

    for (const cad of cadenas) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tab-cadena ${cad.id === estadoAfc.cadenaActivaId ? "activa" : ""}`;
        btn.textContent = `${cad.nombre} (${cad.eslabones.length})`;
        btn.addEventListener("click", () => {
            estadoAfc.cadenaActivaId = cad.id;
            renderizarTodoAfc();
        });
        contenedor.appendChild(btn);
    }

    if (activa) {
        tituloActiva.textContent = `${activa.nombre} (${activa.eslabones.length} eslabón/es)`;
        contextoActiva.textContent = `Contexto: ${activa.contexto || "Sin especificar"}`;
        btnEnlazar.disabled = activa.eslabones.length === 0;
    }
}

function renderizarCadenaVisual() {
    const contenedor = document.getElementById("contenedor-cadena-visual");
    if (!contenedor) return;
    contenedor.textContent = "";

    const activa = obtenerCadenaActiva();
    if (!activa || activa.eslabones.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "texto-suave";
        vacio.textContent =
            "Aún no hay eslabones en esta cadena. Completa el formulario superior para registrar el primer eslabón.";
        contenedor.appendChild(vacio);
        return;
    }

    const dicEfecto = estadoAfc.taxonomia?.tipos_om_efecto || {};
    const dicOrigen = estadoAfc.taxonomia?.tipos_om_origen || {};
    const dicProc = estadoAfc.taxonomia?.procesos_consecuencia || {};

    activa.eslabones.forEach((esl, indice) => {
        if (indice > 0) {
            const flecha = document.createElement("div");
            flecha.className = "eslabon-flecha";
            flecha.textContent = "↓ Encadenamiento conductual ↓";
            contenedor.appendChild(flecha);
        }

        const card = document.createElement("article");
        const esClinico = esl.modo === "clinico_integrado";
        card.className = `eslabon-card ${esClinico ? "modo-clinico" : ""}`;

        const cabecera = document.createElement("div");
        cabecera.className = "instrumento-cabecera";

        const titulo = document.createElement("h4");
        titulo.textContent = `Eslabón ${indice + 1} - ${esClinico ? "Clínico Integrado (Froxán)" : "ABA (4 términos)"}`;

        const acciones = document.createElement("div");
        acciones.className = "badges-grupo";

        if (esClinico && (esl.elicitadores?.length || 0) > 1) {
            const hayCadenaClasica = esl.elicitadores.some((el, i) => i > 0 && el.relacion === "encadenado_desde_rc");
            const badgeElic = document.createElement("span");
            badgeElic.className = "badge badge-func-clasico";
            badgeElic.textContent = hayCadenaClasica
                ? `Cadena elicitadora (${esl.elicitadores.length})`
                : `Múltiples elicitadores (${esl.elicitadores.length})`;
            acciones.appendChild(badgeElic);
        }

        if (esl.funciones.length > 1) {
            const badgeMulti = document.createElement("span");
            badgeMulti.className = "badge";
            badgeMulti.style.backgroundColor = "#FFFBEB";
            badgeMulti.style.color = "#B45309";
            badgeMulti.style.border = "1px solid #FDE68A";
            badgeMulti.textContent = `Multifuncional (${esl.funciones.length})`;
            acciones.appendChild(badgeMulti);
        }

        const btnBorrar = document.createElement("button");
        btnBorrar.type = "button";
        btnBorrar.className = "btn-peligro";
        btnBorrar.style.padding = "4px 10px";
        btnBorrar.style.fontSize = "0.8rem";
        btnBorrar.textContent = "Quitar";
        btnBorrar.addEventListener("click", () => {
            activa.eslabones.splice(indice, 1);
            guardarAfcLocal();
            renderizarTodoAfc();
        });
        acciones.appendChild(btnBorrar);

        cabecera.append(titulo, acciones);
        card.appendChild(cabecera);

        const grid = document.createElement("div");
        grid.className = "grid-terminos";

        if (!esClinico) {
            const textoOm = [
                esl.omEfecto !== "no_identificada" ? dicEfecto[esl.omEfecto] : null,
                esl.omOrigen !== "no_aplica" ? dicOrigen[esl.omOrigen] : null,
                esl.omDesc || null
            ]
                .filter(Boolean)
                .join(" | ");

            grid.append(
                crearCajaTermino("1. Operación Motivadora (OM)", textoOm || "No especificada"),
                crearCajaTermino(`2. Antecedente (${esl.antTipo})`, esl.antDesc),
                crearCajaTermino(
                    "3. Conducta (B / R)",
                    esl.parametros ? `${esl.conducta} [Parámetros: ${esl.parametros}]` : esl.conducta
                ),
                crearCajaTermino(
                    "4. Consecuencia (C)",
                    `${esl.consecuencia} [${dicProc[esl.proceso] || esl.proceso}]`
                )
            );
        } else {
            const disp = [
                esl.dispOrganismo ? `Organismo: ${esl.dispOrganismo}` : null,
                esl.dispEntorno ? `Entorno: ${esl.dispEntorno}` : null,
                esl.omEfecto !== "no_identificada" ? `OM: ${esl.omEfecto.toUpperCase()} / ${esl.omOrigen.toUpperCase()}` : null
            ]
                .filter(Boolean)
                .join(" | ");

            const operante = [
                esl.puenteEd ? `Ed/Puente evocador: ${esl.puenteEd}` : null,
                esl.conducta ? `R operante: ${esl.conducta}` : null
            ]
                .filter(Boolean)
                .join(" | ");

            const consecuencias = [
                esl.consecuencia ? `Corto plazo: ${esl.consecuencia}` : null,
                esl.proceso ? `Proceso: ${dicProc[esl.proceso] || esl.proceso}` : null,
                esl.consLargo ? `Mediano/largo plazo: ${esl.consLargo}` : null
            ]
                .filter(Boolean)
                .join(" | ");

            grid.append(
                crearCajaTermino("1. Variables disposicionales", disp || "No registradas"),
                crearCajaClasica(esl.elicitadores || []),
                crearCajaTermino("3. Secuencia Operante (Ed -> R)", operante || "Solo respondiente"),
                crearCajaTermino("4. Consecuencias (Corto y Largo Plazo)", consecuencias || "No registradas")
            );
        }

        card.appendChild(grid);

        const grupoBadges = document.createElement("div");
        grupoBadges.className = "badges-grupo";
        for (const idFunc of esl.funciones) {
            const info = obtenerInfoFuncion(idFunc);
            const badge = document.createElement("span");
            badge.className = `badge ${info.clase_badge}`;
            badge.textContent = info.etiqueta;
            grupoBadges.appendChild(badge);
        }
        card.appendChild(grupoBadges);

        contenedor.appendChild(card);
    });
}

function renderizarSintesisGlobal() {
    const contenedor = document.getElementById("sintesis-funcional-caso");
    if (!contenedor) return;
    contenedor.textContent = "";

    const cadenas = obtenerCadenasCasoActual();
    let totalEslabones = 0;
    const conteoFunciones = new Map();

    for (const cad of cadenas) {
        totalEslabones += cad.eslabones.length;
        for (const esl of cad.eslabones) {
            for (const idFunc of esl.funciones) {
                conteoFunciones.set(idFunc, (conteoFunciones.get(idFunc) || 0) + 1);
            }
        }
    }

    if (totalEslabones === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent =
            "Aquí se consolidarán las funciones hipotetizadas a través de todas las cadenas conductuales registradas para este caso.";
        contenedor.appendChild(p);
        return;
    }

    const resumen = document.createElement("p");
    resumen.style.marginBottom = "10px";
    const esMulti = conteoFunciones.size > 1;
    resumen.textContent =
        `Caso ${estadoAfc.casoActivo.codigo}: ${cadenas.length} cadena(s) y ${totalEslabones} eslabón(es) registrado(s). ` +
        (esMulti
            ? "Perfil funcional múltiple detectado (conviene diseñar intervenciones diferenciadas por cada función)."
            : "Perfil funcional único en los eslabones actuales.");
    contenedor.appendChild(resumen);

    const chips = document.createElement("div");
    chips.className = "badges-grupo";
    for (const [idFunc, cantidad] of conteoFunciones.entries()) {
        const info = obtenerInfoFuncion(idFunc);
        const span = document.createElement("span");
        span.className = `badge ${info.clase_badge}`;
        span.textContent = `${info.etiqueta} (${cantidad})`;
        chips.appendChild(span);
    }
    contenedor.appendChild(chips);
}

function renderizarTodoAfc() {
    renderizarTabsCadenas();
    renderizarCadenaVisual();
    renderizarSintesisGlobal();
}

function enlazarDesdeUltimoEslabon() {
    const activa = obtenerCadenaActiva();
    if (!activa || activa.eslabones.length === 0) return;

    const ultimo = activa.eslabones[activa.eslabones.length - 1];
    const ultimaRc = ultimo.elicitadores?.[ultimo.elicitadores.length - 1]?.respuesta;
    const textoPuente = `Continuación del Eslabón ${activa.eslabones.length}: ${ultimo.consecuencia || ultimaRc || ultimo.conducta}`;

    if (estadoAfc.modoActivo === "aba_cuatro_terminos") {
        document.getElementById("aba-ant-desc").value = textoPuente;
    } else {
        document.getElementById("cli-elic-estimulo").value = textoPuente;
        document.getElementById("cli-puente-ed").value =
            `Estímulo discriminativo evocador derivado del Eslabón ${activa.eslabones.length}.`;
    }
}

function exportarSintesisAfc() {
    if (!estadoAfc.casoActivo) return;
    const cadenas = obtenerCadenasCasoActual();
    exportarSintesisPdf({
        casoActivo: estadoAfc.casoActivo,
        cadenas,
        taxonomia: estadoAfc.taxonomia,
        obtenerInfoFuncion
    });
}

function limpiarResaltadoBorrador() {
    document
        .querySelectorAll("#form-eslabon-afc .campo-borrador-ia")
        .forEach((el) => el.classList.remove("campo-borrador-ia"));
}

function aplicarBorradorEnFormulario(borrador) {
    const form = document.getElementById("form-eslabon-afc");
    const alerta = document.getElementById("alerta-form-afc");
    if (!form || !borrador) return;

    actualizarModoVisual(borrador.modo);
    form.reset();
    limpiarResaltadoBorrador();
    estadoAfc.elicitadoresBorrador = [];

    const marcar = (id, valor, ignorar = ["", "no_identificada", "no_aplica", "en_exploracion"]) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.value = valor ?? "";
        if (!ignorar.includes(el.value)) {
            el.classList.add("campo-borrador-ia");
        }
    };

    if (borrador.modo === "aba_cuatro_terminos") {
        marcar("aba-om-efecto", borrador.omEfecto);
        marcar("aba-om-origen", borrador.omOrigen);
        marcar("aba-om-desc", borrador.omDesc);
        marcar("aba-ant-tipo", borrador.antTipo, []);
        marcar("aba-ant-desc", borrador.antDesc);
        marcar("aba-conducta", borrador.conducta);
        marcar("aba-parametros", borrador.parametros);
        marcar("aba-consecuencia", borrador.consecuencia);
        marcar("aba-proceso", borrador.proceso);
    } else {
        marcar("cli-disp-organismo", borrador.dispOrganismo);
        marcar("cli-disp-entorno", borrador.dispEntorno);
        marcar("cli-om-efecto", borrador.omEfecto);
        marcar("cli-om-origen", borrador.omOrigen);
        estadoAfc.elicitadoresBorrador = [...(borrador.elicitadores || [])];
        renderizarElicitadoresBorrador();
        document
            .getElementById("lista-elicitadores-borrador")
            ?.classList.toggle("campo-borrador-ia", estadoAfc.elicitadoresBorrador.length > 0);
        marcar("cli-puente-ed", borrador.puenteEd);
        marcar("cli-operante-r", borrador.conducta);
        marcar("cli-cons-corto", borrador.consecuencia);
        marcar("cli-proceso", borrador.proceso);
        marcar("cli-cons-largo", borrador.consLargo);
    }

    const setFunciones = new Set(borrador.funciones || []);
    document.querySelectorAll('input[name="funcion_afc"]').forEach((chk) => {
        const activo = setFunciones.has(chk.value);
        chk.checked = activo;
        chk.closest(".funcion-opcion")?.classList.toggle("campo-borrador-ia", activo);
    });

    if (alerta) {
        alerta.className = "alerta alerta-etica";
        alerta.textContent =
            "Borrador cargado desde el Puente JSON (campos resaltados en ámbar). Revisa, corrige lo necesario y presiona Agregar eslabón a la cadena activa.";
    }
    form.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function sincronizarCasoAfc(casoActivo) {
    const cambioCaso = estadoAfc.casoActivo?.codigo !== casoActivo?.codigo;
    estadoAfc.casoActivo = casoActivo;
    if (cambioCaso) {
        estadoAfc.elicitadoresBorrador = [];
        renderizarElicitadoresBorrador();
    }

    const bloqueo = document.getElementById("bloqueo-afc");
    const panel = document.getElementById("panel-afc");
    if (!bloqueo || !panel) return;

    if (!casoActivo) {
        bloqueo.classList.remove("oculto");
        panel.classList.add("oculto");
        return;
    }

    bloqueo.classList.add("oculto");
    panel.classList.remove("oculto");
    renderizarTodoAfc();
}

export async function inicializarAfc({ irAInicio }) {
    document.getElementById("btn-ir-inicio-afc")?.addEventListener("click", irAInicio);

    document.querySelectorAll(".btn-modo-afc").forEach((btn) => {
        btn.addEventListener("click", () => actualizarModoVisual(btn.dataset.modo));
    });

    document.getElementById("btn-agregar-elicitador")?.addEventListener("click", () => {
        agregarElicitadorDesdeCampos({ silencioso: false });
    });

    document.getElementById("btn-encadenar-rc")?.addEventListener("click", prepararEncadenamientoDesdeRc);
    document.getElementById("btn-enlazar-anterior")?.addEventListener("click", enlazarDesdeUltimoEslabon);
    document.getElementById("btn-exportar-afc")?.addEventListener("click", exportarSintesisAfc);

    document.getElementById("form-nueva-cadena")?.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!estadoAfc.casoActivo) return;

        const inputNombre = document.getElementById("nombre-nueva-cadena");
        const inputContexto = document.getElementById("contexto-nueva-cadena");
        const cadenas = obtenerCadenasCasoActual();
        const nombre = inputNombre.value.trim() || `Cadena ${cadenas.length + 1}`;
        const contexto = inputContexto.value.trim() || "Contexto por precisar";

        const nueva = {
            id: `cad-${Date.now()}`,
            nombre,
            contexto,
            eslabones: []
        };
        cadenas.push(nueva);
        estadoAfc.cadenaActivaId = nueva.id;
        inputNombre.value = "";
        inputContexto.value = "";
        guardarAfcLocal();
        renderizarTodoAfc();
    });

    document.getElementById("btn-eliminar-cadena")?.addEventListener("click", () => {
        if (!estadoAfc.casoActivo) return;
        const cadenas = obtenerCadenasCasoActual();
        const indice = cadenas.findIndex((c) => c.id === estadoAfc.cadenaActivaId);
        if (indice === -1) return;

        if (cadenas.length === 1) {
            cadenas[0].eslabones = [];
        } else {
            cadenas.splice(indice, 1);
            estadoAfc.cadenaActivaId = cadenas[0].id;
        }
        guardarAfcLocal();
        renderizarTodoAfc();
    });

    document.getElementById("form-eslabon-afc")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const activa = obtenerCadenaActiva();
        const alerta = document.getElementById("alerta-form-afc");
        if (!activa) return;

        const funcionesMarcadas = Array.from(
            document.querySelectorAll('input[name="funcion_afc"]:checked')
        ).map((el) => el.value);

        let nuevoEslabon = null;

        if (estadoAfc.modoActivo === "aba_cuatro_terminos") {
            const conducta = document.getElementById("aba-conducta").value.trim();
            const consecuencia = document.getElementById("aba-consecuencia").value.trim();

            if (!conducta || !consecuencia) {
                alerta.className = "alerta alerta-error";
                alerta.textContent =
                    "En el modo ABA debes completar al menos la Conducta operacional (B) y la Consecuencia inmediata (C).";
                return;
            }
            if (funcionesMarcadas.length === 0) {
                alerta.className = "alerta alerta-error";
                alerta.textContent = "Marca al menos una hipótesis funcional (o selecciona En exploración).";
                return;
            }

            nuevoEslabon = {
                modo: "aba_cuatro_terminos",
                omEfecto: document.getElementById("aba-om-efecto").value,
                omOrigen: document.getElementById("aba-om-origen").value,
                omDesc: document.getElementById("aba-om-desc").value.trim(),
                antTipo: document.getElementById("aba-ant-tipo").value,
                antDesc: document.getElementById("aba-ant-desc").value.trim(),
                conducta,
                parametros: document.getElementById("aba-parametros").value.trim(),
                consecuencia,
                proceso: document.getElementById("aba-proceso").value,
                funciones: funcionesMarcadas
            };
        } else {
            if (
                document.getElementById("cli-elic-estimulo")?.value.trim() ||
                document.getElementById("cli-elic-respuesta")?.value.trim()
            ) {
                agregarElicitadorDesdeCampos({ silencioso: true });
            }

            const elicitadoresFinales = [...estadoAfc.elicitadoresBorrador];
            const conducta = document.getElementById("cli-operante-r").value.trim();
            const consecuencia = document.getElementById("cli-cons-corto").value.trim();

            if (elicitadoresFinales.length === 0 && !conducta) {
                alerta.className = "alerta alerta-error";
                alerta.textContent =
                    "En el modo Clínico Integrado debes registrar al menos un Estímulo/Respuesta elicitada o una Conducta operante (R).";
                return;
            }

            const funcionesFinales = [...funcionesMarcadas];
            if (elicitadoresFinales.length > 0 && !funcionesFinales.includes("funcion_elicitadora_clasica")) {
                funcionesFinales.push("funcion_elicitadora_clasica");
            }
            if (funcionesFinales.length === 0) {
                alerta.className = "alerta alerta-error";
                alerta.textContent = "Marca al menos una hipótesis funcional (o selecciona En exploración).";
                return;
            }

            nuevoEslabon = {
                modo: "clinico_integrado",
                dispOrganismo: document.getElementById("cli-disp-organismo").value.trim(),
                dispEntorno: document.getElementById("cli-disp-entorno").value.trim(),
                omEfecto: document.getElementById("cli-om-efecto").value,
                omOrigen: document.getElementById("cli-om-origen").value,
                elicitadores: elicitadoresFinales,
                puenteEd: document.getElementById("cli-puente-ed").value.trim(),
                conducta,
                consecuencia,
                proceso: document.getElementById("cli-proceso").value,
                consLargo: document.getElementById("cli-cons-largo").value.trim(),
                funciones: funcionesFinales
            };
        }

        activa.eslabones.push(nuevoEslabon);
        estadoAfc.elicitadoresBorrador = [];
        renderizarElicitadoresBorrador();
        e.target.reset();
        limpiarResaltadoBorrador();
        alerta.className = "alerta alerta-exito";
        alerta.textContent = `Eslabón ${activa.eslabones.length} agregado a ${activa.nombre}.`;
        guardarAfcLocal();
        renderizarTodoAfc();
    });

    const resumen = document.getElementById("resumen-taxonomia-afc");
    try {
        estadoAfc.taxonomia = await cargarTaxonomiaAfc();
        poblarSelect("aba-om-efecto", estadoAfc.taxonomia.tipos_om_efecto);
        poblarSelect("aba-om-origen", estadoAfc.taxonomia.tipos_om_origen);
        poblarSelect("aba-proceso", estadoAfc.taxonomia.procesos_consecuencia);

        poblarSelect("cli-om-efecto", estadoAfc.taxonomia.tipos_om_efecto);
        poblarSelect("cli-om-origen", estadoAfc.taxonomia.tipos_om_origen);
        poblarSelect("cli-elic-relacion", estadoAfc.taxonomia.relaciones_elicitador);
        poblarSelect("cli-elic-tipo", estadoAfc.taxonomia.tipos_elicitador_clasico);
        poblarSelect("cli-elic-valencia", estadoAfc.taxonomia.valencias_elicitador);
        poblarSelect("cli-proceso", estadoAfc.taxonomia.procesos_consecuencia);

        renderizarChecklistFunciones();
        actualizarModoVisual("aba_cuatro_terminos");

        document.getElementById("form-eslabon-afc")?.addEventListener("input", (ev) => {
            ev.target.classList?.remove("campo-borrador-ia");
            ev.target.closest?.(".funcion-opcion")?.classList.remove("campo-borrador-ia");
        });

        inicializarAsistenteAfc({
            obtenerTaxonomia: () => estadoAfc.taxonomia,
            obtenerModoActivo: () => estadoAfc.modoActivo,
            aplicarBorrador: aplicarBorradorEnFormulario
        });

        await inicializarGuiaAfc({
            obtenerModoActivo: () => estadoAfc.modoActivo
        });

        if (resumen) {
            resumen.className = "alerta alerta-exito";
            resumen.textContent = `Taxonomía AFC cargada (${estadoAfc.taxonomia.funciones_conducta.length} categorías funcionales, esquema v${estadoAfc.taxonomia.version_esquema}).`;
        }
    } catch (error) {
        if (resumen) {
            resumen.className = "alerta alerta-error";
            resumen.textContent =
                "No se pudo cargar data/afc_taxonomia.json. Verifica que el archivo exista y tenga sintaxis JSON válida.";
        }
        console.error(error);
    }
}
export function obtenerResumenFuncionesCasoActivo() {
    if (!estadoAfc.casoActivo) {
        return { codigoCaso: null, totalCadenas: 0, totalEslabones: 0, funciones: [] };
    }
    const cadenas = obtenerCadenasCasoActual();
    const conteo = new Map();
    let totalEslabones = 0;

    for (const cad of cadenas) {
        totalEslabones += cad.eslabones.length;
        for (const esl of cad.eslabones) {
            for (const idFunc of esl.funciones || []) {
                conteo.set(idFunc, (conteo.get(idFunc) || 0) + 1);
            }
        }
    }

    const funciones = Array.from(conteo.entries()).map(([id, cantidad]) => ({
        id,
        cantidad,
        etiqueta: obtenerInfoFuncion(id).etiqueta
    }));

    return {
        codigoCaso: estadoAfc.casoActivo.codigo,
        totalCadenas: cadenas.length,
        totalEslabones,
        funciones
    };
}
export function exportarDatosAfcCaso(codigoCaso) {
    if (!codigoCaso) return [];
    if (estadoAfc.cadenasPorCaso.has(codigoCaso)) {
        return estadoAfc.cadenasPorCaso.get(codigoCaso);
    }
    return cargarAfcLocal(codigoCaso) || [];
}

export function importarDatosAfcCaso(codigoCaso, cadenasImportadas) {
    if (!codigoCaso || !Array.isArray(cadenasImportadas)) return;
    const listaValida =
        cadenasImportadas.length > 0
            ? cadenasImportadas
            : [
                  {
                      id: `cad-${Date.now()}`,
                      nombre: "Cadena 1 - Secuencia principal",
                      contexto: "Contexto inicial del caso",
                      eslabones: []
                  }
              ];
    estadoAfc.cadenasPorCaso.set(codigoCaso, listaValida);
    guardarAfcLocal(codigoCaso);

    if (estadoAfc.casoActivo?.codigo === codigoCaso) {
        estadoAfc.cadenaActivaId = listaValida[0]?.id || null;
        renderizarTodoAfc();
    }
}

export function limpiarCacheAfcMemoria() {
    estadoAfc.cadenasPorCaso.clear();
    estadoAfc.cadenaActivaId = null;
    estadoAfc.elicitadoresBorrador = [];
    renderizarElicitadoresBorrador();
}