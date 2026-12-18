const estadoAfc = {
    taxonomia: null,
    casoActivo: null,
    modoActivo: "aba_cuatro_terminos",
    cadenasPorCaso: new Map(),
    cadenaActivaId: null,
    evocadoresBorrador: []
};

const NOTAS_TEORICAS = {
    aba_cuatro_terminos:
        "Enfoque ABA de cuatro términos (Skinner, 1953; Michael, 1993; Laraway et al., 2003; Cooper et al., 2020): registra Operaciones Motivadoras (OE/OA y su origen OMI, OMC-S, OMC-R u OMC-T), Antecedente discriminativo (Ed/EΔ), Conducta operacional (B) y Consecuencia inmediata (C).",
    clinico_integrado:
        "Enfoque clínico integrado para adultos (Froxán Parga, 2020; Skinner, 1953): combina variables disposicionales, múltiples estímulos evocadores (en paralelo o encadenados EC1 -> RC1/EC2 -> RC2) y secuencia operante con consecuencias a corto y largo plazo."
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

function obtenerCadenasCasoActual() {
    if (!estadoAfc.casoActivo) return [];
    const clave = estadoAfc.casoActivo.codigo;
    if (!estadoAfc.cadenasPorCaso.has(clave)) {
        const cadenaInicial = {
            id: `cad-${Date.now()}`,
            nombre: "Cadena 1 - Secuencia principal",
            contexto: "Contexto inicial del caso",
            eslabones: []
        };
        estadoAfc.cadenasPorCaso.set(clave, [cadenaInicial]);
        estadoAfc.cadenaActivaId = cadenaInicial.id;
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

function crearCajaClasica(evocadores) {
    const box = document.createElement("div");
    box.className = "termino-box clasico";

    const titulo = document.createElement("strong");
    titulo.textContent = `2. Cond. Clásico (${evocadores.length} evocador/es)`;
    box.appendChild(titulo);

    if (!evocadores || evocadores.length === 0) {
        const p = document.createElement("p");
        p.textContent = "Sin componente clásico registrado";
        box.appendChild(p);
        return box;
    }

    const dicTipo = estadoAfc.taxonomia?.tipos_evocador_clasico || {};
    const dicVal = estadoAfc.taxonomia?.valencias_evocador || {};

    evocadores.forEach((ev, idx) => {
        if (idx > 0) {
            const conector = document.createElement("div");
            conector.className = "evocador-conector";
            conector.textContent =
                ev.relacion === "encadenado_desde_rc"
                    ? `↳ RC${idx} actúa ahora como EC${idx + 1} (encadenamiento respondiente)`
                    : `+ En paralelo / compuesto con EC${idx}`;
            box.appendChild(conector);
        }

        const paso = document.createElement("div");
        const esEncadenado = idx > 0 && ev.relacion === "encadenado_desde_rc";
        paso.className = `evocador-paso-visual ${esEncadenado ? "es-encadenado" : ""}`.trim();

        const meta = document.createElement("div");
        meta.style.fontSize = "0.78rem";
        meta.style.color = "#6B21A8";
        meta.style.fontWeight = "600";
        meta.textContent = `Paso ${idx + 1}: ${dicTipo[ev.tipo] || ev.tipo} | ${dicVal[ev.valencia] || ev.valencia}`;

        const lineaEc = document.createElement("p");
        lineaEc.textContent = `EC${idx + 1}/EI: ${ev.estimulo || "-"}`;

        const lineaRc = document.createElement("p");
        lineaRc.textContent = `-> RC${idx + 1}/RI: ${ev.respuesta || "-"}`;

        paso.append(meta, lineaEc, lineaRc);
        box.appendChild(paso);
    });

    return box;
}

function renderizarEvocadoresBorrador() {
    const contenedor = document.getElementById("lista-evocadores-borrador");
    if (!contenedor) return;
    contenedor.textContent = "";

    if (estadoAfc.evocadoresBorrador.length === 0) {
        return;
    }

    const dicTipo = estadoAfc.taxonomia?.tipos_evocador_clasico || {};
    const dicVal = estadoAfc.taxonomia?.valencias_evocador || {};

    estadoAfc.evocadoresBorrador.forEach((ev, idx) => {
        if (idx > 0) {
            const conector = document.createElement("div");
            conector.className = "evocador-conector";
            conector.textContent =
                ev.relacion === "encadenado_desde_rc"
                    ? `↳ Encadenado: la RC${idx} previa actúa como EC${idx + 1}`
                    : `+ En paralelo / compuesto (sumación o ambivalencia)`;
            contenedor.appendChild(conector);
        }

        const item = document.createElement("div");
        const esEncadenado = idx > 0 && ev.relacion === "encadenado_desde_rc";
        item.className = `evocador-borrador-item ${esEncadenado ? "es-encadenado" : ""}`.trim();

        const cab = document.createElement("div");
        cab.className = "instrumento-cabecera";

        const titulo = document.createElement("strong");
        titulo.style.color = "#6B21A8";
        titulo.textContent = `Evocador ${idx + 1} (${dicVal[ev.valencia] || ev.valencia})`;

        const btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-peligro";
        btnQuitar.style.padding = "2px 8px";
        btnQuitar.style.fontSize = "0.78rem";
        btnQuitar.textContent = "Quitar";
        btnQuitar.addEventListener("click", () => {
            estadoAfc.evocadoresBorrador.splice(idx, 1);
            renderizarEvocadoresBorrador();
        });

        cab.append(titulo, btnQuitar);

        const tipoTxt = document.createElement("p");
        tipoTxt.className = "texto-suave";
        tipoTxt.textContent = dicTipo[ev.tipo] || ev.tipo;

        const det = document.createElement("p");
        det.textContent = `EC/EI: ${ev.estimulo || "-"}  ->  RC/RI: ${ev.respuesta || "-"}`;

        item.append(cab, tipoTxt, det);
        contenedor.appendChild(item);
    });
}

function agregarEvocadorDesdeCampos({ silencioso = false } = {}) {
    const elRel = document.getElementById("cli-evoc-relacion");
    const elTipo = document.getElementById("cli-evoc-tipo");
    const elVal = document.getElementById("cli-evoc-valencia");
    const elEst = document.getElementById("cli-evoc-estimulo");
    const elResp = document.getElementById("cli-evoc-respuesta");
    const alerta = document.getElementById("alerta-form-afc");

    const estimulo = elEst?.value.trim() || "";
    const respuesta = elResp?.value.trim() || "";

    if (!estimulo && !respuesta) {
        if (!silencioso && alerta) {
            alerta.className = "alerta alerta-error";
            alerta.textContent = "Escribe al menos el Estímulo evocador (EC/EI) o la Respuesta evocada (RC/RI) antes de agregarlo.";
        }
        return false;
    }

    const relacionEfectiva =
        estadoAfc.evocadoresBorrador.length === 0 ? "inicial" : elRel?.value || "paralelo_simultaneo";

    estadoAfc.evocadoresBorrador.push({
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

    renderizarEvocadoresBorrador();
    return true;
}

function prepararEncadenamientoDesdeRc() {
    const elEst = document.getElementById("cli-evoc-estimulo");
    const elResp = document.getElementById("cli-evoc-respuesta");
    const elRel = document.getElementById("cli-evoc-relacion");
    const elTipo = document.getElementById("cli-evoc-tipo");
    const elVal = document.getElementById("cli-evoc-valencia");
    const alerta = document.getElementById("alerta-form-afc");

    if (elEst?.value.trim() || elResp?.value.trim()) {
        agregarEvocadorDesdeCampos({ silencioso: true });
    }

    if (estadoAfc.evocadoresBorrador.length === 0) {
        if (alerta) {
            alerta.className = "alerta alerta-error";
            alerta.textContent =
                "Primero escribe un estímulo evocador y su respuesta (p. ej., un recuerdo) para poder encadenarla como nuevo EC.";
        }
        return;
    }

    const ultimo = estadoAfc.evocadoresBorrador[estadoAfc.evocadoresBorrador.length - 1];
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
            "Listo: la RC anterior quedó cargada como nuevo EC. Ahora escribe la nueva respuesta evocada (RC) y agrégala.";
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

        if (esClinico && (esl.evocadores?.length || 0) > 1) {
            const hayCadenaClasica = esl.evocadores.some((ev, i) => i > 0 && ev.relacion === "encadenado_desde_rc");
            const badgeEvoc = document.createElement("span");
            badgeEvoc.className = "badge badge-func-clasico";
            badgeEvoc.textContent = hayCadenaClasica
                ? `Cadena evocadora (${esl.evocadores.length})`
                : `Múltiples evocadores (${esl.evocadores.length})`;
            acciones.appendChild(badgeEvoc);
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
                esl.puenteEd ? `Ed/Puente: ${esl.puenteEd}` : null,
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
                crearCajaClasica(esl.evocadores || []),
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
    const ultimaRc = ultimo.evocadores?.[ultimo.evocadores.length - 1]?.respuesta;
    const textoPuente = `Continuación del Eslabón ${activa.eslabones.length}: ${ultimo.consecuencia || ultimaRc || ultimo.conducta}`;

    if (estadoAfc.modoActivo === "aba_cuatro_terminos") {
        document.getElementById("aba-ant-desc").value = textoPuente;
    } else {
        document.getElementById("cli-evoc-estimulo").value = textoPuente;
        document.getElementById("cli-puente-ed").value =
            `Estímulo discriminativo derivado del Eslabón ${activa.eslabones.length}.`;
    }
}

function exportarSintesisTxt() {
    if (!estadoAfc.casoActivo) return;
    const cadenas = obtenerCadenasCasoActual();
    const lineas = [
        "SINTESIS DE ANALISIS FUNCIONAL DE LA CONDUCTA (AFC)",
        `Caso (seudonimizado): ${estadoAfc.casoActivo.codigo}`,
        `Fecha de exportacion: ${new Date().toISOString().split("T")[0]}`,
        "Aviso: Documento de apoyo clinico local; resguardar segun normativa de confidencialidad.",
        ""
    ];

    for (const cad of cadenas) {
        lineas.push(`=== ${cad.nombre} ===`);
        lineas.push(`Contexto: ${cad.contexto}`);
        if (cad.eslabones.length === 0) {
            lineas.push("  (Sin eslabones registrados)");
        }
        cad.eslabones.forEach((esl, i) => {
            const etiquetasFunc = esl.funciones.map((id) => obtenerInfoFuncion(id).etiqueta);
            lineas.push(`  Eslabon ${i + 1} [${esl.modo === "clinico_integrado" ? "Clinico Integrado" : "ABA 4 Terminos"}]`);
            if (esl.modo === "aba_cuatro_terminos") {
                lineas.push(`    OM: ${esl.omEfecto} / ${esl.omOrigen} - ${esl.omDesc || "-"}`);
                lineas.push(`    A (${esl.antTipo}): ${esl.antDesc || "-"}`);
                lineas.push(`    B (Conducta): ${esl.conducta} ${esl.parametros ? `(${esl.parametros})` : ""}`);
                lineas.push(`    C (Consecuencia): ${esl.consecuencia} [${esl.proceso}]`);
            } else {
                lineas.push(`    Disposicionales: Org=${esl.dispOrganismo || "-"} | Ent=${esl.dispEntorno || "-"}`);
                if (esl.evocadores && esl.evocadores.length > 0) {
                    lineas.push("    Secuencia Clasica:");
                    esl.evocadores.forEach((ev, idx) => {
                        const marcaRel =
                            idx === 0
                                ? "[Inicial]"
                                : ev.relacion === "encadenado_desde_rc"
                                ? "[Encadenado desde RC previa]"
                                : "[En paralelo]";
                        lineas.push(
                            `      ${idx + 1}. ${marcaRel} (${ev.tipo} | ${ev.valencia}) EC/EI: ${ev.estimulo || "-"} -> RC/RI: ${ev.respuesta || "-"}`
                        );
                    });
                } else {
                    lineas.push("    Secuencia Clasica: Sin componente clasico registrado");
                }
                lineas.push(`    Operante: Ed=${esl.puenteEd || "-"} | R=${esl.conducta || "-"}`);
                lineas.push(`    Consecuencias: Corto=${esl.consecuencia || "-"} [${esl.proceso}] | Largo=${esl.consLargo || "-"}`);
            }
            lineas.push(`    Funciones hipotetizadas: ${etiquetasFunc.join("; ")}`);
        });
        lineas.push("");
    }

    const blob = new Blob([lineas.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `AFC_${estadoAfc.casoActivo.codigo}.txt`;
    enlace.click();
    URL.revokeObjectURL(url);
}

export function sincronizarCasoAfc(casoActivo) {
    const cambioCaso = estadoAfc.casoActivo?.codigo !== casoActivo?.codigo;
    estadoAfc.casoActivo = casoActivo;
    if (cambioCaso) {
        estadoAfc.evocadoresBorrador = [];
        renderizarEvocadoresBorrador();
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

    document.getElementById("btn-agregar-evocador")?.addEventListener("click", () => {
        agregarEvocadorDesdeCampos({ silencioso: false });
    });

    document.getElementById("btn-encadenar-rc")?.addEventListener("click", prepararEncadenamientoDesdeRc);
    document.getElementById("btn-enlazar-anterior")?.addEventListener("click", enlazarDesdeUltimoEslabon);
    document.getElementById("btn-exportar-afc")?.addEventListener("click", exportarSintesisTxt);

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
                alerta.textContent = "En el modo ABA debes completar al menos la Conducta operacional (B) y la Consecuencia inmediata (C).";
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
                document.getElementById("cli-evoc-estimulo")?.value.trim() ||
                document.getElementById("cli-evoc-respuesta")?.value.trim()
            ) {
                agregarEvocadorDesdeCampos({ silencioso: true });
            }

            const evocadoresFinales = [...estadoAfc.evocadoresBorrador];
            const conducta = document.getElementById("cli-operante-r").value.trim();
            const consecuencia = document.getElementById("cli-cons-corto").value.trim();

            if (evocadoresFinales.length === 0 && !conducta) {
                alerta.className = "alerta alerta-error";
                alerta.textContent =
                    "En el modo Clínico Integrado debes registrar al menos un Estímulo/Respuesta evocada o una Conducta operante (R).";
                return;
            }

            const funcionesFinales = [...funcionesMarcadas];
            if (evocadoresFinales.length > 0 && !funcionesFinales.includes("funcion_evocadora_clasica")) {
                funcionesFinales.push("funcion_evocadora_clasica");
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
                evocadores: evocadoresFinales,
                puenteEd: document.getElementById("cli-puente-ed").value.trim(),
                conducta,
                consecuencia,
                proceso: document.getElementById("cli-proceso").value,
                consLargo: document.getElementById("cli-cons-largo").value.trim(),
                funciones: funcionesFinales
            };
        }

        activa.eslabones.push(nuevoEslabon);
        estadoAfc.evocadoresBorrador = [];
        renderizarEvocadoresBorrador();
        e.target.reset();
        alerta.className = "alerta alerta-exito";
        alerta.textContent = `Eslabón ${activa.eslabones.length} agregado a ${activa.nombre}.`;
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
        poblarSelect("cli-evoc-relacion", estadoAfc.taxonomia.relaciones_evocador);
        poblarSelect("cli-evoc-tipo", estadoAfc.taxonomia.tipos_evocador_clasico);
        poblarSelect("cli-evoc-valencia", estadoAfc.taxonomia.valencias_evocador);
        poblarSelect("cli-proceso", estadoAfc.taxonomia.procesos_consecuencia);

        renderizarChecklistFunciones();
        actualizarModoVisual("aba_cuatro_terminos");

        if (resumen) {
            resumen.className = "alerta alerta-exito";
            resumen.textContent = `Taxonomía AFC cargada (${estadoAfc.taxonomia.funciones_conducta.length} categorías funcionales, esquema v${estadoAfc.taxonomia.version_esquema}).`;
        }
    } catch (error) {
        if (resumen) {
            resumen.className = "alerta alerta-error";
            resumen.textContent = "No se pudo cargar data/afc_taxonomia.json. Verifica que el archivo exista y tenga sintaxis JSON válida.";
        }
        console.error(error);
    }
}