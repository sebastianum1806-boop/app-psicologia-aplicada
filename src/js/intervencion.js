import { obtenerResumenFuncionesCasoActivo } from "./afc.js";
import {
    exportarGuionSesionPdf,
    exportarPlanIntervencionPdf,
    exportarSeguimientoPdf,
    generarSvgGraficoProgreso
} from "./exportar_mod4_pdf.js";

const PREFIJO_STORAGE = "psico_app_mod4_caso_v1_";

const estadoMod4 = {
    catalogo: null,
    taxonomiaAfc: null,
    casoActivo: null,
    subtabActiva: "objetivos",
    modoObjetivo: "aba_tea",
    expedientes: new Map(),
    sesionActivaId: null,
    objetivoSeguimientoId: null,
    ensayosBorrador: [],
    pasosTaBorrador: [],
    ultimoObjModoSincronizado: null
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

const CATALOGO_AYUDAS = {
    "1": { etiqueta: "Independiente", categoria: "independiente", peso: 0, clase: "btn-ens-1" },
    Ep: { etiqueta: "Estímulo: Posición", categoria: "estimulo", peso: 1, clase: "btn-ens-estimulo" },
    Em: { etiqueta: "Estímulo: Movimiento", categoria: "estimulo", peso: 1, clase: "btn-ens-estimulo" },
    Er: { etiqueta: "Estímulo: Redundancia", categoria: "estimulo", peso: 1, clase: "btn-ens-estimulo" },
    At: { etiqueta: "Respuesta: Textual", categoria: "respuesta", peso: 1, clase: "btn-ens-resp-baja" },
    Ag: { etiqueta: "Respuesta: Gestual", categoria: "respuesta", peso: 2, clase: "btn-ens-resp-baja" },
    Ivp: { etiqueta: "Respuesta: Verbal parcial", categoria: "respuesta", peso: 3, clase: "btn-ens-resp-media" },
    Mod: { etiqueta: "Respuesta: Modelado", categoria: "respuesta", peso: 3, clase: "btn-ens-resp-media" },
    Ivt: { etiqueta: "Respuesta: Verbal total", categoria: "respuesta", peso: 4, clase: "btn-ens-resp-media" },
    Ifp: { etiqueta: "Respuesta: Física parcial", categoria: "respuesta", peso: 5, clase: "btn-ens-resp-alta" },
    Ift: { etiqueta: "Respuesta: Física total", categoria: "respuesta", peso: 6, clase: "btn-ens-resp-alta" },
    // Compatibilidad retroactiva con sesiones previas guardadas en localStorage
    Av: { etiqueta: "Ayuda visual (previa)", categoria: "estimulo", peso: 1, clase: "btn-ens-estimulo" },
    Iv: { etiqueta: "Ayuda verbal (previa)", categoria: "respuesta", peso: 4, clase: "btn-ens-resp-media" },
    If: { etiqueta: "Instigación física (previa)", categoria: "respuesta", peso: 6, clase: "btn-ens-resp-alta" },
    Ad: { etiqueta: "Completado por adulto / fuera de foco actual", categoria: "adulto", peso: null, clase: "btn-ens-adulto" },
    X: { etiqueta: "Error", categoria: "error", peso: null, clase: "btn-ens-err" },
    "0": { etiqueta: "No respuesta", categoria: "error", peso: null, clase: "btn-ens-err" }
};

function esCodigoAyuda(cod) {
    const info = CATALOGO_AYUDAS[cod];
    return Boolean(info && (info.categoria === "estimulo" || info.categoria === "respuesta"));
}
const ETIQUETAS_FASE = {
    linea_base: "Línea base",
    intervencion: "Intervención",
    mantenimiento: "Mantenimiento / Generalización"
};

function normalizarTexto(texto) {
    return String(texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function fechaHoyIso() {
    return new Date().toISOString().split("T")[0];
}

async function cargarJson(ruta) {
    const resp = await fetch(ruta, { cache: "no-store" });
    if (!resp.ok) {
        throw new Error(`Error HTTP ${resp.status} al cargar ${ruta}`);
    }
    return resp.json();
}

function crearExpedienteVacio() {
    return {
        objetivos: [],
        tecnicasSeleccionadas: new Set(),
        sesiones: [],
        registrosSeguimiento: []
    };
}

function claveStorageCaso(codigo) {
    return `${PREFIJO_STORAGE}${codigo}`;
}

function cargarExpedienteLocal(codigo) {
    try {
        const crudo = localStorage.getItem(claveStorageCaso(codigo));
        if (!crudo) return crearExpedienteVacio();
        const parsed = JSON.parse(crudo);
        return {
            objetivos: Array.isArray(parsed.objetivos) ? parsed.objetivos : [],
            tecnicasSeleccionadas: new Set(Array.isArray(parsed.tecnicasSeleccionadas) ? parsed.tecnicasSeleccionadas : []),
            sesiones: Array.isArray(parsed.sesiones) ? parsed.sesiones : [],
            registrosSeguimiento: Array.isArray(parsed.registrosSeguimiento) ? parsed.registrosSeguimiento : []
        };
    } catch {
        return crearExpedienteVacio();
    }
}

function guardarExpedienteLocal() {
    if (!estadoMod4.casoActivo) return;
    const codigo = estadoMod4.casoActivo.codigo;
    const exp = obtenerExpedienteActual();
    const payload = {
        version: "1.0.0",
        codigoCaso: codigo,
        actualizadoEn: new Date().toISOString(),
        objetivos: exp.objetivos,
        tecnicasSeleccionadas: Array.from(exp.tecnicasSeleccionadas),
        sesiones: exp.sesiones,
        registrosSeguimiento: exp.registrosSeguimiento
    };
    try {
        localStorage.setItem(claveStorageCaso(codigo), JSON.stringify(payload));
        const badge = document.getElementById("badge-autoguardado-mod4");
        if (badge) {
            const hora = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            badge.textContent = `Guardado local (${hora})`;
        }
    } catch (err) {
        console.error("No se pudo guardar en localStorage:", err);
    }
}

function obtenerExpedienteActual() {
    if (!estadoMod4.casoActivo) return crearExpedienteVacio();
    const codigo = estadoMod4.casoActivo.codigo;
    if (!estadoMod4.expedientes.has(codigo)) {
        estadoMod4.expedientes.set(codigo, cargarExpedienteLocal(codigo));
    }
    return estadoMod4.expedientes.get(codigo);
}

function obtenerObjetivosCasoActual() {
    return obtenerExpedienteActual().objetivos;
}

function obtenerSetTecnicasCasoActual() {
    return obtenerExpedienteActual().tecnicasSeleccionadas;
}

function obtenerSesionesCasoActual() {
    return obtenerExpedienteActual().sesiones;
}

function obtenerRegistrosCasoActual() {
    return obtenerExpedienteActual().registrosSeguimiento;
}

function obtenerTecnicasSeleccionadasObjetos() {
    const setIds = obtenerSetTecnicasCasoActual();
    return (estadoMod4.catalogo?.tecnicas || []).filter((t) => setIds.has(t.id));
}

function mostrarEstadoRespaldo(clase, mensaje) {
    const box = document.getElementById("estado-respaldo-mod4");
    if (!box) return;
    box.className = `alerta ${clase}`;
    box.textContent = mensaje;
}

function exportarRespaldoJson() {
    if (!estadoMod4.casoActivo) return;
    const exp = obtenerExpedienteActual();
    const payload = {
        version: "1.0.0",
        modulo: "modulo_4_intervencion_seguimiento",
        codigoCaso: estadoMod4.casoActivo.codigo,
        fechaExportacion: new Date().toISOString(),
        objetivos: exp.objetivos,
        tecnicasSeleccionadas: Array.from(exp.tecnicasSeleccionadas),
        sesiones: exp.sesiones,
        registrosSeguimiento: exp.registrosSeguimiento
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Respaldo_Mod4_${estadoMod4.casoActivo.codigo}_${fechaHoyIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    mostrarEstadoRespaldo("alerta-exito", `Respaldo local descargado para el caso ${estadoMod4.casoActivo.codigo}.`);
}

function importarRespaldoJson(archivo) {
    if (!archivo || !estadoMod4.casoActivo) return;
    const lector = new FileReader();
    lector.onload = () => {
        try {
            const datos = JSON.parse(String(lector.result || "{}"));
            if (!Array.isArray(datos.objetivos) && !Array.isArray(datos.sesiones)) {
                throw new Error("El archivo no contiene listas válidas de objetivos o sesiones.");
            }
            const nuevoExp = {
                objetivos: Array.isArray(datos.objetivos) ? datos.objetivos : [],
                tecnicasSeleccionadas: new Set(Array.isArray(datos.tecnicasSeleccionadas) ? datos.tecnicasSeleccionadas : []),
                sesiones: Array.isArray(datos.sesiones) ? datos.sesiones : [],
                registrosSeguimiento: Array.isArray(datos.registrosSeguimiento) ? datos.registrosSeguimiento : []
            };
            estadoMod4.expedientes.set(estadoMod4.casoActivo.codigo, nuevoExp);
            estadoMod4.sesionActivaId = nuevoExp.sesiones[0]?.id || null;
            estadoMod4.objetivoSeguimientoId = nuevoExp.objetivos[0]?.id || null;
            guardarExpedienteLocal();
            renderizarTodoModulo4();
            mostrarEstadoRespaldo(
                "alerta-exito",
                `Respaldo cargado: ${nuevoExp.objetivos.length} objetivo(s), ${nuevoExp.sesiones.length} sesión(es) y ${nuevoExp.registrosSeguimiento.length} registro(s) de seguimiento.`
            );
        } catch (err) {
            mostrarEstadoRespaldo("alerta-error", `Error al importar respaldo JSON: ${err.message}`);
        }
    };
    lector.readAsText(archivo);
}

function cambiarSubtabMod4(subtab) {
    estadoMod4.subtabActiva = subtab;
    document.querySelectorAll(".btn-subtab-mod4").forEach((btn) => {
        btn.classList.toggle("activo", btn.dataset.subtab === subtab);
    });
    document.querySelectorAll(".subvista-mod4").forEach((sec) => {
        sec.classList.toggle("oculto", sec.id !== `subvista-mod4-${subtab}`);
    });
    if (subtab === "sesiones") renderizarSubvistaSesiones();
    if (subtab === "seguimiento") renderizarSubvistaSeguimiento();
}

// =========================================================================
// SUBVISTA 1: OBJETIVOS OPERACIONALES
// =========================================================================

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
    return VERBOS_INOBSERVABLES.filter((verbo) => new RegExp(`\\b${verbo}\\b`, "i").test(limpio));
}

function ensamblarFraseObjetivo({ sujeto, conducta, condiciones, criterio }) {
    const s = (sujeto || "").trim();
    const b = (conducta || "").trim().replace(/\.$/, "");
    const c = (condiciones || "").trim().replace(/\.$/, "");
    const k = (criterio || "").trim().replace(/\.$/, "");

    if (!s && !b && !c && !k) {
        return "Completa los cuatro componentes obligatorios para previsualizar el objetivo operacional en una sola frase.";
    }
    const cuerpo = [s, b, c].filter(Boolean).join(" ");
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
            alertaVerbo.textContent = `Alerta de operacionalizacion: se detectaron terminos poco observables (${ambiguos.join(", ")}). Reemplazalos por una accion medible (p. ej., senalar, entregar tarjeta, ejecutar respiracion pausada, verbalizar).`;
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
        p.textContent = "Aun no hay objetivos registrados para este caso. Formula arriba tu primer objetivo general y especifico.";
        contenedor.appendChild(p);
        return;
    }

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
            bEstado.className = `estado-pill-ui estado-ui-${item.estado}`;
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
                guardarExpedienteLocal();
                renderizarTodoModulo4();
            });

            top.append(badges, btnEliminar);

            const frase = document.createElement("p");
            frase.className = "frase-objetivo-final";
            frase.textContent = `- ${item.fraseCompleta}`;

            const metaUmbral = document.createElement("p");
            metaUmbral.className = "texto-suave";
            metaUmbral.style.marginBottom = "6px";
            metaUmbral.textContent = `Criterio automático de seguimiento: ${formatearCriterioObjetivo(item)}.`;
            card.append(top, frase, metaUmbral);

            if (item.pasosCadena && item.pasosCadena.length > 0) {
                const detTa = document.createElement("details");
                detTa.className = "detalles-pasos-ta";
                const sumTa = document.createElement("summary");
                sumTa.textContent = `Ver Análisis de Tareas (${item.pasosCadena.length} pasos – ${item.tipoEncadenamiento || "Encadenamiento"})`;
                const olTa = document.createElement("ol");
                for (const pasoTxt of item.pasosCadena) {
                    const li = document.createElement("li");
                    li.textContent = pasoTxt;
                    olTa.appendChild(li);
                }
                detTa.append(sumTa, olTa);
                card.appendChild(detTa);
            }

            const justif = document.createElement("p");
            justif.className = "justificacion-clinica";
            justif.style.marginBottom = "0";
            const strongJust = document.createElement("strong");
            strongJust.textContent = "Justificacion clinica y conductual: ";
            justif.append(strongJust, document.createTextNode(item.justificacion));

            card.append(justif);
            bloque.appendChild(card);
        }

        contenedor.appendChild(bloque);
    }
}

// =========================================================================
// SUBVISTA 2: RECOMENDADOR DE TECNICAS MULTI-ENFOQUE
// =========================================================================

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
            `Perfil multifuncional activo (${set.size} funciones): tecnicas ordenadas por mayor cobertura funcional; combina estrategias diferenciadas para cada funcion.`
        );
    }
    return alertas;
}

function actualizarContadorSeleccionadas() {
    const el = document.getElementById("contador-tec-seleccionadas");
    if (!el) return;
    el.textContent = `${obtenerSetTecnicasCasoActual().size} tecnica(s) seleccionada(s) para plan de sesion`;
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

    const contraindicadasGlobales = [];
    const resultados = [];

    for (const tec of estadoMod4.catalogo.tecnicas || []) {
        const contraindicacionesActivas = funcionesMarcadas.filter((f) =>
            (tec.funciones_contraindicadas || []).includes(f)
        );

        if (contraindicacionesActivas.length > 0 && enfoquesMarcados.has(tec.enfoque)) {
            contraindicadasGlobales.push(tec.nombre);
        }

        if (!enfoquesMarcados.has(tec.enfoque)) continue;
        if (proposito !== "todos" && tec.proposito !== proposito) continue;

        if (termino) {
            const buscable = normalizarTexto(
                `${tec.nombre} ${tec.descripcion} ${tec.aplicacion_clave} ${tec.motivo_contraindicacion || ""}`
            );
            if (!buscable.includes(termino)) continue;
        }

        const coincidenciasFunc = funcionesMarcadas.filter((f) =>
            (tec.funciones_indicadas || []).includes(f)
        );
        if (funcionesMarcadas.length > 0 && coincidenciasFunc.length === 0) continue;

        resultados.push({
            ...tec,
            coincidenciasFunc,
            contraindicacionesActivas
        });
    }

    if (boxAlertas) {
        const alertas = construirAlertasClinicasPorFuncion(funcionesMarcadas);
        if (contraindicadasGlobales.length > 0) {
            alertas.push(
                `Contraindicaciones funcionales detectadas para el perfil activo (evitar o revisar con extrema cautela): ${contraindicadasGlobales.join("; ")}.`
            );
        }
        if (alertas.length > 0) {
            boxAlertas.className = contraindicadasGlobales.length > 0 ? "alerta alerta-error" : "alerta alerta-etica";
            boxAlertas.textContent = alertas.join(" | ");
        } else {
            boxAlertas.className = "oculto";
            boxAlertas.textContent = "";
        }
    }

    // Ordenar: primero las tecnicas sin contraindicacion activa y con mayor cobertura funcional
    resultados.sort((a, b) => {
        const aContra = a.contraindicacionesActivas.length > 0 ? 1 : 0;
        const bContra = b.contraindicacionesActivas.length > 0 ? 1 : 0;
        if (aContra !== bContra) return aContra - bContra;
        return b.coincidenciasFunc.length - a.coincidenciasFunc.length;
    });

    contenedor.textContent = "";
    actualizarContadorSeleccionadas();

    if (resultados.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "texto-suave";
        vacio.textContent = "Ninguna tecnica coincide con la combinacion actual de enfoques, funciones y busqueda.";
        contenedor.appendChild(vacio);
        return;
    }

    const setSeleccionadas = obtenerSetTecnicasCasoActual();
    const dicEnfoques = estadoMod4.catalogo.enfoques || {};
    const dicPropositos = estadoMod4.catalogo.propositos || {};

    for (const tec of resultados) {
        const infoEnfoque = dicEnfoques[tec.enfoque] || { etiqueta: tec.enfoque, clase_badge: "badge-nivel" };
        const estaSeleccionada = setSeleccionadas.has(tec.id);
        const tieneConflictoActivo = tec.contraindicacionesActivas.length > 0;

        const card = document.createElement("article");
        card.className = `tecnica-card ${estaSeleccionada ? "tecnica-seleccionada" : ""} ${tieneConflictoActivo ? "tecnica-contraindicada" : ""}`.trim();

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

        if (tieneConflictoActivo) {
            const bContra = document.createElement("span");
            bContra.className = "badge badge-contraindicada";
            bContra.textContent = `Contraindicada para ${tec.contraindicacionesActivas.length} funcion(es) activa(s)`;
            badges.appendChild(bContra);
        }

        cab.append(titulo, badges);

        const desc = document.createElement("p");
        desc.style.margin = "8px 0 6px 0";
        desc.textContent = tec.descripcion;

        const aplic = document.createElement("p");
        aplic.className = "texto-suave";
        aplic.style.marginBottom = "8px";
        const strongAp = document.createElement("strong");
        strongAp.textContent = "Aplicacion clinica clave: ";
        aplic.append(strongAp, document.createTextNode(tec.aplicacion_clave));

        const funcsBox = document.createElement("div");
        funcsBox.className = "badges-grupo";
        funcsBox.style.marginBottom = "8px";
        for (const idF of tec.funciones_indicadas || []) {
            const chip = document.createElement("span");
            chip.className = `badge ${tec.coincidenciasFunc.includes(idF) ? "badge-func-pos" : "badge-nivel"}`;
            chip.textContent = obtenerEtiquetaFuncion(idF);
            funcsBox.appendChild(chip);
        }

        card.append(cab, desc, aplic, funcsBox);

        if ((tec.funciones_contraindicadas || []).length > 0 && tec.motivo_contraindicacion) {
            const boxContra = document.createElement("div");
            boxContra.className = "alerta-contraindicacion";
            const etiquetasContra = tec.funciones_contraindicadas.map((idF) => obtenerEtiquetaFuncion(idF)).join("; ");
            const strongC = document.createElement("strong");
            strongC.textContent = tieneConflictoActivo
                ? "CONTRAINDICACION ACTIVA PARA ESTE CASO: "
                : `Contraindicada en (${etiquetasContra}): `;
            boxContra.append(strongC, document.createTextNode(tec.motivo_contraindicacion));
            card.appendChild(boxContra);
        }

        const alerta = document.createElement("div");
        alerta.className = "alerta-tecnica-etica";
        const strongEt = document.createElement("strong");
        strongEt.textContent = "Consideracion etica / clinica: ";
        alerta.append(strongEt, document.createTextNode(tec.alerta_etica));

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
            guardarExpedienteLocal();
            renderizarTecnicasFiltradas();
        });

        pie.append(ref, btnSel);
        card.append(alerta, pie);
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
                "No se encontraron funciones registradas en el Modulo 3 (AFC) para este caso. Puedes marcarlas manualmente o registrar un eslabon en el AFC.";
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

// =========================================================================
// SUBVISTA 3: PLANIFICADOR DE SESIONES
// =========================================================================

function obtenerSesionActiva() {
    const sesiones = obtenerSesionesCasoActual();
    if (sesiones.length === 0) {
        estadoMod4.sesionActivaId = null;
        return null;
    }
    if (!sesiones.some((s) => s.id === estadoMod4.sesionActivaId)) {
        estadoMod4.sesionActivaId = sesiones[0].id;
    }
    return sesiones.find((s) => s.id === estadoMod4.sesionActivaId) || null;
}

function renderizarChecksObjetivosParaSesion() {
    const cont = document.getElementById("ses-objetivos-checks");
    if (!cont) return;
    cont.textContent = "";

    const objetivos = obtenerObjetivosCasoActual();
    if (objetivos.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent = "Aún no creas objetivos en la pestaña 1 (puedes crear sesiones igual y vincularlos luego).";
        cont.appendChild(p);
        return;
    }

    for (const obj of objetivos) {
        const label = document.createElement("label");
        label.className = "check-item chip-filtro";

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.name = "ses_obj";
        chk.value = obj.id;

        const span = document.createElement("span");
        span.textContent = `${obj.area}: ${obj.conducta}`;

        label.append(chk, span);
        cont.appendChild(label);
    }
}

function renderizarChecksTecnicasParaBloque() {
    const cont = document.getElementById("blq-tecnicas-checks");
    if (!cont) return;
    cont.textContent = "";

    const tecs = obtenerTecnicasSeleccionadasObjetos();
    if (tecs.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent = "No has marcado técnicas en el Recomendador (pestaña 2); puedes escribirlas abajo en el campo complementario.";
        cont.appendChild(p);
        return;
    }

    for (const tec of tecs) {
        const label = document.createElement("label");
        label.className = "check-item chip-filtro";

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.name = "blq_tec";
        chk.value = tec.nombre;

        const span = document.createElement("span");
        span.textContent = tec.nombre;

        label.append(chk, span);
        cont.appendChild(label);
    }
}

function crearCajaMiniAbc(titulo, texto) {
    const div = document.createElement("div");
    div.className = "termino-box";
    const strong = document.createElement("strong");
    strong.textContent = titulo;
    const p = document.createElement("p");
    p.textContent = texto || "No especificado";
    div.append(strong, p);
    return div;
}

function renderizarSubvistaSesiones() {
    renderizarChecksObjetivosParaSesion();
    renderizarChecksTecnicasParaBloque();

    const contTabs = document.getElementById("lista-tabs-sesiones");
    const panelActiva = document.getElementById("panel-sesion-activa");
    if (!contTabs || !panelActiva) return;

    const sesiones = obtenerSesionesCasoActual();
    const activa = obtenerSesionActiva();
    contTabs.textContent = "";

    for (const ses of sesiones) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tab-cadena ${ses.id === estadoMod4.sesionActivaId ? "activa" : ""}`;
        btn.textContent = `${ses.titulo} (${ses.bloques.length} blq.)`;
        btn.addEventListener("click", () => {
            estadoMod4.sesionActivaId = ses.id;
            renderizarSubvistaSesiones();
        });
        contTabs.appendChild(btn);
    }

    if (!activa) {
        panelActiva.classList.add("oculto");
        return;
    }

    panelActiva.classList.remove("oculto");
    const totalMin = activa.bloques.reduce((acc, b) => acc + (Number(b.duracion) || 0), 0);
    const metaMin = Number(activa.duracionMeta) || 45;

    document.getElementById("titulo-sesion-activa").textContent = activa.titulo;
    document.getElementById("meta-sesion-activa").textContent =
        `Fecha: ${activa.fecha || "Sin fecha"} | Enfoque: ${activa.enfoque} | Objetivos vinculados: ${(activa.objetivosIds || []).length}`;

    const badgeTiempo = document.getElementById("resumen-tiempo-sesion");
    badgeTiempo.textContent = `Tiempo: ${totalMin} / ${metaMin} min`;
    badgeTiempo.className = totalMin > metaMin ? "badge badge-pendiente" : "badge badge-activo";

    const contBloques = document.getElementById("lista-bloques-sesion");
    contBloques.textContent = "";

    if (activa.bloques.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent = "Aún no hay bloques de actividad en esta sesión. Agrega el primer bloque en el formulario superior.";
        contBloques.appendChild(p);
        return;
    }

    activa.bloques.forEach((blq, idx) => {
        const card = document.createElement("article");
        card.className = "bloque-sesion-card";

        const cab = document.createElement("div");
        cab.className = "instrumento-cabecera";

        const tit = document.createElement("h4");
        tit.textContent = `Bloque ${idx + 1}: ${blq.actividad} (${blq.duracion} min)`;

        const btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-peligro";
        btnQuitar.style.padding = "4px 10px";
        btnQuitar.style.fontSize = "0.8rem";
        btnQuitar.textContent = "Quitar";
        btnQuitar.addEventListener("click", () => {
            activa.bloques.splice(idx, 1);
            guardarExpedienteLocal();
            renderizarSubvistaSesiones();
        });

        cab.append(tit, btnQuitar);

        const meta = document.createElement("p");
        meta.className = "texto-suave";
        meta.style.marginTop = "4px";
        const textoDesv =
            blq.estrategiaAyuda && !blq.estrategiaAyuda.startsWith("No aplica")
                ? ` | Desvanecimiento: ${blq.estrategiaAyuda}`
                : "";
        meta.textContent = `Materiales: ${blq.materiales || "-"} | Técnicas: ${(blq.tecnicas || []).join("; ") || "-"}${textoDesv}`;

        const gridAbc = document.createElement("div");
        gridAbc.className = "grid-abc-sesion";
        gridAbc.append(
            crearCajaMiniAbc("Antecedente / Ed", blq.ed),
            crearCajaMiniAbc("Conducta Esperada (CE)", blq.ce),
            crearCajaMiniAbc("Consecuencia ante CE", blq.consCe),
            crearCajaMiniAbc("Actuación ante CNE", blq.cne)
        );

        card.append(cab, meta, gridAbc);
        contBloques.appendChild(card);
    });
}

// =========================================================================
// SUBVISTA 4: SEGUIMIENTO, ENSAYOS, SEMAFORO Y GRAFICO SVG
// =========================================================================

function calcularResumenEnsayos(listaEnsayos, registrosPreviosObjetivo = []) {
    const total = listaEnsayos.length;
    if (total === 0) {
        return {
            total: 0,
            independientes: 0,
            conAyuda: 0,
            conAyudaEstimulo: 0,
            conAyudaRespuesta: 0,
            incorrectos: 0,
            pctIndependiente: 0,
            pctConAyuda: 0,
            pctExitoTotal: 0,
            indiceIntrusividad: null,
            desgloseTexto: "",
            estadoDependencia: "normal",
            mensajeDependencia: ""
        };
    }

    let independientes = 0;
    let conAyuda = 0;
    let conAyudaEstimulo = 0;
    let conAyudaRespuesta = 0;
    let incorrectos = 0;
    let sumaPesos = 0;
    const conteo = new Map();

    for (const cod of listaEnsayos) {
        conteo.set(cod, (conteo.get(cod) || 0) + 1);
        const info = CATALOGO_AYUDAS[cod];

        if (cod === "1") {
            independientes += 1;
        } else if (info && (info.categoria === "estimulo" || info.categoria === "respuesta")) {
            conAyuda += 1;
            if (info.categoria === "estimulo") conAyudaEstimulo += 1;
            else conAyudaRespuesta += 1;
            sumaPesos += info.peso;
        } else {
            incorrectos += 1;
        }
    }

    const exitosos = independientes + conAyuda;
    const pctIndependiente = Math.round((independientes / total) * 100);
    const pctConAyuda = Math.round((conAyuda / total) * 100);
    const pctExitoTotal = Math.round((exitosos / total) * 100);
    const indiceIntrusividad = exitosos > 0 ? Number((sumaPesos / exitosos).toFixed(2)) : null;

    const desgloseTexto = Array.from(conteo.entries())
        .map(([cod, cant]) => `${Math.round((cant / total) * 100)}% ${cod}`)
        .join(" | ");

    // Evaluar tendencia de intrusividad frente a la sesion previa de ensayos del mismo objetivo
    let estadoDependencia = "normal";
    let mensajeDependencia = "";

    if (total >= 3 && pctExitoTotal >= 75 && pctConAyuda >= 40 && indiceIntrusividad !== null) {
        const previosEnsayos = registrosPreviosObjetivo.filter((r) => r.modoRegistro === "ensayos");
        const ultimoPrevio = previosEnsayos[previosEnsayos.length - 1];

        if (ultimoPrevio) {
            const indicePrevio =
                ultimoPrevio.indiceIntrusividad !== undefined && ultimoPrevio.indiceIntrusividad !== null
                    ? Number(ultimoPrevio.indiceIntrusividad)
                    : calcularResumenEnsayos(ultimoPrevio.ensayos || [], []).indiceIntrusividad;

            if (indicePrevio !== null && indiceIntrusividad < indicePrevio - 0.25) {
                estadoDependencia = "desvanecimiento_positivo";
                mensajeDependencia =
                    `Avance real en desvanecimiento: aunque ${pctConAyuda}% aún requiere apoyo, el índice de intrusividad bajó de ${indicePrevio}/6 a ${indiceIntrusividad}/6 respecto a la sesión previa (${ultimoPrevio.etiquetaSesion}). Continúa transfiriendo el control al Ed.`;
            } else if (indicePrevio !== null) {
                estadoDependencia = "dependencia";
                mensajeDependencia =
                    `Alerta de dependencia de ayudas (prompt dependency): el éxito total es ${pctExitoTotal}% con ${pctConAyuda}% asistido y la intrusividad no disminuyó frente a ${ultimoPrevio.etiquetaSesion} (${indicePrevio}/6 -> ${indiceIntrusividad}/6). Ajusta el programa de desvanecimiento o introduce demora temporal.`;
            }
        } else {
            estadoDependencia = "primera_medicion";
            mensajeDependencia =
                `Referencia inicial de ayudas: ${pctConAyuda}% de ensayos asistidos con intrusividad promedio de ${indiceIntrusividad}/6 (${desgloseTexto}). En la siguiente sesión se evaluará si la intrusividad desciende efectivamente.`;
        }
    }

    return {
        total,
        independientes,
        conAyuda,
        conAyudaEstimulo,
        conAyudaRespuesta,
        incorrectos,
        pctIndependiente,
        pctConAyuda,
        pctExitoTotal,
        indiceIntrusividad,
        desgloseTexto,
        estadoDependencia,
        mensajeDependencia
    };
}

function renderizarEnsayosBorrador() {
    const contChips = document.getElementById("lista-ensayos-actuales");
    const boxResumen = document.getElementById("resumen-ensayos-vivo");
    const boxDep = document.getElementById("alerta-dependencia-ayudas");
    if (!contChips || !boxResumen) return;

    contChips.textContent = "";
    estadoMod4.ensayosBorrador.forEach((cod, idx) => {
        const info = CATALOGO_AYUDAS[cod] || { clase: "btn-ens-err", etiqueta: cod };
        const span = document.createElement("span");
        span.className = `chip-ensayo ${info.clase}`;
        span.title = info.etiqueta;
        span.textContent = `#${idx + 1}: ${cod}`;
        contChips.appendChild(span);
    });

    const previosObj = estadoMod4.objetivoSeguimientoId
        ? obtenerRegistrosCasoActual().filter((r) => r.objetivoId === estadoMod4.objetivoSeguimientoId)
        : [];
    const stats = calcularResumenEnsayos(estadoMod4.ensayosBorrador, previosObj);

    if (stats.total === 0) {
        boxResumen.textContent = "Ensayos registrados: 0 (pulsa los botones superiores por categoría para registrar cada ensayo).";
        if (boxDep) boxDep.className = "oculto";
        return;
    }

    const txtIntrus = stats.indiceIntrusividad !== null ? `${stats.indiceIntrusividad} / 6.0` : "N/A";
    boxResumen.textContent = "";

    const lineaPrincipal = document.createElement("span");
    lineaPrincipal.textContent =
        `Total: ${stats.total} | Indep. (1): ${stats.independientes} (${stats.pctIndependiente}%) | ` +
        `Con ayuda: ${stats.conAyuda} (${stats.pctConAyuda}% – Estímulo: ${stats.conAyudaEstimulo}, Respuesta: ${stats.conAyudaRespuesta}) | ` +
        `Error/0: ${stats.incorrectos} | Índice de intrusividad: ${txtIntrus}`;

    const lineaDesglose = document.createElement("span");
    lineaDesglose.className = "desglose-ayudas-linea";
    lineaDesglose.textContent = `Desglose exacto: ${stats.desgloseTexto}`;

    boxResumen.append(lineaPrincipal, lineaDesglose);

    if (boxDep) {
        if (stats.estadoDependencia === "dependencia") {
            boxDep.className = "alerta alerta-error";
            boxDep.textContent = stats.mensajeDependencia;
        } else if (stats.estadoDependencia === "desvanecimiento_positivo") {
            boxDep.className = "alerta alerta-exito";
            boxDep.textContent = stats.mensajeDependencia;
        } else if (stats.estadoDependencia === "primera_medicion") {
            boxDep.className = "alerta alerta-etica";
            boxDep.textContent = stats.mensajeDependencia;
        } else {
            boxDep.className = "oculto";
            boxDep.textContent = "";
        }
    }
}

function formatearCriterioObjetivo(obj) {
    const ses = Number(obj.metaSesiones) || 3;
    if (obj.tipoCriterio === "param_disminuir") {
        return `Parámetro (${obj.metaParamUnidad || "valor"}): ≤ ${obj.metaParamUmbral ?? 0} durante ${ses} sesión(es) consecutivas`;
    }
    if (obj.tipoCriterio === "param_aumentar") {
        return `Parámetro (${obj.metaParamUnidad || "valor"}): ≥ ${obj.metaParamUmbral ?? 0} durante ${ses} sesión(es) consecutivas`;
    }
    if (obj.tipoCriterio === "analisis_tareas") {
        return `Análisis de tareas (${obj.pasosCadena?.length || 0} pasos): ≥ ${obj.metaPct || 80}% pasos independientes durante ${ses} sesión(es) consecutivas`;
    }
    return `Ensayos: ≥ ${obj.metaPct || 80}% de independencia durante ${ses} sesión(es) consecutivas`;
}

function evaluarGeneralizacionObjetivo(regsObj) {
    const regsActivos = regsObj.filter(
        (r) => r.fase === "intervencion" || r.fase === "mantenimiento"
    );
    const contextos = [...new Set(regsActivos.map((r) => r.contexto).filter(Boolean))];
    const interlocutores = [...new Set(regsActivos.map((r) => r.interlocutor).filter(Boolean))];
    return {
        contextos,
        interlocutores,
        generalizado: contextos.length >= 2 && interlocutores.length >= 2
    };
}

function evaluarEstadoAutomaticoObjetivo(objetivo) {
    const regs = obtenerRegistrosCasoActual().filter((r) => r.objetivoId === objetivo.id);
    if (regs.length === 0) {
        objetivo.estado = "Inicio";
        return;
    }

    const metaSes = Number(objetivo.metaSesiones) || 3;
    const tipo = objetivo.tipoCriterio || "ensayos";

    if (tipo === "param_disminuir" || tipo === "param_aumentar") {
        const regsParamInt = regs.filter(
            (r) => r.modoRegistro === "parametros" && (r.fase === "intervencion" || r.fase === "mantenimiento")
        );
        const umbral = Number(objetivo.metaParamUmbral);
        if (!Number.isNaN(umbral) && regsParamInt.length >= metaSes) {
            const ultimos = regsParamInt.slice(-metaSes);
            const cumpleTodos = ultimos.every((r) => {
                const val = Number(r.paramValor);
                return tipo === "param_disminuir" ? val <= umbral : val >= umbral;
            });
            if (cumpleTodos) {
                objetivo.estado = "Logrado";
                return;
            }
        }
        objetivo.estado = "Proceso";
        return;
    }

    const modoEsperado = tipo === "analisis_tareas" ? "analisis_tareas" : "ensayos";
    const regsPctInt = regs.filter(
        (r) => r.modoRegistro === modoEsperado && (r.fase === "intervencion" || r.fase === "mantenimiento")
    );
    const metaPct = Number(objetivo.metaPct) || 80;

    if (regsPctInt.length >= metaSes) {
        const ultimos = regsPctInt.slice(-metaSes);
        const cumpleTodos = ultimos.every((r) => (r.pctIndependiente || 0) >= metaPct);
        if (cumpleTodos) {
            objetivo.estado = "Logrado";
            return;
        }
    }

    objetivo.estado = "Proceso";
}

const OPCIONES_CODIGO_TA = [
    ["1", "1 – Independiente (Peso 0)"],
    ["Ep", "Ep – Estímulo: Posición (Peso 1)"],
    ["Em", "Em – Estímulo: Movimiento (Peso 1)"],
    ["Er", "Er – Estímulo: Redundancia (Peso 1)"],
    ["At", "At – Respuesta: Textual (Peso 1)"],
    ["Ag", "Ag – Respuesta: Gestual (Peso 2)"],
    ["Ivp", "Ivp – Verbal parcial (Peso 3)"],
    ["Mod", "Mod – Modelado (Peso 3)"],
    ["Ivt", "Ivt – Verbal total (Peso 4)"],
    ["Ifp", "Ifp – Física parcial (Peso 5)"],
    ["Ift", "Ift – Física total (Peso 6)"],
    ["X", "X – Error"],
    ["0", "0 – No respuesta"],
    ["Ad", "Ad – Completado por adulto (fuera de foco)"]
];

function alternarBloquesModoRegistro(modo) {
    document.getElementById("bloque-seg-ensayos")?.classList.toggle("oculto", modo !== "ensayos");
    document.getElementById("bloque-seg-parametros")?.classList.toggle("oculto", modo !== "parametros");
    document.getElementById("bloque-seg-tareas")?.classList.toggle("oculto", modo !== "analisis_tareas");
}

function calcularResumenAnalisisTareas(pasosCadena, codigosPorPaso, registrosPreviosObjetivo = []) {
    const totalPasos = pasosCadena.length;
    if (totalPasos === 0) {
        return {
            totalPasos: 0,
            independientes: 0,
            conAyuda: 0,
            incorrectos: 0,
            completadosAdulto: 0,
            pctIndependiente: 0,
            pctConAyuda: 0,
            indiceIntrusividad: null,
            desgloseAyudas: "",
            pasosRegistrados: [],
            estadoDependencia: "normal",
            mensajeDependencia: ""
        };
    }

    let independientes = 0;
    let conAyuda = 0;
    let incorrectos = 0;
    let completadosAdulto = 0;
    let sumaPesos = 0;
    const pasosRegistrados = [];

    pasosCadena.forEach((textoPaso, idx) => {
        const cod = codigosPorPaso[idx] || "1";
        const info = CATALOGO_AYUDAS[cod];
        pasosRegistrados.push({ numero: idx + 1, paso: textoPaso, codigo: cod });

        if (cod === "1") {
            independientes += 1;
        } else if (cod === "Ad") {
            completadosAdulto += 1;
        } else if (info && (info.categoria === "estimulo" || info.categoria === "respuesta")) {
            conAyuda += 1;
            sumaPesos += info.peso;
        } else {
            incorrectos += 1;
        }
    });

    const pasosActivosExito = independientes + conAyuda;
    const pctIndependiente = Math.round((independientes / totalPasos) * 100);
    const pctConAyuda = Math.round((conAyuda / totalPasos) * 100);
    const indiceIntrusividad =
        pasosActivosExito > 0 ? Number((sumaPesos / pasosActivosExito).toFixed(2)) : null;

    const desgloseAyudas = pasosRegistrados.map((p) => `P${p.numero}:${p.codigo}`).join(" | ");

    let estadoDependencia = "normal";
    let mensajeDependencia = "";

    const previosTa = registrosPreviosObjetivo.filter((r) => r.modoRegistro === "analisis_tareas");
    const ultimoPrevio = previosTa[previosTa.length - 1];
    if (ultimoPrevio && indiceIntrusividad !== null && conAyuda > 0) {
        const indPrev = ultimoPrevio.indiceIntrusividad;
        if (indPrev !== null && indPrev !== undefined) {
            if (indiceIntrusividad < indPrev - 0.25) {
                estadoDependencia = "desvanecimiento_positivo";
                mensajeDependencia = `Desvanecimiento efectivo en la cadena: la intrusividad promedio bajó de ${indPrev}/6 a ${indiceIntrusividad}/6 frente a ${ultimoPrevio.etiquetaSesion}.`;
            } else if (pctConAyuda >= 40 && indiceIntrusividad >= indPrev) {
                estadoDependencia = "dependencia";
                mensajeDependencia = `Estancamiento de ayudas en la cadena: la intrusividad se mantiene en ${indiceIntrusividad}/6 (previa: ${indPrev}/6 en ${ultimoPrevio.etiquetaSesion}). Revisa los pasos bloqueados abajo.`;
            }
        }
    }

    return {
        totalPasos,
        independientes,
        conAyuda,
        incorrectos,
        completadosAdulto,
        pctIndependiente,
        pctConAyuda,
        indiceIntrusividad,
        desgloseAyudas,
        pasosRegistrados,
        estadoDependencia,
        mensajeDependencia
    };
}

function renderizarResumenTaEnVivo(objActivo) {
    const boxResumen = document.getElementById("resumen-ta-vivo");
    const boxDep = document.getElementById("alerta-dependencia-ta");
    if (!boxResumen || !objActivo?.pasosCadena?.length) return;

    const previos = obtenerRegistrosCasoActual().filter((r) => r.objetivoId === objActivo.id);
    const stats = calcularResumenAnalisisTareas(objActivo.pasosCadena, estadoMod4.pasosTaBorrador, previos);

    const txtIntrus = stats.indiceIntrusividad !== null ? `${stats.indiceIntrusividad} / 6.0` : "N/A";
    boxResumen.textContent =
        `Cadena (${stats.totalPasos} pasos): Independientes (1): ${stats.independientes} (${stats.pctIndependiente}%) | ` +
        `Con ayuda: ${stats.conAyuda} (${stats.pctConAyuda}%) | Error/0: ${stats.incorrectos} | ` +
        `Adulto (Ad): ${stats.completadosAdulto} | Intrusividad promedio: ${txtIntrus}`;

    if (boxDep) {
        if (stats.estadoDependencia === "dependencia") {
            boxDep.className = "alerta alerta-error";
            boxDep.textContent = stats.mensajeDependencia;
        } else if (stats.estadoDependencia === "desvanecimiento_positivo") {
            boxDep.className = "alerta alerta-exito";
            boxDep.textContent = stats.mensajeDependencia;
        } else {
            boxDep.className = "oculto";
            boxDep.textContent = "";
        }
    }
}

function renderizarFormularioPasosTa(objActivo) {
    const contenedor = document.getElementById("lista-pasos-registro-ta");
    const boxResumen = document.getElementById("resumen-ta-vivo");
    const boxDep = document.getElementById("alerta-dependencia-ta");
    if (!contenedor) return;
    contenedor.textContent = "";

    const pasos = objActivo?.pasosCadena || [];
    if (pasos.length === 0) {
        const aviso = document.createElement("div");
        aviso.className = "alerta alerta-etica";
        aviso.textContent =
            "Este objetivo no tiene pasos de Análisis de Tareas configurados. Crea un objetivo seleccionando ‘Análisis de tareas’ en el tipo de criterio para habilitar la tabla paso a paso.";
        contenedor.appendChild(aviso);
        if (boxResumen) boxResumen.textContent = "";
        if (boxDep) boxDep.className = "oculto";
        return;
    }

    if (estadoMod4.pasosTaBorrador.length !== pasos.length) {
        estadoMod4.pasosTaBorrador = pasos.map(() => "1");
    }

    const tabla = document.createElement("table");
    tabla.className = "tabla-ta-registro";
    tabla.innerHTML = `
        <thead>
            <tr>
                <th style="width: 8%;">Paso</th>
                <th style="width: 54%;">Conducta observable del eslabón</th>
                <th style="width: 38%;">Nivel de ayuda / Resultado</th>
            </tr>
        </thead>
    `;
    const tbody = document.createElement("tbody");

    pasos.forEach((textoPaso, idx) => {
        const tr = document.createElement("tr");

        const tdNum = document.createElement("td");
        tdNum.innerHTML = `<strong>${idx + 1}</strong>`;

        const tdDesc = document.createElement("td");
        tdDesc.textContent = textoPaso;

        const tdSel = document.createElement("td");
        const sel = document.createElement("select");
        for (const [cod, etiq] of OPCIONES_CODIGO_TA) {
            const opt = document.createElement("option");
            opt.value = cod;
            opt.textContent = etiq;
            if (estadoMod4.pasosTaBorrador[idx] === cod) opt.selected = true;
            sel.appendChild(opt);
        }
        sel.addEventListener("change", () => {
            estadoMod4.pasosTaBorrador[idx] = sel.value;
            renderizarResumenTaEnVivo(objActivo);
        });
        tdSel.appendChild(sel);

        tr.append(tdNum, tdDesc, tdSel);
        tbody.appendChild(tr);
    });

    tabla.appendChild(tbody);
    contenedor.appendChild(tabla);
    renderizarResumenTaEnVivo(objActivo);
}

function construirPanelBloqueosTa(objActivo, regsObj) {
    const pasos = objActivo?.pasosCadena || [];
    const regsTa = regsObj.filter((r) => r.modoRegistro === "analisis_tareas" && Array.isArray(r.pasosRegistrados));
    if (pasos.length === 0 || regsTa.length === 0) return null;

    const panel = document.createElement("div");
    panel.className = "panel-bloqueos-ta";

    const h4 = document.createElement("h4");
    h4.textContent = `Diagnóstico por eslabón de la cadena (${objActivo.tipoEncadenamiento || "Análisis de tareas"} – últimas ${Math.min(regsTa.length, 3)} sesiones)`;
    panel.appendChild(h4);

    const grid = document.createElement("div");
    grid.className = "grid-pasos-estado";

    pasos.forEach((textoPaso, idx) => {
        const historialPaso = regsTa
            .slice(-3)
            .map((r) => r.pasosRegistrados[idx]?.codigo || "-")
            .filter((c) => c !== "-");

        const ultimo = historialPaso[historialPaso.length - 1] || "-";
        const penultimo = historialPaso.length >= 2 ? historialPaso[historialPaso.length - 2] : null;
        const infoUlt = CATALOGO_AYUDAS[ultimo];
        const infoPen = penultimo ? CATALOGO_AYUDAS[penultimo] : null;

        let claseEstado = "";
        let etiquetaEstado = "En adquisición";

        const esConsolidado =
            historialPaso.length >= 2 &&
            historialPaso.slice(-2).every((c) => c === "1");

        const esBloqueoError =
            ultimo === "X" ||
            ultimo === "0" ||
            (penultimo && (penultimo === "X" || penultimo === "0") && ultimo !== "1");

        const esBloqueoAyudaAlta =
            infoUlt?.peso !== null &&
            infoUlt?.peso !== undefined &&
            infoUlt.peso >= 3 &&
            infoPen?.peso !== null &&
            infoPen?.peso !== undefined &&
            infoUlt.peso >= infoPen.peso;

        if (esConsolidado) {
            claseEstado = "paso-consolidado";
            etiquetaEstado = "Consolidado (independiente)";
        } else if (esBloqueoError || esBloqueoAyudaAlta) {
            claseEstado = "paso-bloqueado";
            etiquetaEstado = "Posible bloqueo (revisar ayuda o subdividir paso)";
        } else if (ultimo === "Ad") {
            etiquetaEstado = "Completado por adulto (en espera de turno)";
        }

        const card = document.createElement("div");
        card.className = `tarjeta-paso-estado ${claseEstado}`.trim();

        const tit = document.createElement("strong");
        tit.textContent = `Paso ${idx + 1}: ${textoPaso}`;

        const lineaHist = document.createElement("p");
        lineaHist.style.marginTop = "4px";
        lineaHist.textContent = `Evolución reciente: ${historialPaso.join(" -> ")}`;

        const lineaEst = document.createElement("p");
        lineaEst.className = "texto-suave";
        lineaEst.textContent = `Estado: ${etiquetaEstado}`;

        card.append(tit, lineaHist, lineaEst);
        grid.appendChild(card);
    });

    panel.appendChild(grid);
    return panel;
}

function renderizarSubvistaSeguimiento() {
    const selObj = document.getElementById("seg-objetivo");
    const panelSem = document.getElementById("panel-semaforo-objetivo");
    const formReg = document.getElementById("form-registro-seg");
    const contGraf = document.getElementById("contenedor-grafico-svg");
    const contTabla = document.getElementById("tabla-registros-seg");
    if (!selObj || !panelSem || !formReg) return;

    const objetivos = obtenerObjetivosCasoActual();
    selObj.textContent = "";

    if (objetivos.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Primero crea al menos un objetivo en la pestaña 1";
        selObj.appendChild(opt);
        panelSem.classList.add("oculto");
        formReg.classList.add("oculto");
        contGraf.textContent = "";
        contTabla.textContent = "";
        return;
    }

    for (const obj of objetivos) {
        const opt = document.createElement("option");
        opt.value = obj.id;
        opt.textContent = `[${obj.estado}] ${obj.area} - ${obj.conducta}`;
        selObj.appendChild(opt);
    }

    if (!objetivos.some((o) => o.id === estadoMod4.objetivoSeguimientoId)) {
        estadoMod4.objetivoSeguimientoId = objetivos[0].id;
    }
    selObj.value = estadoMod4.objetivoSeguimientoId;

    const objActivo = objetivos.find((o) => o.id === estadoMod4.objetivoSeguimientoId);
    const regsObj = obtenerRegistrosCasoActual().filter((r) => r.objetivoId === objActivo.id);
    if (estadoMod4.ultimoObjModoSincronizado !== objActivo.id) {
        estadoMod4.ultimoObjModoSincronizado = objActivo.id;
        estadoMod4.pasosTaBorrador = (objActivo.pasosCadena || []).map(() => "1");
        const selModoSeg = document.getElementById("seg-modo-registro");
        if (selModoSeg) {
            const tipo = objActivo.tipoCriterio || "ensayos";
            const modoAuto =
                tipo === "analisis_tareas"
                    ? "analisis_tareas"
                    : tipo === "param_disminuir" || tipo === "param_aumentar"
                    ? "parametros"
                    : "ensayos";
            selModoSeg.value = modoAuto;
            alternarBloquesModoRegistro(modoAuto);
            const selParamTipo = document.getElementById("seg-param-tipo");
            if (modoAuto === "parametros" && selParamTipo && objActivo.metaParamUnidad) {
                selParamTipo.value = objActivo.metaParamUnidad;
            }
        }
    }
    renderizarFormularioPasosTa(objActivo);

    panelSem.classList.remove("oculto");
    formReg.classList.remove("oculto");
    panelSem.textContent = "";

    const semCard = document.createElement("div");
    semCard.className = "semaforo-card";

    const gen = evaluarGeneralizacionObjetivo(regsObj);
    const pCriterio = document.createElement("p");
    pCriterio.className = "texto-suave";
    pCriterio.textContent =
        `Criterio: ${formatearCriterioObjetivo(objActivo)} (${regsObj.length} medición/es) | ` +
        `Generalización: ${gen.contextos.length} contexto(s), ${gen.interlocutores.length} interlocutor(es).`;
    infoIzq.append(pFrase, pCriterio);

    const infoDer = document.createElement("div");
    infoDer.className = "acciones-inline";
    infoDer.style.alignItems = "center";

    const pill = document.createElement("span");
    pill.className = `estado-pill-ui estado-ui-${objActivo.estado}`;
    pill.textContent = `Semáforo: ${objActivo.estado}`;

    const selManual = document.createElement("select");
    selManual.title = "Ajuste manual del estado (útil en objetivos por parámetros)";
    for (const est of ["Inicio", "Proceso", "Logrado"]) {
        const o = document.createElement("option");
        o.value = est;
        o.textContent = `Cambiar a: ${est}`;
        if (objActivo.estado === est) o.selected = true;
        selManual.appendChild(o);
    }
    selManual.addEventListener("change", () => {
        objActivo.estado = selManual.value;
        guardarExpedienteLocal();
        renderizarListaObjetivos();
        renderizarSubvistaSeguimiento();
    });

    infoDer.append(pill, selManual);
    semCard.append(infoIzq, infoDer);
    panelSem.appendChild(semCard);

    if (objActivo.estado === "Logrado") {
        const avisoLogro = document.createElement("div");
        if (gen.generalizado) {
            avisoLogro.className = "alerta alerta-exito";
            avisoLogro.textContent =
                `Criterio de logro y evidencia de generalización verificados (${gen.contextos.join(", ")} | ${gen.interlocutores.join(", ")}). Apto para fase de mantenimiento.`;
        } else {
            avisoLogro.className = "alerta alerta-etica";
            avisoLogro.textContent =
                `Criterio cuantitativo alcanzado, pero solo se registran mediciones en ${gen.contextos.join(", ") || "un contexto"} con ${gen.interlocutores.join(", ") || "un interlocutor"}. Programa sondeos en al menos un segundo entorno y con otro interlocutor antes de declarar generalización completa.`;
        }
        panelSem.appendChild(avisoLogro);
    }

    // Grafico SVG
    contGraf.innerHTML = generarSvgGraficoProgreso(regsObj, objActivo);

    // Tabla historial
    contTabla.textContent = "";
    const panelBloqueos = construirPanelBloqueosTa(objActivo, regsObj);
    if (panelBloqueos) {
        contTabla.appendChild(panelBloqueos);
    }
    if (regsObj.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent = "Aún no hay sesiones registradas para este objetivo.";
        contTabla.appendChild(p);
        return;
    }

    const tabla = document.createElement("table");
    tabla.className = "tabla-historial-seg";
    tabla.innerHTML = `
        <thead>
            <tr>
                <th>Fecha / Sesión</th>
                <th>Fase / Contexto e Interlocutor</th>
                <th>Desempeño / Parámetro</th>
                <th>Disposición e Incidentes</th>
                <th>Acuerdos</th>
                <th>Acción</th>
            </tr>
        </thead>
    `;
    const tbody = document.createElement("tbody");

    regsObj.forEach((reg) => {
        const tr = document.createElement("tr");
        let desempeno = "";
        if (reg.modoRegistro === "ensayos" || reg.modoRegistro === "analisis_tareas") {
            const prefijo = reg.modoRegistro === "analisis_tareas" ? "Pasos indep." : "Indep.";
            const resumenCalc =
                reg.indiceIntrusividad !== undefined && reg.desgloseAyudas
                    ? { indiceIntrusividad: reg.indiceIntrusividad, desgloseTexto: reg.desgloseAyudas }
                    : calcularResumenEnsayos(reg.ensayos || [], []);
            const txtIntrus =
                resumenCalc.indiceIntrusividad !== null && resumenCalc.indiceIntrusividad !== undefined
                    ? ` | Intrus.: ${resumenCalc.indiceIntrusividad}/6`
                    : "";
            const txtEst =
                reg.estrategiaAyuda && reg.estrategiaAyuda !== "No especificado"
                    ? ` | Estrat.: ${reg.estrategiaAyuda}`
                    : "";
            desempeno = `${prefijo}: ${reg.pctIndependiente}% | Ayuda: ${reg.pctConAyuda}%${txtIntrus} [${resumenCalc.desgloseTexto}]${txtEst}`;
        } else {
            desempeno = `${reg.paramTipo}: ${reg.paramValor}`;
        }

        const celdas = [
            `${reg.fecha} (${reg.etiquetaSesion})`,
            `${ETIQUETAS_FASE[reg.fase] || reg.fase} | ${reg.contexto || "No especificado"} (${reg.interlocutor || "No especificado"})`,
            desempeno,
            `Disp.: ${reg.disposicion || "-"} | Inc.: ${reg.incidentes || "-"}`,
            reg.acuerdos || "-"
        ];

        for (const txt of celdas) {
            const td = document.createElement("td");
            td.textContent = txt;
            tr.appendChild(td);
        }

        const tdAcc = document.createElement("td");
        const btnDel = document.createElement("button");
        btnDel.type = "button";
        btnDel.className = "btn-peligro";
        btnDel.style.padding = "3px 8px";
        btnDel.style.fontSize = "0.78rem";
        btnDel.textContent = "Borrar";
        btnDel.addEventListener("click", () => {
            const todos = obtenerRegistrosCasoActual();
            const idxGlobal = todos.findIndex((x) => x.id === reg.id);
            if (idxGlobal !== -1) {
                todos.splice(idxGlobal, 1);
                evaluarEstadoAutomaticoObjetivo(objActivo);
                guardarExpedienteLocal();
                renderizarListaObjetivos();
                renderizarSubvistaSeguimiento();
            }
        });
        tdAcc.appendChild(btnDel);
        tr.appendChild(tdAcc);
        tbody.appendChild(tr);
    });

    tabla.appendChild(tbody);
    contTabla.appendChild(tabla);
}

function renderizarTodoModulo4() {
    actualizarPreviewObjetivo();
    renderizarListaObjetivos();
    renderizarTecnicasFiltradas();
    renderizarSubvistaSesiones();
    renderizarSubvistaSeguimiento();
}

export function sincronizarCasoModulo4(casoActivo) {
    estadoMod4.casoActivo = casoActivo;
    estadoMod4.ensayosBorrador = [];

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
    if (inputSujeto) {
        inputSujeto.value = `El evaluado (${casoActivo.codigo})`;
    }
    const inputFechaSes = document.getElementById("ses-fecha");
    if (inputFechaSes && !inputFechaSes.value) inputFechaSes.value = fechaHoyIso();
    const inputFechaSeg = document.getElementById("seg-fecha");
    if (inputFechaSeg && !inputFechaSeg.value) inputFechaSeg.value = fechaHoyIso();

    const exp = obtenerExpedienteActual();
    estadoMod4.sesionActivaId = exp.sesiones[0]?.id || null;
    estadoMod4.objetivoSeguimientoId = exp.objetivos[0]?.id || null;

    renderizarEnsayosBorrador();
    renderizarTodoModulo4();
}

export async function inicializarModulo4({ irAInicio, alExportarExpediente, alImportarExpediente }) {
    document.getElementById("btn-ir-inicio-mod4")?.addEventListener("click", irAInicio);

    document.querySelectorAll(".btn-subtab-mod4").forEach((btn) => {
        btn.addEventListener("click", () => cambiarSubtabMod4(btn.dataset.subtab));
    });

    document.querySelectorAll(".btn-modo-obj").forEach((btn) => {
        btn.addEventListener("click", () => actualizarModoObjetivo(btn.dataset.modoObj));
    });

    // Botones de respaldo local y exportacion PDF
    document.getElementById("btn-exportar-respaldo-json")?.addEventListener("click", () => {
        if (alExportarExpediente) alExportarExpediente();
        else exportarRespaldoJson();
    });
    const inputImportar = document.getElementById("input-importar-respaldo-json");
    document.getElementById("btn-importar-respaldo-json")?.addEventListener("click", () => inputImportar?.click());
    inputImportar?.addEventListener("change", (ev) => {
        const archivo = ev.target.files?.[0];
        if (archivo) {
            if (alImportarExpediente) alImportarExpediente(archivo);
            else importarRespaldoJson(archivo);
        }
        ev.target.value = "";
    });

    document.getElementById("btn-pdf-plan-mod4")?.addEventListener("click", () => {
        if (!estadoMod4.casoActivo) return;
        exportarPlanIntervencionPdf({
            casoActivo: estadoMod4.casoActivo,
            objetivos: obtenerObjetivosCasoActual(),
            tecnicasSeleccionadas: obtenerTecnicasSeleccionadasObjetos()
        });
    });

    document.getElementById("btn-pdf-seguimiento-mod4")?.addEventListener("click", () => {
        if (!estadoMod4.casoActivo) return;
        exportarSeguimientoPdf({
            casoActivo: estadoMod4.casoActivo,
            objetivos: obtenerObjetivosCasoActual(),
            registrosPorObjetivo: (idObj) => obtenerRegistrosCasoActual().filter((r) => r.objetivoId === idObj)
        });
    });

    // Poblar operantes ABA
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

    // Guardar objetivo operacional
    const actualizarCamposCriterioObj = () => {
        const tipo = document.getElementById("obj-tipo-criterio")?.value || "ensayos";
        const esParam = tipo === "param_disminuir" || tipo === "param_aumentar";
        const esTa = tipo === "analisis_tareas";
        document.getElementById("grupo-meta-pct")?.classList.toggle("oculto", esParam);
        document.getElementById("grupo-meta-param-umbral")?.classList.toggle("oculto", !esParam);
        document.getElementById("grupo-meta-param-unidad")?.classList.toggle("oculto", !esParam);
        document.getElementById("grupo-analisis-tareas")?.classList.toggle("oculto", !esTa);
    };
    document.getElementById("obj-tipo-criterio")?.addEventListener("change", actualizarCamposCriterioObj);
    actualizarCamposCriterioObj();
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
        const tipoCriterio = document.getElementById("obj-tipo-criterio")?.value || "ensayos";
        const metaPct = Number(document.getElementById("obj-meta-pct").value) || 80;
        const metaParamUmbral = Number(document.getElementById("obj-meta-param-umbral")?.value ?? 1);
        const metaParamUnidad = document.getElementById("obj-meta-param-unidad")?.value || "Frecuencia (episodios)";
        const metaSesiones = Number(document.getElementById("obj-meta-sesiones").value) || 3;
        const justificacion = document.getElementById("obj-justificacion").value.trim();

        if (!objetivoGeneral || !sujeto || !conducta || !condiciones || !criterio || !justificacion) {
            alerta.className = "alerta alerta-error";
            alerta.textContent =
                "Completa el Objetivo General, los cuatro componentes del Objetivo Especifico y la justificacion clinica.";
            return;
        }

        let pasosCadena = [];
        let tipoEncadenamiento = "";
        if (tipoCriterio === "analisis_tareas") {
            const textoPasos = document.getElementById("obj-pasos-cadena")?.value || "";
            pasosCadena = textoPasos
                .split(/\r?\n/)
                .map((linea) => linea.trim().replace(/^(\d+[\.\)\-]|[-*•])\s*/, "").trim())
                .filter(Boolean);
            if (pasosCadena.length < 2) {
                alerta.className = "alerta alerta-error";
                alerta.textContent =
                    "En un objetivo de Análisis de Tareas debes ingresar al menos 2 pasos secuenciales (uno por línea).";
                return;
            }
            tipoEncadenamiento =
                document.getElementById("obj-tipo-encadenamiento")?.value || "Tarea completa (Total-Task Chaining)";
        }

        const nuevoObj = {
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
            metaPct,
            metaSesiones,
            tipoCriterio,
            metaParamUmbral,
            metaParamUnidad,
            pasosCadena,
            tipoEncadenamiento,
            fraseCompleta: ensamblarFraseObjetivo({ sujeto, conducta, condiciones, criterio }),
            justificacion,
            estado: "Inicio"
        };

        const elPasos = document.getElementById("obj-pasos-cadena");
        if (elPasos) elPasos.value = "";

        obtenerObjetivosCasoActual().push(nuevoObj);
        if (!estadoMod4.objetivoSeguimientoId) estadoMod4.objetivoSeguimientoId = nuevoObj.id;

        document.getElementById("obj-conducta").value = "";
        document.getElementById("obj-condiciones").value = "";
        document.getElementById("obj-criterio").value = "";
        document.getElementById("obj-justificacion").value = "";

        alerta.className = "alerta alerta-exito";
        alerta.textContent = "Objetivo operacional guardado en el expediente local del caso.";

        guardarExpedienteLocal();
        renderizarTodoModulo4();
    });

    // Filtros del recomendador de tecnicas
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

    // Eventos del Planificador de Sesiones
    document.getElementById("form-nueva-sesion")?.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!estadoMod4.casoActivo) return;

        const sesiones = obtenerSesionesCasoActual();
        const titulo = document.getElementById("ses-titulo").value.trim() || `Sesión ${sesiones.length + 1}`;
        const fecha = document.getElementById("ses-fecha").value || fechaHoyIso();
        const enfoque = document.getElementById("ses-enfoque").value;
        const duracionMeta = Number(document.getElementById("ses-duracion-meta").value) || 45;
        const objetivosIds = Array.from(document.querySelectorAll('input[name="ses_obj"]:checked')).map((el) => el.value);

        const nuevaSes = {
            id: `ses-${Date.now()}`,
            titulo,
            fecha,
            enfoque,
            duracionMeta,
            objetivosIds,
            bloques: []
        };
        sesiones.push(nuevaSes);
        estadoMod4.sesionActivaId = nuevaSes.id;
        document.getElementById("ses-titulo").value = "";

        guardarExpedienteLocal();
        renderizarSubvistaSesiones();
    });

    document.getElementById("form-bloque-sesion")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const activa = obtenerSesionActiva();
        const alerta = document.getElementById("alerta-form-bloque");
        if (!activa) return;

        const actividad = document.getElementById("blq-actividad").value.trim();
        const duracion = Number(document.getElementById("blq-duracion").value) || 0;
        const ce = document.getElementById("blq-ce").value.trim();

        if (!actividad || duracion <= 0 || !ce) {
            alerta.className = "alerta alerta-error";
            alerta.textContent = "Completa al menos el nombre de la actividad, una duración mayor a 0 y la Conducta Esperada (CE).";
            return;
        }

        const tecnicasMarcadas = Array.from(document.querySelectorAll('input[name="blq_tec"]:checked')).map((el) => el.value);
        const tecnicaExtra = document.getElementById("blq-tecnica-extra").value.trim();
        if (tecnicaExtra) tecnicasMarcadas.push(tecnicaExtra);

        activa.bloques.push({
            actividad,
            duracion,
            materiales: document.getElementById("blq-materiales").value.trim(),
            tecnicas: tecnicasMarcadas,
            estrategiaAyuda: document.getElementById("blq-estrategia-ayuda")?.value || "",
            ed: document.getElementById("blq-ed").value.trim(),
            ce,
            consCe: document.getElementById("blq-cons-ce").value.trim(),
            cne: document.getElementById("blq-cne").value.trim()
        });

        e.target.reset();
        document.getElementById("blq-duracion").value = "15";
        alerta.className = "alerta alerta-exito";
        alerta.textContent = `Bloque agregado a ${activa.titulo}.`;

        guardarExpedienteLocal();
        renderizarSubvistaSesiones();
    });

    document.getElementById("btn-pdf-sesion-activa")?.addEventListener("click", () => {
        const activa = obtenerSesionActiva();
        if (!activa || !estadoMod4.casoActivo) return;
        exportarGuionSesionPdf({
            casoActivo: estadoMod4.casoActivo,
            sesion: activa,
            objetivosCaso: obtenerObjetivosCasoActual()
        });
    });

    document.getElementById("btn-eliminar-sesion")?.addEventListener("click", () => {
        const sesiones = obtenerSesionesCasoActual();
        const idx = sesiones.findIndex((s) => s.id === estadoMod4.sesionActivaId);
        if (idx === -1) return;
        sesiones.splice(idx, 1);
        estadoMod4.sesionActivaId = sesiones[0]?.id || null;
        guardarExpedienteLocal();
        renderizarSubvistaSesiones();
    });

    // Eventos de Seguimiento y Ensayos
    document.getElementById("seg-objetivo")?.addEventListener("change", (ev) => {
        estadoMod4.objetivoSeguimientoId = ev.target.value;
        renderizarEnsayosBorrador();
        renderizarSubvistaSeguimiento();
    });

    document.getElementById("seg-modo-registro")?.addEventListener("change", (ev) => {
        alternarBloquesModoRegistro(ev.target.value);
        if (ev.target.value === "analisis_tareas") {
            const objSel = obtenerObjetivosCasoActual().find((o) => o.id === estadoMod4.objetivoSeguimientoId);
            renderizarFormularioPasosTa(objSel);
        }
    });

    document.querySelectorAll(".btn-ensayo").forEach((btn) => {
        btn.addEventListener("click", () => {
            estadoMod4.ensayosBorrador.push(btn.dataset.codigoEns);
            renderizarEnsayosBorrador();
        });
    });

    document.getElementById("btn-deshacer-ensayo")?.addEventListener("click", () => {
        estadoMod4.ensayosBorrador.pop();
        renderizarEnsayosBorrador();
    });

    document.getElementById("btn-limpiar-ensayos")?.addEventListener("click", () => {
        estadoMod4.ensayosBorrador = [];
        renderizarEnsayosBorrador();
    });

    document.getElementById("form-registro-seg")?.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!estadoMod4.casoActivo || !estadoMod4.objetivoSeguimientoId) return;

        const alerta = document.getElementById("alerta-form-seg");
        const fecha = document.getElementById("seg-fecha").value || fechaHoyIso();
        const etiquetaSesion = document.getElementById("seg-etiqueta").value.trim();
        const fase = document.getElementById("seg-fase").value;
        const modoRegistro = document.getElementById("seg-modo-registro").value;

        if (!etiquetaSesion) {
            alerta.className = "alerta alerta-error";
            alerta.textContent = "Indica la etiqueta de la sesión (por ejemplo, LB-1 o S1).";
            return;
        }

        const registro = {
            id: `reg-${Date.now()}`,
            objetivoId: estadoMod4.objetivoSeguimientoId,
            fecha,
            etiquetaSesion,
            fase,
            modoRegistro,
            contexto: document.getElementById("seg-contexto")?.value || "Consultorio / mesa estructurada",
            interlocutor: document.getElementById("seg-interlocutor")?.value || "Terapeuta",
            disposicion: document.getElementById("seg-disposicion").value.trim(),
            incidentes: document.getElementById("seg-incidentes").value.trim(),
            acuerdos: document.getElementById("seg-acuerdos").value.trim()
        };

        if (modoRegistro === "ensayos") {
            if (estadoMod4.ensayosBorrador.length === 0) {
                alerta.className = "alerta alerta-error";
                alerta.textContent = "Registra al menos un ensayo pulsando los botones de resultado o ayudas.";
                return;
            }
            const previosObj = obtenerRegistrosCasoActual().filter(
                (r) => r.objetivoId === estadoMod4.objetivoSeguimientoId
            );
            const stats = calcularResumenEnsayos(estadoMod4.ensayosBorrador, previosObj);
            registro.ensayos = [...estadoMod4.ensayosBorrador];
            registro.pctIndependiente = stats.pctIndependiente;
            registro.pctConAyuda = stats.pctConAyuda;
            registro.pctExitoTotal = stats.pctExitoTotal;
            registro.indiceIntrusividad = stats.indiceIntrusividad;
            registro.desgloseAyudas = stats.desgloseTexto;
            registro.estrategiaAyuda = document.getElementById("seg-estrategia-ayuda")?.value || "No especificado";
        }  else if (modoRegistro === "analisis_tareas") {
            const objActivo = obtenerObjetivosCasoActual().find((o) => o.id === estadoMod4.objetivoSeguimientoId);
            const pasos = objActivo?.pasosCadena || [];
            if (pasos.length === 0) {
                alerta.className = "alerta alerta-error";
                alerta.textContent =
                    "Este objetivo no tiene pasos de Análisis de Tareas definidos. Crea un objetivo con criterio ‘Análisis de tareas’.";
                return;
            }
            const previosObj = obtenerRegistrosCasoActual().filter(
                (r) => r.objetivoId === estadoMod4.objetivoSeguimientoId
            );
            const statsTa = calcularResumenAnalisisTareas(pasos, estadoMod4.pasosTaBorrador, previosObj);
            registro.pasosRegistrados = statsTa.pasosRegistrados;
            registro.pctIndependiente = statsTa.pctIndependiente;
            registro.pctConAyuda = statsTa.pctConAyuda;
            registro.indiceIntrusividad = statsTa.indiceIntrusividad;
            registro.desgloseAyudas = statsTa.desgloseAyudas;
            registro.estrategiaAyuda =
                document.getElementById("seg-estrategia-ayuda-ta")?.value || "No especificado";
        } else {
            const valorRaw = document.getElementById("seg-param-valor").value;
            if (valorRaw === "") {
                alerta.className = "alerta alerta-error";
                alerta.textContent = "Ingresa el valor numérico del parámetro conductual.";
                return;
            }
            registro.paramTipo = document.getElementById("seg-param-tipo").value;
            registro.paramValor = Number(valorRaw);
        }

        obtenerRegistrosCasoActual().push(registro);
        const objActivo = obtenerObjetivosCasoActual().find((o) => o.id === estadoMod4.objetivoSeguimientoId);
        if (objActivo) evaluarEstadoAutomaticoObjetivo(objActivo);

        estadoMod4.ensayosBorrador = [];
        document.getElementById("seg-etiqueta").value = "";
        document.getElementById("seg-param-valor").value = "";
        document.getElementById("seg-disposicion").value = "";
        document.getElementById("seg-incidentes").value = "";
        document.getElementById("seg-acuerdos").value = "";

        alerta.className = "alerta alerta-exito";
        alerta.textContent = "Medición guardada en el historial y gráfico actualizado.";

        guardarExpedienteLocal();
        renderizarEnsayosBorrador();
        renderizarListaObjetivos();
        renderizarSubvistaSeguimiento();
    });

    // Carga inicial de catalogos JSON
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
            const nombresEnfoques = Object.values(catalogo.enfoques)
                .map((e) => e.etiqueta)
                .join(", ");
            resumen.className = "alerta alerta-exito";
            resumen.textContent = `Modulo 4 listo: ${catalogo.tecnicas.length} tecnicas cargadas en ${Object.keys(catalogo.enfoques).length} enfoques (${nombresEnfoques}; esquema v${catalogo.version_esquema}).`;
        }
    } catch (error) {
        if (resumen) {
            resumen.className = "alerta alerta-error";
            resumen.textContent = "No se pudo cargar data/tecnicas_conductuales.json. Verifica la sintaxis JSON.";
        }
        console.error(error);
    }
}
export function exportarDatosMod4Caso(codigoCaso) {
    if (!codigoCaso) {
        return { objetivos: [], tecnicasSeleccionadas: [], sesiones: [], registrosSeguimiento: [] };
    }
    const exp = estadoMod4.expedientes.has(codigoCaso)
        ? estadoMod4.expedientes.get(codigoCaso)
        : cargarExpedienteLocal(codigoCaso);
    return {
        objetivos: exp.objetivos || [],
        tecnicasSeleccionadas: Array.from(exp.tecnicasSeleccionadas || []),
        sesiones: exp.sesiones || [],
        registrosSeguimiento: exp.registrosSeguimiento || []
    };
}

export function importarDatosMod4Caso(codigoCaso, datos) {
    if (!codigoCaso || !datos) return;
    const nuevoExp = {
        objetivos: Array.isArray(datos.objetivos) ? datos.objetivos : [],
        tecnicasSeleccionadas: new Set(Array.isArray(datos.tecnicasSeleccionadas) ? datos.tecnicasSeleccionadas : []),
        sesiones: Array.isArray(datos.sesiones) ? datos.sesiones : [],
        registrosSeguimiento: Array.isArray(datos.registrosSeguimiento) ? datos.registrosSeguimiento : []
    };
    estadoMod4.expedientes.set(codigoCaso, nuevoExp);

    const payload = {
        version: "1.0.0",
        codigoCaso,
        actualizadoEn: new Date().toISOString(),
        objetivos: nuevoExp.objetivos,
        tecnicasSeleccionadas: Array.from(nuevoExp.tecnicasSeleccionadas),
        sesiones: nuevoExp.sesiones,
        registrosSeguimiento: nuevoExp.registrosSeguimiento
    };
    try {
        localStorage.setItem(claveStorageCaso(codigoCaso), JSON.stringify(payload));
    } catch (err) {
        console.error("No se pudo guardar Módulo 4 importado:", err);
    }

    if (estadoMod4.casoActivo?.codigo === codigoCaso) {
        estadoMod4.sesionActivaId = nuevoExp.sesiones[0]?.id || null;
        estadoMod4.objetivoSeguimientoId = nuevoExp.objetivos[0]?.id || null;
        renderizarTodoModulo4();
    }
}

export function limpiarCacheMod4Memoria() {
    estadoMod4.expedientes.clear();
    estadoMod4.sesionActivaId = null;
    estadoMod4.objetivoSeguimientoId = null;
    estadoMod4.ensayosBorrador = [];
    renderizarEnsayosBorrador();
}