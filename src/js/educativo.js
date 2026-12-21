import { obtenerResumenFuncionesCasoActivo } from "./afc.js";
import { exportarDatosMod4Caso } from "./intervencion.js";
import {
    calcularMetricasImpacto,
    exportarGuionTallerPdf,
    exportarInformeEducativoPdf,
    exportarPlanEducativoPdf,
    generarSvgImpactoPrePost
} from "./exportar_mod5_pdf.js";

const CLAVE_EDU_PROYECTOS = "psico_app_edu_proyectos_v1";
const CLAVE_EDU_ULTIMO = "psico_app_edu_ultimo_v1";

const estadoMod5 = {
    catalogo: null,
    proyectos: new Map(),
    proyectoActivoCodigo: null,
    subtabActiva: "talleres",
    tallerActivoId: null
};

const PLANTILLAS_AJUSTE_POR_FUNCION = {
    r_neg_escape_social: {
        dimension: "Metodología y enseñanza",
        barrera: "Conductas de escape ante tareas académicas extensas o de alta dificultad ya iniciadas.",
        ajusteAula:
            "Fragmentar fichas en bloques breves, incorporar tarjeta visual de pausa funcional (FCT), iniciar con 2 consignas de alta probabilidad y evitar exclusión o tiempo fuera del aula.",
        pautaFamilia:
            "Replicar bloques cortos de tarea en casa con pausas predecibles y reforzar el pedido adecuado de ayuda."
    },
    r_neg_evitacion_social: {
        dimension: "Evaluación y calificación",
        barrera: "Evitación anticipatoria frente a evaluaciones, exposiciones públicas o demandas nuevas.",
        ajusteAula:
            "Anticipar actividades con agenda visual, ofrecer formatos alternativos de expresión (DUA) y graduar exposiciones empezando en parejas o grupos pequeños.",
        pautaFamilia:
            "Validar el nerviosismo sin respaldar la evitación escolar; ensayar brevemente en casa antes de evaluaciones."
    },
    r_pos_atencion: {
        dimension: "Regulación conductual y socioemocional",
        barrera: "Interrupciones frecuentes en aula mantenidas por acceso a atención del docente o pares.",
        ajusteAula:
            "Aplicar elogio específico en razón 4:1, protocolo Check-In/Check-Out (CICO), entrega de atención no contingente breve y extinción planificada de interrupciones menores.",
        pautaFamilia:
            "Dedicar tiempo de atención positiva estructurada diaria al completar metas de la tarjeta hogar-escuela (DBRC)."
    },
    r_pos_tangible: {
        dimension: "Acceso (entorno, tiempo, formato)",
        barrera: "Escaladas conductuales ante transiciones o retiro de materiales/actividades preferidas.",
        ajusteAula:
            "Usar tablero visual Primero-Después (Principio de Premack), avisos visuales de transición (5 y 2 min) y economía de fichas con canjes claros.",
        pautaFamilia:
            "Mantener rutinas visuales de transición similares en el hogar y acuerdos previos claros sobre uso de dispositivos."
    },
    r_pos_automatico: {
        dimension: "Acceso (entorno, tiempo, formato)",
        barrera: "Búsqueda sensorial o autorregulación motora/vocal que interfiere con tareas prolongadas.",
        ajusteAula:
            "Incluir pausas sensoriales programadas, ubicación estratégica con menor distracción y alternativas motoras compatibles durante trabajo en mesa.",
        pautaFamilia:
            "Asegurar rutinas de actividad física regular y respetar conductas regulatorias inocuas fuera de momentos de estudio."
    },
    funcion_elicitadora_clasica: {
        dimension: "Regulación conductual y socioemocional",
        barrera: "Reacciones emocionales o fisiológicas intensas elicitadas por estímulos escolares específicos.",
        ajusteAula:
            "Acordar una señal discreta de pausa preventiva ante precursores, mantener tono neutro sin reprimendas públicas y aplicar desescalada gradual.",
        pautaFamilia:
            "Practicar estrategias de regulación fisiológica en calma en casa y coordinar comunicación preventiva con tutoría."
    }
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

async function cargarCatalogoEducativo() {
    const resp = await fetch("../data/estrategias_educativas.json", { cache: "no-store" });
    if (!resp.ok) {
        throw new Error(`Error HTTP ${resp.status} al cargar estrategias_educativas.json.`);
    }
    return resp.json();
}

function cargarProyectosDesdeLocal() {
    estadoMod5.proyectos.clear();
    try {
        const crudo = localStorage.getItem(CLAVE_EDU_PROYECTOS);
        if (!crudo) return;
        const parsed = JSON.parse(crudo);
        if (!parsed || typeof parsed !== "object") return;

        for (const [codigo, proj] of Object.entries(parsed)) {
            estadoMod5.proyectos.set(codigo, {
                codigo: proj.codigo || codigo,
                nivel: proj.nivel || "Primaria",
                grupo: proj.grupo || "",
                destinatario: proj.destinatario || "Estudiantes",
                fechaAutorizacion: proj.fechaAutorizacion || fechaHoyIso(),
                estrategiasSeleccionadas: new Set(
                    Array.isArray(proj.estrategiasSeleccionadas) ? proj.estrategiasSeleccionadas : []
                ),
                talleres: Array.isArray(proj.talleres) ? proj.talleres : [],
                planAjustes: Array.isArray(proj.planAjustes) ? proj.planAjustes : [],
                impactoRegistros: Array.isArray(proj.impactoRegistros) ? proj.impactoRegistros : []
            });
        }
    } catch (err) {
        console.error("No se pudieron leer proyectos educativos locales:", err);
    }
}

function guardarProyectosEnLocal() {
    const serializable = {};
    for (const [codigo, proj] of estadoMod5.proyectos.entries()) {
        serializable[codigo] = {
            codigo: proj.codigo,
            nivel: proj.nivel,
            grupo: proj.grupo,
            destinatario: proj.destinatario,
            fechaAutorizacion: proj.fechaAutorizacion,
            estrategiasSeleccionadas: Array.from(proj.estrategiasSeleccionadas || []),
            talleres: proj.talleres || [],
            planAjustes: proj.planAjustes || [],
            impactoRegistros: proj.impactoRegistros || []
        };
    }

    try {
        localStorage.setItem(CLAVE_EDU_PROYECTOS, JSON.stringify(serializable));
        if (estadoMod5.proyectoActivoCodigo) {
            localStorage.setItem(CLAVE_EDU_ULTIMO, estadoMod5.proyectoActivoCodigo);
        } else {
            localStorage.removeItem(CLAVE_EDU_ULTIMO);
        }
        const badge = document.getElementById("badge-autoguardado-mod5");
        if (badge) {
            const hora = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            badge.textContent = `Guardado local (${hora})`;
        }
    } catch (err) {
        console.error("No se pudo guardar el Módulo 5 en localStorage:", err);
    }
}

function obtenerProyectoActivo() {
    if (!estadoMod5.proyectoActivoCodigo) return null;
    return estadoMod5.proyectos.get(estadoMod5.proyectoActivoCodigo) || null;
}

function obtenerTallerActivo() {
    const proj = obtenerProyectoActivo();
    if (!proj || proj.talleres.length === 0) {
        estadoMod5.tallerActivoId = null;
        return null;
    }
    if (!proj.talleres.some((t) => t.id === estadoMod5.tallerActivoId)) {
        estadoMod5.tallerActivoId = proj.talleres[0].id;
    }
    return proj.talleres.find((t) => t.id === estadoMod5.tallerActivoId) || null;
}

function obtenerEstrategiasSeleccionadasObjetos() {
    const proj = obtenerProyectoActivo();
    if (!proj || !estadoMod5.catalogo) return [];
    const setIds = proj.estrategiasSeleccionadas;
    return (estadoMod5.catalogo.estrategias || []).filter((e) => setIds.has(e.id));
}

function mostrarEstadoRespaldoEdu(clase, mensaje) {
    const box = document.getElementById("estado-respaldo-edu");
    if (!box) return;
    box.className = `alerta ${clase}`;
    box.textContent = mensaje;
}

function exportarProyectoEducativoJson() {
    const proj = obtenerProyectoActivo();
    if (!proj) return;

    const payload = {
        version: "1.0.0",
        tipo: "proyecto_educativo_psico_app",
        fechaExportacion: new Date().toISOString(),
        proyecto: {
            codigo: proj.codigo,
            nivel: proj.nivel,
            grupo: proj.grupo,
            destinatario: proj.destinatario,
            fechaAutorizacion: proj.fechaAutorizacion,
            estrategiasSeleccionadas: Array.from(proj.estrategiasSeleccionadas || []),
            talleres: proj.talleres || [],
            planAjustes: proj.planAjustes || [],
            impactoRegistros: proj.impactoRegistros || []
        }
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Proyecto_Educativo_${proj.codigo}_${fechaHoyIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    mostrarEstadoRespaldoEdu(
        "alerta-exito",
        `Respaldo descargado (${proj.codigo}): ${proj.talleres.length} taller(es), ${proj.planAjustes.length} ajuste(s) y ${proj.impactoRegistros.length} indicador(es) Pre/Post.`
    );
}

function importarProyectoEducativoJson(archivo) {
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => {
        try {
            const datos = JSON.parse(String(lector.result || "{}"));
            const raw = datos.tipo === "proyecto_educativo_psico_app" ? datos.proyecto : datos;
            if (!raw?.codigo) {
                throw new Error("El archivo no contiene un proyecto educativo válido.");
            }
            const codigo = String(raw.codigo).trim();
            const nuevoProj = {
                codigo,
                nivel: raw.nivel || "Primaria",
                grupo: raw.grupo || "Grupo importado",
                destinatario: raw.destinatario || "Estudiantes",
                fechaAutorizacion: raw.fechaAutorizacion || fechaHoyIso(),
                estrategiasSeleccionadas: new Set(
                    Array.isArray(raw.estrategiasSeleccionadas) ? raw.estrategiasSeleccionadas : []
                ),
                talleres: Array.isArray(raw.talleres) ? raw.talleres : [],
                planAjustes: Array.isArray(raw.planAjustes) ? raw.planAjustes : [],
                impactoRegistros: Array.isArray(raw.impactoRegistros) ? raw.impactoRegistros : []
            };
            estadoMod5.proyectos.set(codigo, nuevoProj);
            estadoMod5.proyectoActivoCodigo = codigo;
            estadoMod5.tallerActivoId = nuevoProj.talleres[0]?.id || null;
            guardarProyectosEnLocal();
            renderizarTodoModulo5();
            mostrarEstadoRespaldoEdu(
                "alerta-exito",
                `Proyecto educativo ${codigo} importado correctamente (${nuevoProj.talleres.length} taller(es), ${nuevoProj.planAjustes.length} ajuste(s), ${nuevoProj.impactoRegistros.length} indicador(es)).`
            );
        } catch (err) {
            mostrarEstadoRespaldoEdu("alerta-error", `No se pudo cargar el archivo JSON: ${err.message}`);
        }
    };
    lector.readAsText(archivo);
}

function cambiarSubtabMod5(subtab) {
    estadoMod5.subtabActiva = subtab;
    document.querySelectorAll(".btn-subtab-mod5").forEach((btn) => {
        btn.classList.toggle("activo", btn.dataset.subtabMod5 === subtab);
    });
    document.querySelectorAll(".subvista-mod5").forEach((sec) => {
        sec.classList.toggle("oculto", sec.id !== `subvista-mod5-${subtab}`);
    });
    if (subtab === "talleres") renderizarSubvistaTalleres();
    if (subtab === "estrategias") renderizarEstrategiasFiltradas();
    if (subtab === "plan") renderizarSubvistaPlan();
    if (subtab === "impacto") renderizarSubvistaImpacto();
}

function renderizarSelectorProyectos() {
    const sel = document.getElementById("select-proyectos-edu");
    const badgeActivo = document.getElementById("badge-proyecto-activo-edu");
    const panelMod5 = document.getElementById("panel-mod5");
    if (!sel) return;

    const codigos = Array.from(estadoMod5.proyectos.keys()).sort();
    sel.textContent = "";

    if (codigos.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Aún no hay aulas o proyectos guardados";
        sel.appendChild(opt);
    } else {
        for (const cod of codigos) {
            const p = estadoMod5.proyectos.get(cod);
            const opt = document.createElement("option");
            opt.value = cod;
            opt.textContent = `${p.codigo} (${p.nivel} – ${p.grupo} | ${p.destinatario})`;
            if (cod === estadoMod5.proyectoActivoCodigo) opt.selected = true;
            sel.appendChild(opt);
        }
    }

    const activo = obtenerProyectoActivo();
    if (badgeActivo) {
        if (activo) {
            badgeActivo.className = "badge badge-activo";
            badgeActivo.textContent = `Proyecto activo: ${activo.codigo} (${activo.nivel} – ${activo.grupo})`;
        } else {
            badgeActivo.className = "badge badge-pendiente";
            badgeActivo.textContent = "Sin proyecto educativo activo";
        }
    }

    if (panelMod5) {
        panelMod5.classList.toggle("oculto", !activo);
    }
}

// =========================================================================
// SUBVISTA 1: DISENADOR DE TALLERES PSICOEDUCATIVOS
// =========================================================================

function renderizarChecksEstrategiasParaBloque() {
    const cont = document.getElementById("btal-estrategias-checks");
    if (!cont) return;
    cont.textContent = "";

    const seleccionadas = obtenerEstrategiasSeleccionadasObjetos();
    if (seleccionadas.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent =
            "No has seleccionado estrategias en la pestaña 2 (Banco MTSS / DUA); puedes escribirlas abajo como técnica complementaria.";
        cont.appendChild(p);
        return;
    }

    for (const est of seleccionadas) {
        const label = document.createElement("label");
        label.className = "check-item chip-filtro";

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.name = "btal_est";
        chk.value = est.nombre;

        const span = document.createElement("span");
        span.textContent = est.nombre;

        label.append(chk, span);
        cont.appendChild(label);
    }
}

function renderizarSubvistaTalleres() {
    renderizarChecksEstrategiasParaBloque();

    const contTabs = document.getElementById("lista-tabs-talleres");
    const panelActivo = document.getElementById("panel-taller-activo");
    if (!contTabs || !panelActivo) return;

    const proj = obtenerProyectoActivo();
    const talleres = proj?.talleres || [];
    const activo = obtenerTallerActivo();

    contTabs.textContent = "";
    for (const tal of talleres) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tab-cadena ${tal.id === estadoMod5.tallerActivoId ? "activa" : ""}`;
        btn.textContent = `${tal.titulo} (${tal.bloques.length} mom.)`;
        btn.addEventListener("click", () => {
            estadoMod5.tallerActivoId = tal.id;
            renderizarSubvistaTalleres();
        });
        contTabs.appendChild(btn);
    }

    if (!activo) {
        panelActivo.classList.add("oculto");
        return;
    }

    panelActivo.classList.remove("oculto");
    const totalMin = activo.bloques.reduce((acc, b) => acc + (Number(b.duracion) || 0), 0);
    const metaMin = Number(activo.duracionMeta) || 60;

    document.getElementById("titulo-taller-activo").textContent = activo.titulo;
    document.getElementById("meta-taller-activo").textContent =
        `Eje: ${activo.eje} | Metodología: ${activo.metodologia} | Fecha: ${activo.fecha || "Sin fecha"} | Participantes: ${activo.participantes || "-"}`;

    const badgeTiempo = document.getElementById("resumen-tiempo-taller");
    badgeTiempo.textContent = `Tiempo: ${totalMin} / ${metaMin} min`;
    badgeTiempo.className = totalMin > metaMin ? "badge badge-pendiente" : "badge badge-activo";

    const boxObj = document.getElementById("objetivos-taller-activo");
    if (boxObj) {
        boxObj.textContent = "";
        const pGen = document.createElement("p");
        const sGen = document.createElement("strong");
        sGen.textContent = "Objetivo general: ";
        pGen.append(sGen, document.createTextNode(activo.objetivoGeneral || "-"));

        const pEsp = document.createElement("p");
        pEsp.style.marginTop = "4px";
        const sEsp = document.createElement("strong");
        sEsp.textContent = "Objetivo específico operativo: ";
        pEsp.append(sEsp, document.createTextNode(activo.objetivoEspecifico || "-"));

        boxObj.append(pGen, pEsp);
    }

    const contBloques = document.getElementById("lista-bloques-taller");
    contBloques.textContent = "";

    if (activo.bloques.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent =
            "Aún no hay momentos didácticos en este taller. Agrega el primero (Inicio y encuadre) en el formulario superior.";
        contBloques.appendChild(p);
        return;
    }

    activo.bloques.forEach((blq, idx) => {
        const card = document.createElement("article");
        card.className = "bloque-taller-card";

        const cab = document.createElement("div");
        cab.className = "instrumento-cabecera";

        const izq = document.createElement("div");
        izq.className = "badges-grupo";
        izq.style.alignItems = "center";

        const bMom = document.createElement("span");
        bMom.className = "badge badge-mtss-1";
        bMom.textContent = `${idx + 1}. ${blq.momento}`;

        const tit = document.createElement("h4");
        tit.textContent = `${blq.actividad} (${blq.duracion} min)`;

        izq.append(bMom, tit);

        const acciones = document.createElement("div");
        acciones.className = "acciones-inline";

        if (idx > 0) {
            const btnSubir = document.createElement("button");
            btnSubir.type = "button";
            btnSubir.className = "btn-secundario";
            btnSubir.style.padding = "3px 8px";
            btnSubir.style.fontSize = "0.78rem";
            btnSubir.textContent = "↑";
            btnSubir.title = "Subir momento";
            btnSubir.addEventListener("click", () => {
                [activo.bloques[idx - 1], activo.bloques[idx]] = [activo.bloques[idx], activo.bloques[idx - 1]];
                guardarProyectosEnLocal();
                renderizarSubvistaTalleres();
            });
            acciones.appendChild(btnSubir);
        }

        if (idx < activo.bloques.length - 1) {
            const btnBajar = document.createElement("button");
            btnBajar.type = "button";
            btnBajar.className = "btn-secundario";
            btnBajar.style.padding = "3px 8px";
            btnBajar.style.fontSize = "0.78rem";
            btnBajar.textContent = "↓";
            btnBajar.title = "Bajar momento";
            btnBajar.addEventListener("click", () => {
                [activo.bloques[idx], activo.bloques[idx + 1]] = [activo.bloques[idx + 1], activo.bloques[idx]];
                guardarProyectosEnLocal();
                renderizarSubvistaTalleres();
            });
            acciones.appendChild(btnBajar);
        }

        const btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-peligro";
        btnQuitar.style.padding = "3px 9px";
        btnQuitar.style.fontSize = "0.78rem";
        btnQuitar.textContent = "Quitar";
        btnQuitar.addEventListener("click", () => {
            activo.bloques.splice(idx, 1);
            guardarProyectosEnLocal();
            renderizarSubvistaTalleres();
        });
        acciones.appendChild(btnQuitar);

        cab.append(izq, acciones);

        const detConsigna = document.createElement("p");
        detConsigna.style.margin = "8px 0 6px 0";
        const sCons = document.createElement("strong");
        sCons.textContent = "Consigna / desarrollo: ";
        detConsigna.append(sCons, document.createTextNode(blq.consigna || "No especificada"));

        const meta = document.createElement("p");
        meta.className = "texto-suave";
        meta.textContent =
            `Estrategias: ${(blq.estrategias || []).join("; ") || "-"} | ` +
            `Materiales: ${blq.materiales || "-"} | ` +
            `Verificación: ${blq.indicador || "-"}`;

        card.append(cab, detConsigna, meta);
        contBloques.appendChild(card);
    });
}

// =========================================================================
// SUBVISTA 2: BANCO DE ESTRATEGIAS MTSS / PBIS Y DUA
// =========================================================================

function renderizarFiltrosEstrategias() {
    const contNiveles = document.getElementById("filtro-est-niveles");
    const contDest = document.getElementById("filtro-est-destinatarios");
    const selFoco = document.getElementById("filtro-est-foco");

    if (contNiveles && estadoMod5.catalogo?.niveles_mtss) {
        contNiveles.textContent = "";
        for (const [clave, info] of Object.entries(estadoMod5.catalogo.niveles_mtss)) {
            const label = document.createElement("label");
            label.className = "check-item chip-filtro";

            const chk = document.createElement("input");
            chk.type = "checkbox";
            chk.name = "est_nivel";
            chk.value = clave;
            chk.checked = true;
            chk.addEventListener("change", renderizarEstrategiasFiltradas);

            const span = document.createElement("span");
            span.textContent = info.etiqueta;

            label.append(chk, span);
            contNiveles.appendChild(label);
        }
    }

    if (contDest && estadoMod5.catalogo?.destinatarios) {
        contDest.textContent = "";
        for (const [clave, texto] of Object.entries(estadoMod5.catalogo.destinatarios)) {
            const label = document.createElement("label");
            label.className = "check-item chip-filtro";

            const chk = document.createElement("input");
            chk.type = "checkbox";
            chk.name = "est_dest";
            chk.value = clave;
            chk.checked = true;
            chk.addEventListener("change", renderizarEstrategiasFiltradas);

            const span = document.createElement("span");
            span.textContent = texto;

            label.append(chk, span);
            contDest.appendChild(label);
        }
    }

    if (selFoco && estadoMod5.catalogo?.focos) {
        selFoco.textContent = "";
        const optTodos = document.createElement("option");
        optTodos.value = "todos";
        optTodos.textContent = "Todos los focos educativos";
        selFoco.appendChild(optTodos);

        for (const [clave, texto] of Object.entries(estadoMod5.catalogo.focos)) {
            const opt = document.createElement("option");
            opt.value = clave;
            opt.textContent = texto;
            selFoco.appendChild(opt);
        }
    }
}

function renderizarEstrategiasFiltradas() {
    const contenedor = document.getElementById("lista-estrategias-mod5");
    const contador = document.getElementById("contador-est-seleccionadas");
    if (!contenedor || !estadoMod5.catalogo) return;

    const proj = obtenerProyectoActivo();
    const setSel = proj?.estrategiasSeleccionadas || new Set();
    if (contador) {
        contador.textContent = `${setSel.size} estrategia(s) seleccionada(s) para talleres`;
    }

    const nivelesMarcados = new Set(
        Array.from(document.querySelectorAll('input[name="est_nivel"]:checked')).map((el) => el.value)
    );
    const destMarcados = new Set(
        Array.from(document.querySelectorAll('input[name="est_dest"]:checked')).map((el) => el.value)
    );
    const foco = document.getElementById("filtro-est-foco")?.value || "todos";
    const termino = normalizarTexto(document.getElementById("filtro-est-busqueda")?.value.trim());

    const resultados = (estadoMod5.catalogo.estrategias || []).filter((est) => {
        if (!nivelesMarcados.has(est.nivel)) return false;
        if (foco !== "todos" && est.foco !== foco) return false;
        const coincideDest = (est.destinatarios || []).some((d) => destMarcados.has(d));
        if (!coincideDest) return false;

        if (termino) {
            const texto = normalizarTexto(`${est.nombre} ${est.descripcion} ${est.aplicacion_aula}`);
            if (!texto.includes(termino)) return false;
        }
        return true;
    });

    contenedor.textContent = "";
    if (resultados.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent = "Ninguna estrategia coincide con los filtros actuales. Activa más niveles o destinatarios.";
        contenedor.appendChild(p);
        return;
    }

    const dicNiveles = estadoMod5.catalogo.niveles_mtss || {};
    const dicFocos = estadoMod5.catalogo.focos || {};
    const dicDest = estadoMod5.catalogo.destinatarios || {};

    for (const est of resultados) {
        const infoNivel = dicNiveles[est.nivel] || { etiqueta: est.nivel, clase_badge: "badge-nivel" };
        const estaSel = setSel.has(est.id);

        const card = document.createElement("article");
        card.className = `tecnica-card ${estaSel ? "tecnica-seleccionada-edu" : ""}`.trim();

        const cab = document.createElement("div");
        cab.className = "instrumento-cabecera";

        const tit = document.createElement("h4");
        tit.textContent = est.nombre;

        const badges = document.createElement("div");
        badges.className = "badges-grupo";

        const bNiv = document.createElement("span");
        bNiv.className = `badge ${infoNivel.clase_badge}`;
        bNiv.textContent = infoNivel.etiqueta;

        const bFoco = document.createElement("span");
        bFoco.className = "badge badge-nivel";
        bFoco.textContent = dicFocos[est.foco] || est.foco;

        badges.append(bNiv, bFoco);
        cab.append(tit, badges);

        const desc = document.createElement("p");
        desc.style.margin = "8px 0 6px 0";
        desc.textContent = est.descripcion;

        const apl = document.createElement("p");
        apl.className = "texto-suave";
        apl.style.marginBottom = "8px";
        const sApl = document.createElement("strong");
        sApl.textContent = "Aplicación en aula / taller: ";
        apl.append(sApl, document.createTextNode(est.aplicacion_aula));

        const chipsDest = document.createElement("div");
        chipsDest.className = "badges-grupo";
        chipsDest.style.marginBottom = "8px";
        for (const d of est.destinatarios || []) {
            const chip = document.createElement("span");
            chip.className = "badge badge-nivel";
            chip.textContent = dicDest[d] || d;
            chipsDest.appendChild(chip);
        }

        const alerta = document.createElement("div");
        alerta.className = "alerta-tecnica-etica";
        const sEt = document.createElement("strong");
        sEt.textContent = "Consideración ética / pedagógica: ";
        alerta.append(sEt, document.createTextNode(est.alerta_etica));

        const pie = document.createElement("div");
        pie.className = "cabecera-seccion";
        pie.style.marginTop = "10px";
        pie.style.alignItems = "center";

        const ref = document.createElement("small");
        ref.className = "texto-suave";
        ref.textContent = `Ref.: ${est.referencia_apa}`;

        const btnSel = document.createElement("button");
        btnSel.type = "button";
        btnSel.className = estaSel ? "btn-edu-primario" : "btn-secundario";
        btnSel.style.padding = "6px 12px";
        btnSel.style.fontSize = "0.84rem";
        btnSel.textContent = estaSel
            ? "Seleccionada para talleres (quitar)"
            : "+ Seleccionar para talleres";
        btnSel.addEventListener("click", () => {
            if (!proj) return;
            if (setSel.has(est.id)) setSel.delete(est.id);
            else setSel.add(est.id);
            guardarProyectosEnLocal();
            renderizarEstrategiasFiltradas();
        });

        pie.append(ref, btnSel);
        card.append(cab, desc, apl, chipsDest, alerta, pie);
        contenedor.appendChild(card);
    }
}

// =========================================================================
// SUBVISTA 3: PLAN ESCOLAR Y AJUSTES RAZONABLES (PEI / PAI)
// =========================================================================

function precargarFormularioAjuste({ tipoPlan, dimension, barrera, ajusteAula, pautaFamilia, origenVinculo }) {
    const setVal = (id, v) => {
        const el = document.getElementById(id);
        if (el && v !== undefined) el.value = v;
    };
    setVal("aj-tipo-plan", tipoPlan || "Ajuste razonable individual (PEI / PAI)");
    setVal("aj-dimension", dimension || "Metodología y enseñanza");
    setVal("aj-barrera", barrera || "");
    setVal("aj-aula", ajusteAula || "");
    setVal("aj-familia", pautaFamilia || "");
    setVal("aj-origen-vinculo", origenVinculo || "");

    const alerta = document.getElementById("alerta-form-ajuste");
    if (alerta) {
        alerta.className = "alerta alerta-etica";
        alerta.textContent = `Borrador precargado desde ${origenVinculo}. Revisa, adapta al aula real y pulsa Agregar a la matriz del plan.`;
    }
    document.getElementById("form-ajuste-edu")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function consultarPuenteClinicoParaPlan() {
    const cont = document.getElementById("panel-puente-clinico-mod5");
    if (!cont) return;
    cont.classList.remove("oculto");
    cont.textContent = "";

    const resumenAfc = obtenerResumenFuncionesCasoActivo();
    if (!resumenAfc.codigoCaso) {
        const aviso = document.createElement("div");
        aviso.className = "alerta alerta-etica";
        aviso.textContent =
            "No hay un caso clínico individual activo en Inicio y resguardo. Puedes registrar ajustes escolares manualmente abajo, o activar un caso en Inicio si deseas importar su AFC y objetivos.";
        cont.appendChild(aviso);
        return;
    }

    const datosMod4 = exportarDatosMod4Caso(resumenAfc.codigoCaso);
    const objetivos = datosMod4.objetivos || [];

    const cab = document.createElement("div");
    cab.className = "alerta alerta-exito";
    cab.textContent =
        `Caso individual activo detectado: ${resumenAfc.codigoCaso} (${resumenAfc.funciones.length} función/es en AFC, ${objetivos.length} objetivo/s en Módulo 4). Selecciona cualquier elemento para precargar un ajuste escolar editable.`;
    cont.appendChild(cab);

    if (resumenAfc.funciones.length === 0 && objetivos.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent =
            "El caso activo aún no tiene eslabones en el Módulo 3 (AFC) ni objetivos en el Módulo 4.";
        cont.appendChild(p);
        return;
    }

    const grid = document.createElement("div");
    grid.className = "grid-puente-items";

    for (const func of resumenAfc.funciones) {
        const plantilla = PLANTILLAS_AJUSTE_POR_FUNCION[func.id] || {
            dimension: "Regulación conductual y socioemocional",
            barrera: `Conducta vinculada a: ${func.etiqueta}.`,
            ajusteAula: "Aplicar apoyos antecedentes predecibles, reforzamiento diferencial de conducta alternativa y coordinación con psicología.",
            pautaFamilia: "Mantener consistencia de contingencias positivas en el hogar."
        };

        const item = document.createElement("div");
        item.className = "item-puente-clinico";

        const badge = document.createElement("span");
        badge.className = "badge badge-func-escape";
        badge.textContent = `AFC: ${func.etiqueta} (${func.cantidad})`;

        const pDesc = document.createElement("p");
        pDesc.className = "texto-suave";
        pDesc.textContent = plantilla.ajusteAula;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-secundario";
        btn.style.fontSize = "0.8rem";
        btn.textContent = "+ Precargar ajuste desde esta función";
        btn.addEventListener("click", () => {
            precargarFormularioAjuste({
                tipoPlan: "Ajuste razonable individual (PEI / PAI)",
                dimension: plantilla.dimension,
                barrera: plantilla.barrera,
                ajusteAula: plantilla.ajusteAula,
                pautaFamilia: plantilla.pautaFamilia,
                origenVinculo: `AFC (${resumenAfc.codigoCaso}) – ${func.etiqueta}`
            });
        });

        item.append(badge, pDesc, btn);
        grid.appendChild(item);
    }

    for (const obj of objetivos) {
        const item = document.createElement("div");
        item.className = "item-puente-clinico";

        const badge = document.createElement("span");
        badge.className = "badge badge-enfoque-aba";
        badge.textContent = `Objetivo Mod. 4 (${obj.estado}) – ${obj.area}`;

        const pDesc = document.createElement("p");
        pDesc.className = "texto-suave";
        pDesc.textContent = obj.fraseCompleta;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-secundario";
        btn.style.fontSize = "0.8rem";
        btn.textContent = "+ Traducir objetivo a ajuste escolar";
        btn.addEventListener("click", () => {
            precargarFormularioAjuste({
                tipoPlan: "Ajuste razonable individual (PEI / PAI)",
                dimension: "Metodología y enseñanza",
                barrera: `Requiere apoyo escolar en: ${obj.area} (${obj.objetivoGeneral}).`,
                ajusteAula: `Facilitar en aula la meta operativa: ${obj.fraseCompleta} Aplicando condiciones y ayudas graduales acordadas.`,
                pautaFamilia: "Reforzar en casa los avances del objetivo escolar y reportar generalización en la agenda de comunicación.",
                origenVinculo: `Objetivo Mod. 4 (${resumenAfc.codigoCaso})`
            });
        });

        item.append(badge, pDesc, btn);
        grid.appendChild(item);
    }

    cont.appendChild(grid);
}

function renderizarSubvistaPlan() {
    const contenedor = document.getElementById("lista-ajustes-edu");
    if (!contenedor) return;
    contenedor.textContent = "";

    const proj = obtenerProyectoActivo();
    const lista = proj?.planAjustes || [];

    if (lista.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent =
            "Aún no hay acciones de plan escolar ni ajustes razonables registrados. Agrégalos arriba o impórtalos desde el puente clínico opcional.";
        contenedor.appendChild(p);
        return;
    }

    lista.forEach((aj, idx) => {
        const card = document.createElement("article");
        card.className = "ajuste-card";

        const cab = document.createElement("div");
        cab.className = "instrumento-cabecera";

        const badges = document.createElement("div");
        badges.className = "badges-grupo";

        const bTipo = document.createElement("span");
        bTipo.className = "badge badge-mtss-1";
        bTipo.textContent = aj.tipoPlan;

        const bDim = document.createElement("span");
        bDim.className = "badge badge-nivel";
        bDim.textContent = aj.dimension;

        const clasePill =
            aj.estado === "Consolidado"
                ? "estado-ui-Logrado"
                : aj.estado === "En aplicación"
                ? "estado-ui-Proceso"
                : "estado-ui-Inicio";
        const bEst = document.createElement("span");
        bEst.className = `estado-pill-ui ${clasePill}`;
        bEst.textContent = aj.estado;

        badges.append(bTipo, bDim, bEst);

        if (aj.origenVinculo) {
            const bOrig = document.createElement("span");
            bOrig.className = "badge badge-enfoque-aba";
            bOrig.textContent = aj.origenVinculo;
            badges.appendChild(bOrig);
        }

        const acciones = document.createElement("div");
        acciones.className = "acciones-inline";

        const selEst = document.createElement("select");
        selEst.style.fontSize = "0.8rem";
        selEst.style.padding = "3px 6px";
        for (const op of ["Planificado", "En aplicación", "Consolidado"]) {
            const o = document.createElement("option");
            o.value = op;
            o.textContent = op;
            if (aj.estado === op) o.selected = true;
            selEst.appendChild(o);
        }
        selEst.addEventListener("change", () => {
            aj.estado = selEst.value;
            guardarProyectosEnLocal();
            renderizarSubvistaPlan();
        });

        const btnDel = document.createElement("button");
        btnDel.type = "button";
        btnDel.className = "btn-peligro";
        btnDel.style.padding = "3px 9px";
        btnDel.style.fontSize = "0.78rem";
        btnDel.textContent = "Quitar";
        btnDel.addEventListener("click", () => {
            lista.splice(idx, 1);
            guardarProyectosEnLocal();
            renderizarSubvistaPlan();
        });

        acciones.append(selEst, btnDel);
        cab.append(badges, acciones);

        const grid = document.createElement("div");
        grid.className = "grid-ajuste-detalle";

        const crearCaja = (tit, txt) => {
            const box = document.createElement("div");
            box.className = "termino-box";
            const st = document.createElement("strong");
            st.textContent = tit;
            const p = document.createElement("p");
            p.textContent = txt || "No especificado";
            box.append(st, p);
            return box;
        };

        grid.append(
            crearCaja("Barrera / Necesidad", aj.barrera),
            crearCaja("Ajuste / Pauta en Aula", aj.ajusteAula),
            crearCaja("Pauta para Familia", aj.pautaFamilia),
            crearCaja("Responsable", aj.responsable)
        );

        card.append(cab, grid);
        contenedor.appendChild(card);
    });
}

// =========================================================================
// SUBVISTA 4: EVALUACION DE IMPACTO (PRE / POST Y GRAFICO SVG)
// =========================================================================

function renderizarSubvistaImpacto() {
    const contGraf = document.getElementById("contenedor-grafico-impacto-svg");
    const contTabla = document.getElementById("tabla-impacto-edu");
    if (!contGraf || !contTabla) return;

    const proj = obtenerProyectoActivo();
    const lista = proj?.impactoRegistros || [];

    contGraf.innerHTML = generarSvgImpactoPrePost(lista);

    contTabla.textContent = "";
    if (lista.length === 0) {
        const p = document.createElement("p");
        p.className = "texto-suave";
        p.textContent =
            "Aún no hay mediciones Pre / Post registradas. Completa el formulario superior para calcular variaciones y generar el gráfico comparativo.";
        contTabla.appendChild(p);
        return;
    }

    const tabla = document.createElement("table");
    tabla.className = "tabla-historial-seg";
    tabla.innerHTML = `
        <thead>
            <tr>
                <th>Indicador / Unidad</th>
                <th>Pretest</th>
                <th>Postest</th>
                <th>Variación / Resultado</th>
                <th>Cobertura</th>
                <th>Observaciones</th>
                <th>Acción</th>
            </tr>
        </thead>
    `;
    const tbody = document.createElement("tbody");

    lista.forEach((reg, idx) => {
        const m = calcularMetricasImpacto(reg);
        const tr = document.createElement("tr");

        const tdInd = document.createElement("td");
        const st = document.createElement("strong");
        st.textContent = reg.indicador;
        const sm = document.createElement("div");
        sm.className = "texto-suave";
        sm.style.fontSize = "0.78rem";
        sm.textContent = `${reg.unidad} | ${reg.fecha || "-"}`;
        tdInd.append(st, sm);

        const tdPre = document.createElement("td");
        tdPre.textContent = String(m.pre);

        const tdPost = document.createElement("td");
        tdPost.innerHTML = `<strong>${m.post}</strong>`;

        const tdVar = document.createElement("td");
        const pill = document.createElement("span");
        pill.className = `badge ${m.clase}`;
        pill.textContent = `${m.textoDelta} – ${m.resultado}`;
        tdVar.appendChild(pill);

        const tdCob = document.createElement("td");
        tdCob.textContent = `N=${reg.participantesN || "-"} | ${reg.sesionesEjecutadas || 1} ses.`;

        const tdObs = document.createElement("td");
        tdObs.textContent = reg.observaciones || "-";

        const tdAcc = document.createElement("td");
        const btnDel = document.createElement("button");
        btnDel.type = "button";
        btnDel.className = "btn-peligro";
        btnDel.style.padding = "3px 8px";
        btnDel.style.fontSize = "0.78rem";
        btnDel.textContent = "Borrar";
        btnDel.addEventListener("click", () => {
            lista.splice(idx, 1);
            guardarProyectosEnLocal();
            renderizarSubvistaImpacto();
        });
        tdAcc.appendChild(btnDel);

        tr.append(tdInd, tdPre, tdPost, tdVar, tdCob, tdObs, tdAcc);
        tbody.appendChild(tr);
    });

    tabla.appendChild(tbody);
    contTabla.appendChild(tabla);
}

function renderizarTodoModulo5() {
    renderizarSelectorProyectos();
    renderizarSubvistaTalleres();
    renderizarEstrategiasFiltradas();
    renderizarSubvistaPlan();
    renderizarSubvistaImpacto();
}

export function limpiarCacheMod5Memoria() {
    estadoMod5.proyectos.clear();
    estadoMod5.proyectoActivoCodigo = null;
    estadoMod5.tallerActivoId = null;
    renderizarTodoModulo5();
}

export async function inicializarModulo5() {
    const inputAut = document.getElementById("edu-fecha-aut");
    if (inputAut) inputAut.value = fechaHoyIso();
    const inputFechaTal = document.getElementById("tal-fecha");
    if (inputFechaTal) inputFechaTal.value = fechaHoyIso();
    const inputFechaImp = document.getElementById("imp-fecha");
    if (inputFechaImp) inputFechaImp.value = fechaHoyIso();

    document.querySelectorAll(".btn-subtab-mod5").forEach((btn) => {
        btn.addEventListener("click", () => cambiarSubtabMod5(btn.dataset.subtabMod5));
    });

    // Respaldo .json y exportacion PDF del Modulo 5
    document.getElementById("btn-exportar-edu-json")?.addEventListener("click", exportarProyectoEducativoJson);
    const inputImpEdu = document.getElementById("input-importar-edu-json");
    document.getElementById("btn-importar-edu-json")?.addEventListener("click", () => inputImpEdu?.click());
    inputImpEdu?.addEventListener("change", (ev) => {
        const archivo = ev.target.files?.[0];
        if (archivo) importarProyectoEducativoJson(archivo);
        ev.target.value = "";
    });

    const dispararPdfPlan = () => {
        const proj = obtenerProyectoActivo();
        if (proj) exportarPlanEducativoPdf({ proyecto: proj });
    };
    document.getElementById("btn-pdf-plan-edu")?.addEventListener("click", dispararPdfPlan);
    document.getElementById("btn-pdf-plan-edu-tabla")?.addEventListener("click", dispararPdfPlan);

    document.getElementById("btn-pdf-consolidado-edu")?.addEventListener("click", () => {
        const proj = obtenerProyectoActivo();
        if (!proj) return;
        exportarInformeEducativoPdf({
            proyecto: proj,
            estrategiasObjetos: obtenerEstrategiasSeleccionadasObjetos()
        });
    });

    // Gestion de proyectos o aulas
    const mostrarEstadoProj = (clase, texto) => {
        const box = document.getElementById("estado-proyecto-edu");
        if (!box) return;
        box.className = `alerta ${clase}`;
        box.textContent = texto;
    };

    document.getElementById("form-proyecto-edu")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const codigo = document.getElementById("edu-codigo").value.trim();
        const nivel = document.getElementById("edu-nivel").value;
        const grupo = document.getElementById("edu-grupo").value.trim();
        const destinatario = document.getElementById("edu-destinatario").value;
        const fechaAutorizacion = document.getElementById("edu-fecha-aut").value || fechaHoyIso();
        const autOk = document.getElementById("edu-autorizacion-ok").checked;

        if (!codigo || !grupo || !autOk) {
            mostrarEstadoProj(
                "alerta-error",
                "Completa el código institucional/aula, el grado o grupo y confirma la autorización institucional."
            );
            return;
        }

        const existente = estadoMod5.proyectos.get(codigo);
        const proyecto = existente
            ? { ...existente, nivel, grupo, destinatario, fechaAutorizacion }
            : {
                  codigo,
                  nivel,
                  grupo,
                  destinatario,
                  fechaAutorizacion,
                  estrategiasSeleccionadas: new Set(),
                  talleres: [],
                  planAjustes: [],
                  impactoRegistros: []
              };

        estadoMod5.proyectos.set(codigo, proyecto);
        estadoMod5.proyectoActivoCodigo = codigo;
        estadoMod5.tallerActivoId = proyecto.talleres[0]?.id || null;

        guardarProyectosEnLocal();
        renderizarTodoModulo5();
        mostrarEstadoProj(
            "alerta-exito",
            `Proyecto educativo ${codigo} activado y guardado localmente. Ya puedes gestionar talleres, estrategias, ajustes e impacto.`
        );
    });

    document.getElementById("btn-abrir-proyecto-edu")?.addEventListener("click", () => {
        const codigoSel = document.getElementById("select-proyectos-edu")?.value;
        if (!codigoSel || !estadoMod5.proyectos.has(codigoSel)) return;
        const proj = estadoMod5.proyectos.get(codigoSel);
        estadoMod5.proyectoActivoCodigo = codigoSel;
        estadoMod5.tallerActivoId = proj.talleres[0]?.id || null;
        guardarProyectosEnLocal();
        renderizarTodoModulo5();
        mostrarEstadoProj("alerta-exito", `Proyecto ${codigoSel} cargado desde el almacenamiento local.`);
    });

    document.getElementById("btn-eliminar-proyecto-edu")?.addEventListener("click", () => {
        const codigoSel = document.getElementById("select-proyectos-edu")?.value;
        if (!codigoSel || !estadoMod5.proyectos.has(codigoSel)) return;
        if (!window.confirm(`¿Eliminar el proyecto educativo ${codigoSel} y todos sus registros locales?`)) return;
        estadoMod5.proyectos.delete(codigoSel);
        if (estadoMod5.proyectoActivoCodigo === codigoSel) {
            const siguiente = Array.from(estadoMod5.proyectos.keys())[0] || null;
            estadoMod5.proyectoActivoCodigo = siguiente;
            estadoMod5.tallerActivoId = siguiente ? estadoMod5.proyectos.get(siguiente).talleres[0]?.id || null : null;
        }
        guardarProyectosEnLocal();
        renderizarTodoModulo5();
        mostrarEstadoProj("alerta-etica", `Proyecto ${codigoSel} eliminado del navegador.`);
    });

    // Crear taller
    document.getElementById("form-nuevo-taller")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const proj = obtenerProyectoActivo();
        const alerta = document.getElementById("alerta-form-taller");
        if (!proj) return;

        const titulo = document.getElementById("tal-titulo").value.trim();
        const objetivoGeneral = document.getElementById("tal-obj-general").value.trim();
        const objetivoEspecifico = document.getElementById("tal-obj-especifico").value.trim();

        if (!titulo || !objetivoGeneral || !objetivoEspecifico) {
            alerta.className = "alerta alerta-error";
            alerta.textContent = "Completa el título del taller, el objetivo general y el objetivo específico operativo.";
            return;
        }

        const nuevoTaller = {
            id: `tal-${Date.now()}`,
            titulo,
            eje: document.getElementById("tal-eje").value,
            metodologia: document.getElementById("tal-metodologia").value,
            fecha: document.getElementById("tal-fecha").value || fechaHoyIso(),
            duracionMeta: Number(document.getElementById("tal-duracion-meta").value) || 60,
            participantes: document.getElementById("tal-participantes").value.trim(),
            objetivoGeneral,
            objetivoEspecifico,
            bloques: []
        };

        proj.talleres.push(nuevoTaller);
        estadoMod5.tallerActivoId = nuevoTaller.id;
        e.target.reset();
        if (inputFechaTal) inputFechaTal.value = fechaHoyIso();
        document.getElementById("tal-duracion-meta").value = "60";

        alerta.className = "alerta alerta-exito";
        alerta.textContent = `Taller “${titulo}” creado. Ahora agrega sus momentos didácticos abajo.`;

        guardarProyectosEnLocal();
        renderizarSubvistaTalleres();
    });

    // Agregar momento didactico al taller activo
    document.getElementById("form-bloque-taller")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const activo = obtenerTallerActivo();
        const alerta = document.getElementById("alerta-bloque-taller");
        if (!activo) return;

        const actividad = document.getElementById("btal-actividad").value.trim();
        const duracion = Number(document.getElementById("btal-duracion").value) || 0;
        const consigna = document.getElementById("btal-consigna").value.trim();

        if (!actividad || duracion <= 0 || !consigna) {
            alerta.className = "alerta alerta-error";
            alerta.textContent = "Completa el nombre de la actividad, una duración mayor a 0 y la consigna operativa.";
            return;
        }

        const estrategiasMarcadas = Array.from(
            document.querySelectorAll('input[name="btal_est"]:checked')
        ).map((el) => el.value);
        const extra = document.getElementById("btal-estrategia-extra").value.trim();
        if (extra) estrategiasMarcadas.push(extra);

        activo.bloques.push({
            momento: document.getElementById("btal-momento").value,
            actividad,
            duracion,
            materiales: document.getElementById("btal-materiales").value.trim(),
            estrategias: estrategiasMarcadas,
            consigna,
            indicador: document.getElementById("btal-indicador").value.trim()
        });

        e.target.reset();
        document.getElementById("btal-duracion").value = "15";
        alerta.className = "alerta alerta-exito";
        alerta.textContent = `Momento agregado al taller “${activo.titulo}”.`;

        guardarProyectosEnLocal();
        renderizarSubvistaTalleres();
    });

    document.getElementById("btn-pdf-taller-activo")?.addEventListener("click", () => {
        const proj = obtenerProyectoActivo();
        const taller = obtenerTallerActivo();
        if (!proj || !taller) return;
        exportarGuionTallerPdf({ proyecto: proj, taller });
    });

    document.getElementById("btn-eliminar-taller")?.addEventListener("click", () => {
        const proj = obtenerProyectoActivo();
        if (!proj) return;
        const idx = proj.talleres.findIndex((t) => t.id === estadoMod5.tallerActivoId);
        if (idx === -1) return;
        proj.talleres.splice(idx, 1);
        estadoMod5.tallerActivoId = proj.talleres[0]?.id || null;
        guardarProyectosEnLocal();
        renderizarSubvistaTalleres();
    });

    // Filtros del banco de estrategias
    document.getElementById("filtro-est-foco")?.addEventListener("change", renderizarEstrategiasFiltradas);
    document.getElementById("filtro-est-busqueda")?.addEventListener("input", renderizarEstrategiasFiltradas);
    document.getElementById("btn-limpiar-filtros-est")?.addEventListener("click", () => {
        document.querySelectorAll('input[name="est_nivel"]').forEach((c) => (c.checked = true));
        document.querySelectorAll('input[name="est_dest"]').forEach((c) => (c.checked = true));
        const f = document.getElementById("filtro-est-foco");
        const b = document.getElementById("filtro-est-busqueda");
        if (f) f.value = "todos";
        if (b) b.value = "";
        renderizarEstrategiasFiltradas();
    });

    // Subvista 3: Puente clinico y Matriz de Ajustes
    document.getElementById("btn-cargar-puente-clinico-mod5")?.addEventListener("click", consultarPuenteClinicoParaPlan);

    document.getElementById("form-ajuste-edu")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const proj = obtenerProyectoActivo();
        const alerta = document.getElementById("alerta-form-ajuste");
        if (!proj) return;

        const barrera = document.getElementById("aj-barrera").value.trim();
        const ajusteAula = document.getElementById("aj-aula").value.trim();

        if (!barrera || !ajusteAula) {
            alerta.className = "alerta alerta-error";
            alerta.textContent = "Completa al menos la barrera detectada y el ajuste operativo para el aula.";
            return;
        }

        proj.planAjustes.push({
            id: `aj-${Date.now()}`,
            tipoPlan: document.getElementById("aj-tipo-plan").value,
            dimension: document.getElementById("aj-dimension").value,
            barrera,
            ajusteAula,
            pautaFamilia: document.getElementById("aj-familia").value.trim(),
            responsable: document.getElementById("aj-responsable").value.trim() || "Equipo docente y psicología",
            estado: document.getElementById("aj-estado").value,
            origenVinculo: document.getElementById("aj-origen-vinculo").value.trim()
        });

        e.target.reset();
        document.getElementById("aj-origen-vinculo").value = "";
        alerta.className = "alerta alerta-exito";
        alerta.textContent = "Acción / ajuste razonable guardado en la matriz del proyecto.";

        guardarProyectosEnLocal();
        renderizarSubvistaPlan();
    });

    // Subvista 4: Evaluacion de Impacto Pre / Post
    document.getElementById("form-impacto-edu")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const proj = obtenerProyectoActivo();
        const alerta = document.getElementById("alerta-form-impacto");
        if (!proj) return;

        const indicador = document.getElementById("imp-indicador").value.trim();
        const preRaw = document.getElementById("imp-pre").value;
        const postRaw = document.getElementById("imp-post").value;

        if (!indicador || preRaw === "" || postRaw === "") {
            alerta.className = "alerta alerta-error";
            alerta.textContent = "Completa el nombre del indicador, el valor Pretest y el valor Postest.";
            return;
        }

        proj.impactoRegistros.push({
            id: `imp-${Date.now()}`,
            fecha: document.getElementById("imp-fecha").value || fechaHoyIso(),
            indicador,
            unidad: document.getElementById("imp-unidad").value,
            direccion: document.getElementById("imp-direccion").value,
            valorPre: Number(preRaw),
            valorPost: Number(postRaw),
            participantesN: Number(document.getElementById("imp-participantes").value) || null,
            sesionesEjecutadas: Number(document.getElementById("imp-sesiones").value) || 1,
            observaciones: document.getElementById("imp-observaciones").value.trim()
        });

        e.target.reset();
        if (inputFechaImp) inputFechaImp.value = fechaHoyIso();
        document.getElementById("imp-sesiones").value = "1";
        alerta.className = "alerta alerta-exito";
        alerta.textContent = "Indicador Pre / Post guardado y gráfico comparativo actualizado.";

        guardarProyectosEnLocal();
        renderizarSubvistaImpacto();
    });

    // Carga de catalogo JSON y restauracion local
    const resumen = document.getElementById("resumen-catalogo-mod5");
    try {
        estadoMod5.catalogo = await cargarCatalogoEducativo();
        renderizarFiltrosEstrategias();
        cargarProyectosDesdeLocal();

        const ultimo = localStorage.getItem(CLAVE_EDU_ULTIMO);
        if (ultimo && estadoMod5.proyectos.has(ultimo)) {
            estadoMod5.proyectoActivoCodigo = ultimo;
            estadoMod5.tallerActivoId = estadoMod5.proyectos.get(ultimo).talleres[0]?.id || null;
        }

        cambiarSubtabMod5("talleres");
        renderizarTodoModulo5();

        if (resumen) {
            resumen.className = "alerta alerta-exito";
            resumen.textContent = `Módulo 5 listo: ${estadoMod5.catalogo.estrategias.length} estrategias educativas cargadas (MTSS Niveles 1-3 y DUA; esquema v${estadoMod5.catalogo.version_esquema}).`;
        }
    } catch (error) {
        if (resumen) {
            resumen.className = "alerta alerta-error";
            resumen.textContent =
                "No se pudo cargar data/estrategias_educativas.json. Verifica que el archivo exista y tenga sintaxis JSON válida.";
        }
        console.error(error);
    }
}