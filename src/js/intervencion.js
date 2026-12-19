import { obtenerResumenFuncionesCasoActivo } from "./afc.js";

const estadoMod4 = {
    catalogo: null,
    taxonomiaAfc: null,
    casoActivo: null,
    subtabActiva: "objetivos",
    modoObjetivo: "aba_tea",
    objetivosPorCaso: new Map(),
    tecnicasSeleccionadasPorCaso: new Map()
};

const AREAS_OBJETIVO = {
    aba_tea: [
        "Repertorios basicos precurrentes (atencion, imitacion, instrucciones)",
        "Habilidades comunicativas y operantes verbales",
        "Atencion conjunta e interaccion social",
        "Conductas desafiantes o interferentes (sustitucion funcional)",
        "Autonomia y conducta adaptativa",
        "Entrenamiento a cuidadores y generalizacion"
    ],
    clinico_general: [
        "Regulacion emocional y tolerancia al malestar",
        "Ansiedad, miedos condicionados y exposicion",
        "Estado de animo y activacion conductual",
        "Habilidades interpersonales y asertividad",
        "Flexibilidad psicologica y accion guiada por valores",
        "Habitos, funciones ejecutivas y rendimiento academico/laboral",
        "Modificacion de conducta en contexto familiar o escolar"
    ]
};

const OPERANTES_ABA = [
    "No aplica / repertorio general",
    "Atencion (contacto, fijacion y seguimiento visual)",
    "Imitacion motora (gruesa, fina o con objetos)",
    "Seguimiento de instrucciones verbales (1 o 2 pasos)",
    "Mando (peticion de objetos, acciones, ayuda o rechazo funcional)",
    "Tacto (rotulacion de estimulos presentes)",
    "Ecoica (imitacion vocal)",
    "Intraverbal (respuesta conversacional o tematica)",
    "Discriminacion receptiva (respuesta del oyente)",
    "Atencion conjunta (respuesta o inicio)",
    "Modalidad comunicativa alternativa (PECS / senas / CAA)",
    "Conducta funcionalmente equivalente (FCT / RDA / RDI)",
    "Generalizacion y entrenamiento a cuidadores"
];

const VERBOS_INOBSERVABLES = [
    "aprender",
    "comprender",
    "entender",
    "interiorizar",
    "asimilar",
    "concientizar",
    "tomar conciencia",
    "mejorar",
    "conocer",
    "saber",
    "madurar",
    "darse cuenta",
    "sentirse mejor"
];

function normalizarTexto(texto) {
    return String(texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

async function cargarJson(ruta) {
    const resp = await fetch(ruta, { cache: "no-store" });
    if (!resp.ok) {
        throw new Error(`Error HTTP ${resp.status} al cargar ${ruta}`);
    }
    return resp.json();
}

function obtenerObjetivosCasoActual() {
    if (!estadoMod4.casoActivo) return [];
    const codigo = estadoMod4.casoActivo.codigo;
    if (!estadoMod4.objetivosPorCaso.has(codigo)) {
        estadoMod4.objetivosPorCaso.set(codigo, []);
    }
    return estadoMod4.objetivosPorCaso.get(codigo);
}

function obtenerSetTecnicasCasoActual() {
    if (!estadoMod4.casoActivo) return new Set();
    const codigo = estadoMod4.casoActivo.codigo;
    if (!estadoMod4.tecnicasSeleccionadasPorCaso.has(codigo)) {
        estadoMod4.tecnicasSeleccionadasPorCaso.set(codigo, new Set());
    }
    return estadoMod4.tecnicasSeleccionadasPorCaso.get(codigo);
}

function cambiarSubtabMod4(subtab) {
    estadoMod4.subtabActiva = subtab;
    document.querySelectorAll(".btn-subtab-mod4").forEach((btn) => {
        btn.classList.toggle("activo", btn.dataset.subtab === subtab);
    });
    document.querySelectorAll(".subvista-mod4").forEach((sec) => {
        sec.classList.toggle("oculto", sec.id !== `subvista-mod4-${subtab}`);
    });
}

function actualizarModoObjetivo(nuevoModo) {
    estadoMod4.modoObjetivo = nuevoModo;

    document.querySelectorAll(".btn-modo-obj").forEach((btn) => {
        btn.classList.toggle("activo", btn.dataset.modoObj === nuevoModo);
    });

    const selectArea = document.getElementById("obj-area");
    const grupoOperante = document.getElementById("grupo-obj-operante");
    const notaModo = document.getElementById("nota-modo-objetivo");

    if (selectArea) {
        selectArea.textContent = "";
        for (const area of AREAS_OBJETIVO[nuevoModo] || []) {
            const opt = document.createElement("option");
            opt.value = area;
            opt.textContent = area;
            selectArea.appendChild(opt);
        }
    }

    if (grupoOperante) {
        grupoOperante.classList.toggle("oculto", nuevoModo !== "aba_tea");
    }

    if (notaModo) {
        notaModo.textContent =
            nuevoModo === "aba_tea"
                ? "Modo ABA y Conducta Verbal: redacta metas medibles en una sola frase (sujeto + conducta observable + condiciones + criterio cuantitativo) con justificacion funcional y operante verbal."
                : "Modo Clinico General (Froxan, TCC, ACT, DBT): formula objetivos generales y especificos operacionales para adultos, adolescentes o familia manteniendo conductas verificables y criterios claros.";
    }
}

function detectarVerbosAmbiguos(textoConducta) {
    const limpio = normalizarTexto(textoConducta);
    return VERBOS_INOBSERVABLES.filter((verbo) => {
        const regex = new RegExp(`\\b${verbo}\\b`, "i");
        return regex.test(limpio);
    });
}

function ensamblarFraseObjetivo({ sujeto, conducta, condiciones, criterio }) {
    const s = (sujeto || "").trim();
    const b = (conducta || "").trim().replace(/\.$/, "");
    const c = (condiciones || "").trim().replace(/\.$/, "");
    const k = (criterio || "").trim().replace(/\.$/, "");

    if (!s && !b && !c && !k) {
        return "Completa los cuatro componentes obligatorios para previsualizar el objetivo operacional en una sola frase.";
    }

    const partes = [];
    if (s) partes.push(s);
    if (b) partes.push(b);
    if (c) partes.push(c);
    const cuerpo = partes.join(" ");
    return k ? `${cuerpo}, ${k}.` : `${cuerpo}.`;
}

function actualizarPreviewObjetivo() {
    const preview = document.getElementById("preview-objetivo-mod4");
    const alertaVerbo = document.getElementById("alerta-verbo-obj");
    if (!preview) return;

    const sujeto = document.getElementById("obj-sujeto")?.value || "";
    const conducta = document.getElementById("obj-conducta")?.value || "";
    const condiciones = document.getElementById("obj-condiciones")?.value || "";
    const criterio = document.getElementById("obj-criterio")?.value || "";

    preview.textContent = ensamblarFraseObjetivo({ sujeto, conducta, condiciones, criterio });

    if (alertaVerbo) {
        const ambiguos = detectarVerbosAmbiguos(conducta);
        if (ambiguos.length > 0) {
            alertaVerbo.className = "alerta alerta-etica";
            alertaVerbo.textContent = `Alerta de operacionalizacion: se detectaron terminos poco observables (${ambiguos.join(", ")}). Conviene reemplazarlos por una accion medible (p. ej., senalar, entregar tarjeta, ejecutar respiracion pausada, verbalizar).`;
        } else {
            alertaVerbo.className = "oculto";
            alertaVerbo.textContent = "";
        }
    }
}

function actualizarDatalistObjetivosGenerales() {
    const datalist = document.getElementById("datalist-obj-generales");
    if (!datalist) return;
    datalist.textContent = "";

    const unicos = [...new Set(obtenerObjetivosCasoActual().map((o) => o.objetivoGeneral).filter(Boolean))];
    for (const og of unicos) {
        const opt = document.createElement("option");
        opt.value = og;
        datalist.appendChild(opt);
    }
}

function obtenerEtiquetaFuncion(idFuncion) {
    if (!idFuncion || idFuncion === "ninguna") return "Sin funcion vinculada";
    const encontrada = (estadoMod4.taxonomiaAfc?.funciones_conducta || []).find((f) => f.id === idFuncion);
    return encontrada ? encontrada.etiqueta : idFuncion;
}

function renderizarListaObjetivos() {
    const contenedor = document.getElementById("lista-objetivos-mod4");
    if (!contenedor) return;
    contenedor.textContent = "";

    const lista = obtenerObjetivosCasoActual();
    actualizarDatalistObjetivosGenerales();

    if (lista.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent =
            "Aun no hay objetivos registrados para este caso. Formula arriba tu primer objetivo general y especifico.";
        contenedor.appendChild(p);
        return;
    }

    // Agrupar por objetivo general
    const grupos = new Map();
    lista.forEach((obj, idx) => {
        const clave = obj.objetivoGeneral || "Objetivos especificos sin objetivo general asignado";
        if (!grupos.has(clave)) grupos.set(clave, []);
        grupos.get(clave).push({ ...obj, indiceGlobal: idx });
    });

    for (const [tituloGeneral, items] of grupos.entries()) {
        const bloque = document.createElement("div");
        bloque.className = "grupo-objetivo-general";

        const cabGrupo = document.createElement("div");
        cabGrupo.className = "cabecera-obj-general";

        const h4 = document.createElement("h4");
        h4.textContent = `Objetivo general: ${tituloGeneral}`;

        const badgeCant = document.createElement("span");
        badgeCant.className = "badge badge-nivel";
        badgeCant.textContent = `${items.length} especifico(s)`;

        cabGrupo.append(h4, badgeCant);
        bloque.appendChild(cabGrupo);

        for (const item of items) {
            const card = document.createElement("article");
            card.className = "objetivo-card";

            const top = document.createElement("div");
            top.className = "instrumento-cabecera";

            const badges = document.createElement("div");
            badges.className = "badges-grupo";

            const bModo = document.createElement("span");
            bModo.className = `badge ${item.modo === "aba_tea" ? "badge-enfoque-aba" : "badge-enfoque-tcc"}`;
            bModo.textContent = item.modo === "aba_tea" ? "ABA / Conducta Verbal" : "Clinico General";

            const bArea = document.createElement("span");
            bArea.className = "badge badge-nivel";
            bArea.textContent = item.area;

            const bEstado = document.createElement("span");
            bEstado.className = "badge badge-pendiente";
            bEstado.textContent = `Estado: ${item.estado}`;

            badges.append(bModo, bArea, bEstado);

            if (item.modo === "aba_tea" && item.operante && !item.operante.startsWith("No aplica")) {
                const bOp = document.createElement("span");
                bOp.className = "badge badge-func-clasico";
                bOp.textContent = item.operante;
                badges.appendChild(bOp);
            }

            if (item.funcionVinculada && item.funcionVinculada !== "ninguna") {
                const bFunc = document.createElement("span");
                bFunc.className = "badge badge-func-escape";
                bFunc.textContent = `AFC: ${obtenerEtiquetaFuncion(item.funcionVinculada)}`;
                badges.appendChild(bFunc);
            }

            const btnEliminar = document.createElement("button");
            btnEliminar.type = "button";
            btnEliminar.className = "btn-peligro";
            btnEliminar.style.padding = "4px 10px";
            btnEliminar.style.fontSize = "0.8rem";
            btnEliminar.textContent = "Eliminar";
            btnEliminar.addEventListener("click", () => {
                lista.splice(item.indiceGlobal, 1);
                renderizarListaObjetivos();
            });

            top.append(badges, btnEliminar);

            const frase = document.createElement("p");
            frase.className = "frase-objetivo-final";
            frase.textContent = `- ${item.fraseCompleta}`;

            const justif = document.createElement("p");
            justif.className = "justificacion-clinica";
            justif.style.marginBottom = "0";
            justif.innerHTML = "<strong>Justificacion clinica y conductual:</strong> ";
            justif.append(document.createTextNode(item.justificacion));

            card.append(top, frase, justif);
            bloque.appendChild(card);
        }

        contenedor.appendChild(bloque);
    }
}

function renderizarFiltrosTecnicas() {
    const contEnfoques = document.getElementById("filtro-tec-enfoques");
    const contFunciones = document.getElementById("filtro-tec-funciones");
    const selProposito = document.getElementById("filtro-tec-proposito");
    const selObjFuncion = document.getElementById("obj-funcion");

    if (contEnfoques && estadoMod4.catalogo?.enfoques) {
        contEnfoques.textContent = "";
        for (const [clave, info] of Object.entries(estadoMod4.catalogo.enfoques)) {
            const label = document.createElement("label");
            label.className = "check-item chip-filtro";

            const chk = document.createElement("input");
            chk.type = "checkbox";
            chk.name = "tec_enfoque";
            chk.value = clave;
            chk.checked = true;
            chk.addEventListener("change", renderizarTecnicasFiltradas);

            const span = document.createElement("span");
            span.textContent = info.etiqueta;

            label.append(chk, span);
            contEnfoques.appendChild(label);
        }
    }

    if (selProposito && estadoMod4.catalogo?.propositos) {
        selProposito.textContent = "";
        const optTodos = document.createElement("option");
        optTodos.value = "todos";
        optTodos.textContent = "Todos los propositos clinicos";
        selProposito.appendChild(optTodos);

        for (const [clave, texto] of Object.entries(estadoMod4.catalogo.propositos)) {
            const opt = document.createElement("option");
            opt.value = clave;
            opt.textContent = texto;
            selProposito.appendChild(opt);
        }
    }

    const listaFunciones = estadoMod4.taxonomiaAfc?.funciones_conducta || [];

    if (contFunciones) {
        contFunciones.textContent = "";
        for (const func of listaFunciones) {
            const label = document.createElement("label");
            label.className = "check-item chip-filtro";

            const chk = document.createElement("input");
            chk.type = "checkbox";
            chk.name = "tec_funcion";
            chk.value = func.id;
            chk.addEventListener("change", renderizarTecnicasFiltradas);

            const span = document.createElement("span");
            span.textContent = func.etiqueta;

            label.append(chk, span);
            contFunciones.appendChild(label);
        }
    }

    if (selObjFuncion) {
        selObjFuncion.textContent = "";
        const optBase = document.createElement("option");
        optBase.value = "ninguna";
        optBase.textContent = "Sin funcion especifica vinculada (objetivo general / adquisicion)";
        selObjFuncion.appendChild(optBase);

        for (const func of listaFunciones) {
            const opt = document.createElement("option");
            opt.value = func.id;
            opt.textContent = func.etiqueta;
            selObjFuncion.appendChild(opt);
        }
    }
}

function construirAlertasClinicasPorFuncion(funcionesMarcadas) {
    const alertas = [];
    const set = new Set(funcionesMarcadas);

    if (set.has("r_neg_escape_social") || set.has("r_neg_evitacion_social")) {
        alertas.push(
            "Funcion de escape o evitacion social seleccionada: evitar procedimientos de exclusion o tiempo fuera del aula/tarea, ya que refuerzan negativamente la conducta problema."
        );
    }
    if (set.has("funcion_elicitadora_clasica")) {
        alertas.push(
            "Componente clasico elicitador presente: priorizar tecnicas de exposicion/extincion respondiente, contracondicionamiento, EPR o regulacion (ACT/DBT) bloqueando respuestas de escape."
        );
    }
    if (set.size > 1) {
        alertas.push(
            `Perfil multifuncional activo (${set.size} funciones): se muestran las tecnicas ordenadas por mayor cobertura funcional; combina estrategias diferenciadas para cada funcion.`
        );
    }
    return alertas;
}

function actualizarContadorSeleccionadas() {
    const el = document.getElementById("contador-tec-seleccionadas");
    if (!el) return;
    const cantidad = obtenerSetTecnicasCasoActual().size;
    el.textContent = `${cantidad} tecnica(s) seleccionada(s) para plan de sesion`;
}

function renderizarTecnicasFiltradas() {
    const contenedor = document.getElementById("lista-tecnicas-mod4");
    const boxAlertas = document.getElementById("alertas-clinicas-tecnicas");
    if (!contenedor || !estadoMod4.catalogo) return;

    const enfoquesMarcados = new Set(
        Array.from(document.querySelectorAll('input[name="tec_enfoque"]:checked')).map((el) => el.value)
    );
    const funcionesMarcadas = Array.from(
        document.querySelectorAll('input[name="tec_funcion"]:checked')
    ).map((el) => el.value);
    const proposito = document.getElementById("filtro-tec-proposito")?.value || "todos";
    const termino = normalizarTexto(document.getElementById("filtro-tec-busqueda")?.value.trim());

    if (boxAlertas) {
        const alertas = construirAlertasClinicasPorFuncion(funcionesMarcadas);
        if (alertas.length > 0) {
            boxAlertas.className = "alerta alerta-etica";
            boxAlertas.textContent = alertas.join(" | ");
        } else {
            boxAlertas.className = "oculto";
            boxAlertas.textContent = "";
        }
    }

    const resultados = [];
    for (const tec of estadoMod4.catalogo.tecnicas || []) {
        if (!enfoquesMarcados.has(tec.enfoque)) continue;
        if (proposito !== "todos" && tec.proposito !== proposito) continue;

        if (termino) {
            const buscable = normalizarTexto(`${tec.nombre} ${tec.descripcion} ${tec.aplicacion_clave}`);
            if (!buscable.includes(termino)) continue;
        }

        const coincidenciasFunc = funcionesMarcadas.filter((f) =>
            (tec.funciones_indicadas || []).includes(f)
        );
        if (funcionesMarcadas.length > 0 && coincidenciasFunc.length === 0) continue;

        resultados.push({
            ...tec,
            coincidenciasFunc
        });
    }

    resultados.sort((a, b) => b.coincidenciasFunc.length - a.coincidenciasFunc.length);

    contenedor.textContent = "";
    actualizarContadorSeleccionadas();

    if (resultados.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "texto-suave";
        vacio.textContent =
            "Ninguna tecnica coincide con la combinacion actual de enfoques, funciones y busqueda. Activa mas enfoques o limpia algun filtro.";
        contenedor.appendChild(vacio);
        return;
    }

    const setSeleccionadas = obtenerSetTecnicasCasoActual();
    const dicEnfoques = estadoMod4.catalogo.enfoques || {};
    const dicPropositos = estadoMod4.catalogo.propositos || {};

    for (const tec of resultados) {
        const infoEnfoque = dicEnfoques[tec.enfoque] || {
            etiqueta: tec.enfoque,
            clase_badge: "badge-nivel"
        };
        const estaSeleccionada = setSeleccionadas.has(tec.id);

        const card = document.createElement("article");
        card.className = `tecnica-card ${estaSeleccionada ? "tecnica-seleccionada" : ""}`.trim();

        const cab = document.createElement("div");
        cab.className = "instrumento-cabecera";

        const titulo = document.createElement("h4");
        titulo.textContent = tec.nombre;

        const badges = document.createElement("div");
        badges.className = "badges-grupo";

        const bEnf = document.createElement("span");
        bEnf.className = `badge ${infoEnfoque.clase_badge}`;
        bEnf.textContent = infoEnfoque.etiqueta;

        const bProp = document.createElement("span");
        bProp.className = "badge badge-nivel";
        bProp.textContent = dicPropositos[tec.proposito] || tec.proposito;

        badges.append(bEnf, bProp);

        if (tec.coincidenciasFunc.length > 0) {
            const bMatch = document.createElement("span");
            bMatch.className = "badge badge-activo";
            bMatch.textContent = `Cubre ${tec.coincidenciasFunc.length}/${funcionesMarcadas.length} funcion(es)`;
            badges.appendChild(bMatch);
        }

        cab.append(titulo, badges);

        const desc = document.createElement("p");
        desc.style.margin = "8px 0 6px 0";
        desc.textContent = tec.descripcion;

        const aplic = document.createElement("p");
        aplic.className = "texto-suave";
        aplic.style.marginBottom = "8px";
        aplic.innerHTML = "<strong>Aplicacion clinica clave:</strong> ";
        aplic.append(document.createTextNode(tec.aplicacion_clave));

        const funcsBox = document.createElement("div");
        funcsBox.className = "badges-grupo";
        funcsBox.style.marginBottom = "8px";
        for (const idF of tec.funciones_indicadas || []) {
            const chip = document.createElement("span");
            const coincide = tec.coincidenciasFunc.includes(idF);
            chip.className = `badge ${coincide ? "badge-func-pos" : "badge-nivel"}`;
            chip.textContent = obtenerEtiquetaFuncion(idF);
            funcsBox.appendChild(chip);
        }

        const alerta = document.createElement("div");
        alerta.className = "alerta-tecnica-etica";
        alerta.innerHTML = "<strong>Consideracion etica / clinica:</strong> ";
        alerta.append(document.createTextNode(tec.alerta_etica));

        const pie = document.createElement("div");
        pie.className = "cabecera-seccion";
        pie.style.marginTop = "10px";
        pie.style.alignItems = "center";

        const ref = document.createElement("small");
        ref.className = "texto-suave";
        ref.textContent = `Ref.: ${tec.referencia_apa}`;

        const btnSel = document.createElement("button");
        btnSel.type = "button";
        btnSel.className = estaSeleccionada ? "btn-primario" : "btn-secundario";
        btnSel.style.padding = "6px 12px";
        btnSel.style.fontSize = "0.84rem";
        btnSel.textContent = estaSeleccionada
            ? "Seleccionada para sesion (quitar)"
            : "+ Seleccionar para plan de sesion";

        btnSel.addEventListener("click", () => {
            if (setSeleccionadas.has(tec.id)) {
                setSeleccionadas.delete(tec.id);
            } else {
                setSeleccionadas.add(tec.id);
            }
            renderizarTecnicasFiltradas();
        });

        pie.append(ref, btnSel);
        card.append(cab, desc, aplic, funcsBox, alerta, pie);
        contenedor.appendChild(card);
    }
}

function importarFuncionesDesdeAfc() {
    const estadoImp = document.getElementById("estado-importacion-afc");
    const resumen = obtenerResumenFuncionesCasoActivo();

    if (!resumen.codigoCaso || resumen.funciones.length === 0) {
        if (estadoImp) {
            estadoImp.className = "alerta alerta-etica";
            estadoImp.textContent =
                "No se encontraron funciones registradas en el Modulo 3 (AFC) para este caso. Puedes marcarlas manualmente abajo o registrar primero un eslabon en el AFC.";
        }
        return;
    }

    const idsImportados = new Set(resumen.funciones.map((f) => f.id));
    document.querySelectorAll('input[name="tec_funcion"]').forEach((chk) => {
        chk.checked = idsImportados.has(chk.value);
    });

    if (estadoImp) {
        estadoImp.className = "alerta alerta-exito";
        estadoImp.textContent =
            `Funciones importadas desde el AFC del caso ${resumen.codigoCaso} (${resumen.totalEslabones} eslabon/es): ` +
            resumen.funciones.map((f) => `${f.etiqueta} (${f.cantidad})`).join("; ");
    }

    renderizarTecnicasFiltradas();
}

export function sincronizarCasoModulo4(casoActivo) {
    estadoMod4.casoActivo = casoActivo;
    const bloqueo = document.getElementById("bloqueo-mod4");
    const panel = document.getElementById("panel-mod4");
    if (!bloqueo || !panel) return;

    if (!casoActivo) {
        bloqueo.classList.remove("oculto");
        panel.classList.add("oculto");
        return;
    }

    bloqueo.classList.add("oculto");
    panel.classList.remove("oculto");

    const inputSujeto = document.getElementById("obj-sujeto");
    if (inputSujeto && !inputSujeto.value.trim()) {
        inputSujeto.value = `El evaluado (${casoActivo.codigo})`;
    }

    actualizarPreviewObjetivo();
    renderizarListaObjetivos();
    renderizarTecnicasFiltradas();
}

export async function inicializarModulo4({ irAInicio }) {
    document.getElementById("btn-ir-inicio-mod4")?.addEventListener("click", irAInicio);

    document.querySelectorAll(".btn-subtab-mod4").forEach((btn) => {
        btn.addEventListener("click", () => cambiarSubtabMod4(btn.dataset.subtab));
    });

    document.querySelectorAll(".btn-modo-obj").forEach((btn) => {
        btn.addEventListener("click", () => actualizarModoObjetivo(btn.dataset.modoObj));
    });

    const selectOperante = document.getElementById("obj-operante");
    if (selectOperante) {
        selectOperante.textContent = "";
        for (const op of OPERANTES_ABA) {
            const opt = document.createElement("option");
            opt.value = op;
            opt.textContent = op;
            selectOperante.appendChild(opt);
        }
    }

    ["obj-sujeto", "obj-conducta", "obj-condiciones", "obj-criterio"].forEach((id) => {
        document.getElementById(id)?.addEventListener("input", actualizarPreviewObjetivo);
    });

    document.getElementById("form-objetivo-mod4")?.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!estadoMod4.casoActivo) return;

        const alerta = document.getElementById("alerta-form-obj");
        const objetivoGeneral = document.getElementById("obj-general").value.trim();
        const area = document.getElementById("obj-area").value;
        const operante = document.getElementById("obj-operante").value;
        const funcionVinculada = document.getElementById("obj-funcion").value;
        const sujeto = document.getElementById("obj-sujeto").value.trim();
        const conducta = document.getElementById("obj-conducta").value.trim();
        const condiciones = document.getElementById("obj-condiciones").value.trim();
        const criterio = document.getElementById("obj-criterio").value.trim();
        const justificacion = document.getElementById("obj-justificacion").value.trim();

        if (!objetivoGeneral || !sujeto || !conducta || !condiciones || !criterio || !justificacion) {
            alerta.className = "alerta alerta-error";
            alerta.textContent =
                "Completa el Objetivo General, los cuatro componentes del Objetivo Especifico (sujeto, conducta, condiciones y criterio cuantitativo) y la justificacion clinica.";
            return;
        }

        const lista = obtenerObjetivosCasoActual();
        lista.push({
            id: `obj-${Date.now()}`,
            modo: estadoMod4.modoObjetivo,
            area,
            operante: estadoMod4.modoObjetivo === "aba_tea" ? operante : "",
            objetivoGeneral,
            funcionVinculada,
            sujeto,
            conducta,
            condiciones,
            criterio,
            fraseCompleta: ensamblarFraseObjetivo({ sujeto, conducta, condiciones, criterio }),
            justificacion,
            estado: "Inicio"
        });

        document.getElementById("obj-conducta").value = "";
        document.getElementById("obj-condiciones").value = "";
        document.getElementById("obj-criterio").value = "";
        document.getElementById("obj-justificacion").value = "";

        alerta.className = "alerta alerta-exito";
        alerta.textContent = "Objetivo operacional guardado en el plan del caso (el objetivo general se mantuvo para que puedas anadir mas objetivos especificos si lo deseas).";

        actualizarPreviewObjetivo();
        renderizarListaObjetivos();
    });

    document.getElementById("btn-importar-afc-mod4")?.addEventListener("click", importarFuncionesDesdeAfc);
    document.getElementById("btn-limpiar-filtros-tec")?.addEventListener("click", () => {
        document.querySelectorAll('input[name="tec_enfoque"]').forEach((chk) => (chk.checked = true));
        document.querySelectorAll('input[name="tec_funcion"]').forEach((chk) => (chk.checked = false));
        const selProp = document.getElementById("filtro-tec-proposito");
        const inpBusq = document.getElementById("filtro-tec-busqueda");
        const estImp = document.getElementById("estado-importacion-afc");
        if (selProp) selProp.value = "todos";
        if (inpBusq) inpBusq.value = "";
        if (estImp) estImp.className = "oculto";
        renderizarTecnicasFiltradas();
    });

    document.getElementById("filtro-tec-proposito")?.addEventListener("change", renderizarTecnicasFiltradas);
    document.getElementById("filtro-tec-busqueda")?.addEventListener("input", renderizarTecnicasFiltradas);

    const resumen = document.getElementById("resumen-catalogo-mod4");
    try {
        const [catalogo, taxonomiaAfc] = await Promise.all([
            cargarJson("../data/tecnicas_conductuales.json"),
            cargarJson("../data/afc_taxonomia.json")
        ]);
        estadoMod4.catalogo = catalogo;
        estadoMod4.taxonomiaAfc = taxonomiaAfc;

        actualizarModoObjetivo("aba_tea");
        renderizarFiltrosTecnicas();
        cambiarSubtabMod4("objetivos");
        renderizarTecnicasFiltradas();

        if (resumen) {
            resumen.className = "alerta alerta-exito";
            resumen.textContent = `Modulo 4 listo: ${catalogo.tecnicas.length} tecnicas cargadas en ${Object.keys(catalogo.enfoques).length} enfoques (ABA, Froxan, TCC, ACT y DBT; esquema v${catalogo.version_esquema}).`;
        }
    } catch (error) {
        if (resumen) {
            resumen.className = "alerta alerta-error";
            resumen.textContent =
                "No se pudo cargar data/tecnicas_conductuales.json. Verifica que el archivo exista y tenga sintaxis JSON valida.";
        }
        console.error(error);
    }
}