const ROLES_VALIDOS = new Set(["nuclear", "complementario", "diferencial"]);
const PRIORIDAD_ROL = { nuclear: 1, complementario: 2, diferencial: 3, general: 4 };

const ETIQUETAS_EQUIVALENCIA = {
    capacidad_intelectual: "Escalas generales de inteligencia",
    conducta_adaptativa: "Escalas de conducta adaptativa",
    atencion_cancelacion: "Pruebas de atencion selectiva y cancelacion",
    escalas_especificas_tdah: "Escalas especificas de sintomas de TDAH",
    banda_ancha_infantojuvenil: "Escalas de banda ancha socioemocional y conductual",
    ansiedad_estado_rasgo: "Inventarios de ansiedad estado-rasgo (STAI/IDARE)",
    depresion_autoinforme: "Autoinformes de sintomatologia depresiva",
    competencia_matematica_temprana: "Baterias de competencia matematica temprana"
};

function normalizarTexto(texto) {
    return (texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

export async function cargarCatalogoInstrumentos() {
    const respuesta = await fetch("../data/instrumentos.json", { cache: "no-store" });
    if (!respuesta.ok) {
        throw new Error(`Error HTTP ${respuesta.status} al leer el catálogo.`);
    }
    const datos = await respuesta.json();
    if (!Array.isArray(datos.instrumentos)) {
        throw new Error("El archivo instrumentos.json no contiene una lista válida.");
    }
    return datos;
}

export function validarCatalogo(datos) {
    const advertencias = [];
    const clavesDsm = new Set(Object.keys(datos.categorias_dsm5tr || {}));
    const clavesDominios = new Set(Object.keys(datos.dominios_evaluativos || {}));

    for (const inst of datos.instrumentos || []) {
        if (inst.edad_min_meses > inst.edad_max_meses) {
            advertencias.push(`${inst.sigla}: edad_min_meses es mayor que edad_max_meses.`);
        }

        for (const dom of inst.dominios || []) {
            if (!clavesDominios.has(dom)) {
                advertencias.push(`${inst.sigla}: el dominio "${dom}" no existe en dominios_evaluativos.`);
            }
        }

        const matriz = inst.matriz_hipotesis || {};
        if (Object.keys(matriz).length === 0) {
            advertencias.push(`${inst.sigla}: no tiene ninguna hipótesis definida en matriz_hipotesis.`);
        }

        for (const [hipotesis, regla] of Object.entries(matriz)) {
            if (!clavesDsm.has(hipotesis)) {
                advertencias.push(`${inst.sigla}: la hipótesis "${hipotesis}" no existe en categorias_dsm5tr.`);
            }
            if (!ROLES_VALIDOS.has(regla.rol)) {
                advertencias.push(`${inst.sigla} (${hipotesis}): rol "${regla.rol}" inválido.`);
            }
        }
    }

    return advertencias;
}

function rolPermitido(rol, alcance) {
    if (alcance === "solo_nuclear") return rol === "nuclear";
    if (alcance === "nuclear_y_complementario") {
        return rol === "nuclear" || rol === "complementario";
    }
    return true;
}

function detectarSolapamientos(recomendados) {
    const grupos = new Map();
    const todos = [...recomendados[1], ...recomendados[2], ...recomendados[3]];

    for (const inst of todos) {
        if (!inst.grupo_equivalencia) continue;
        if (!grupos.has(inst.grupo_equivalencia)) {
            grupos.set(inst.grupo_equivalencia, []);
        }
        grupos.get(inst.grupo_equivalencia).push(inst.sigla);
    }

    const alertas = [];
    for (const [claveGrupo, siglas] of grupos.entries()) {
        if (siglas.length > 1) {
            const nombreGrupo = ETIQUETAS_EQUIVALENCIA[claveGrupo] || claveGrupo;
            alertas.push(
                `${nombreGrupo}: aparecen ${siglas.join(" y ")}. Elige una sola según baremos locales y perfil del caso para evitar sobre-evaluación.`
            );
        }
    }
    return alertas;
}

export function recomendarInstrumentos(listaInstrumentos, perfil) {
    const recomendados = { 1: [], 2: [], 3: [] };
    const descartados = [];
    const termino = normalizarTexto(perfil.busqueda?.trim());

    for (const inst of listaInstrumentos) {
        const motivosDescarte = [];
        const matriz = inst.matriz_hipotesis || {};
        const dominiosInst = inst.dominios || [];

        if (termino) {
            const textoBuscable = normalizarTexto(
                `${inst.sigla} ${inst.nombre} ${inst.autores_o_editorial}`
            );
            if (!textoBuscable.includes(termino)) {
                motivosDescarte.push(`no coincide con la búsqueda "${perfil.busqueda.trim()}"`);
            }
        }

        if (perfil.edadMeses < inst.edad_min_meses || perfil.edadMeses > inst.edad_max_meses) {
            motivosDescarte.push(
                `fuera de rango etario (${inst.edad_min_meses} a ${inst.edad_max_meses} meses)`
            );
        }

        if (perfil.proposito !== "todos" && !(inst.propositos || []).includes(perfil.proposito)) {
            motivosDescarte.push(`no coincide con el propósito (${perfil.proposito})`);
        }

        let nivelEfectivo = [1, 2, 3].includes(inst.nivel_general) ? inst.nivel_general : 2;
        let rolEfectivo = "general";
        let justificacionEfectiva = "Seleccionado por compatibilidad general de edad, propósito y dominio.";

        if (perfil.hipotesisDsm !== "todos") {
            const reglaHipotesis = matriz[perfil.hipotesisDsm];
            if (!reglaHipotesis) {
                motivosDescarte.push("no está indicado para la hipótesis o foco seleccionado");
            } else if (!rolPermitido(reglaHipotesis.rol, perfil.alcanceHipotesis)) {
                motivosDescarte.push(
                    `su rol en este foco es ${reglaHipotesis.rol} (excluido por el filtro de precisión)`
                );
            } else {
                rolEfectivo = reglaHipotesis.rol;
                nivelEfectivo = [1, 2, 3].includes(reglaHipotesis.nivel) ? reglaHipotesis.nivel : nivelEfectivo;
                justificacionEfectiva = reglaHipotesis.justificacion || justificacionEfectiva;
            }
        }

        if (perfil.dominio !== "todos" && !dominiosInst.includes(perfil.dominio)) {
            motivosDescarte.push("no cubre el dominio funcional seleccionado");
        }

        if (inst.requiere_acreditacion_editorial && !perfil.acreditadoComercial) {
            motivosDescarte.push("requiere acreditación editorial");
        }

        if (perfil.informantes.length === 0) {
            motivosDescarte.push("no se seleccionó ninguna fuente o informante");
        } else {
            const hayCoincidenciaInformante = (inst.informantes || []).some((inf) =>
                perfil.informantes.includes(inf)
            );
            if (!hayCoincidenciaInformante) {
                motivosDescarte.push("sin fuentes o informantes compatibles");
            }
        }

        if (motivosDescarte.length > 0) {
            descartados.push({
                sigla: inst.sigla,
                nombre: inst.nombre,
                motivos: motivosDescarte
            });
        } else {
            recomendados[nivelEfectivo].push({
                ...inst,
                rolEfectivo,
                justificacionEfectiva
            });
        }
    }

    for (const nivel of [1, 2, 3]) {
        recomendados[nivel].sort(
            (a, b) => (PRIORIDAD_ROL[a.rolEfectivo] || 9) - (PRIORIDAD_ROL[b.rolEfectivo] || 9)
        );
    }

    const alertasSolapamiento = detectarSolapamientos(recomendados);
    return { recomendados, descartados, alertasSolapamiento };
}