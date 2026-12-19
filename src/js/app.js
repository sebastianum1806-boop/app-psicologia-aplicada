import {
    cargarCatalogoInstrumentos,
    recomendarInstrumentos,
    validarCatalogo
} from "./recomendador.js";
import { inicializarAfc, sincronizarCasoAfc } from "./afc.js";
import { inicializarModulo4, sincronizarCasoModulo4 } from "./intervencion.js";
const estado = {
    casoActivo: null,
    catalogo: null
};


const ETIQUETAS_NIVEL = {
    1: "Nivel 1 - Entrada, entrevista y tamizaje",
    2: "Nivel 2 - Núcleo evaluativo comprensivo",
    3: "Nivel 3 - Profundización diferencial especializada"
};

const ETIQUETAS_INFORMANTE = {
    evaluacion_directa: "Evaluación directa",
    autorreporte: "Autorreporte",
    cuidadores: "Cuidadores",
    docente: "Docente"
};

const ETIQUETAS_ROL = {
    nuclear: "Rol: Nuclear",
    complementario: "Rol: Complementario",
    diferencial: "Rol: Descarte diferencial",
    general: "Coincidencia general"
};

function cambiarVista(nombreVista) {
    document.querySelectorAll(".vista").forEach((seccion) => {
        seccion.classList.toggle("visible", seccion.id === `vista-${nombreVista}`);
    });

    document.querySelectorAll(".nav-btn").forEach((boton) => {
        boton.classList.toggle("activo", boton.dataset.vista === nombreVista);
    });
}

function poblarSelectDesdeDiccionario(idSelect, diccionario, etiquetaTodos) {
    const select = document.getElementById(idSelect);
    if (!select || !diccionario) return false;

    select.textContent = "";
    const opcionTodos = document.createElement("option");
    opcionTodos.value = "todos";
    opcionTodos.textContent = etiquetaTodos;
    select.appendChild(opcionTodos);

    for (const [clave, etiqueta] of Object.entries(diccionario)) {
        const opcion = document.createElement("option");
        opcion.value = clave;
        opcion.textContent = etiqueta;
        select.appendChild(opcion);
    }
    return true;
}

function actualizarEstadoSuperior() {
    const elCaso = document.getElementById("estado-caso");
    const elBadge = document.getElementById("badge-consentimiento");
    const bloqueo = document.getElementById("bloqueo-recomendador");
    const panel = document.getElementById("panel-recomendador");

    if (!estado.casoActivo) {
        elCaso.textContent = "Sin caso activo en sesión";
        elBadge.textContent = "Consentimiento pendiente";
        elBadge.className = "badge badge-pendiente";
        bloqueo.classList.remove("oculto");
        panel.classList.add("oculto");
        sincronizarCasoAfc(null);
        sincronizarCasoModulo4(null);
        return;
    }

    const { codigo, edadAnios, edadMesesExtra, edadTotalMeses, fechaConsentimiento } = estado.casoActivo;
    elCaso.textContent = `Caso: ${codigo} (${edadAnios} años, ${edadMesesExtra} m. / ${edadTotalMeses} meses)`;
    elBadge.textContent = `Consentimiento registrado (${fechaConsentimiento})`;
    elBadge.className = "badge badge-activo";
    bloqueo.classList.add("oculto");
    panel.classList.remove("oculto");
    sincronizarCasoAfc(estado.casoActivo);
    sincronizarCasoModulo4(estado.casoActivo);
}

function crearTarjetaInstrumento(inst) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-instrumento";

    const cabecera = document.createElement("div");
    cabecera.className = "instrumento-cabecera";

    const titulo = document.createElement("h4");
    titulo.textContent = `${inst.sigla} - ${inst.nombre}`;

    const grupoBadges = document.createElement("div");
    grupoBadges.className = "badges-grupo";

    const badgeRol = document.createElement("span");
    const claseRol = ["nuclear", "complementario", "diferencial"].includes(inst.rolEfectivo)
        ? `badge-${inst.rolEfectivo}`
        : "badge-nivel";
    badgeRol.className = `badge ${claseRol}`;
    badgeRol.textContent = ETIQUETAS_ROL[inst.rolEfectivo] || inst.rolEfectivo;

    const badgeLicencia = document.createElement("span");
    badgeLicencia.className = "badge badge-nivel";
    badgeLicencia.textContent = inst.tipo_licencia.replaceAll("_", " ");

    grupoBadges.append(badgeRol, badgeLicencia);
    cabecera.append(titulo, grupoBadges);

    const justificacion = document.createElement("p");
    justificacion.className = "justificacion-clinica";
    justificacion.textContent = inst.justificacionEfectiva;

    const fuentesLegibles = inst.informantes.map((f) => ETIQUETAS_INFORMANTE[f] || f);
    const dicDom = estado.catalogo?.dominios_evaluativos || {};
    const domLegibles = (inst.dominios || []).map((k) => dicDom[k] || k);

    const meta = document.createElement("p");
    meta.className = "instrumento-meta";
    meta.textContent =
        `Autores/Editorial: ${inst.autores_o_editorial} | ` +
        `Fuentes: ${fuentesLegibles.join(", ")} | ` +
        `Tiempo aprox.: ${inst.tiempo_estimado_min} min | ` +
        `Rango: ${inst.edad_min_meses} a ${inst.edad_max_meses} meses`;

    const etiquetas = document.createElement("p");
    etiquetas.className = "instrumento-meta";
    etiquetas.textContent = `Dominios cubiertos: ${domLegibles.join("; ")}.`;

    const alerta = document.createElement("div");
    alerta.className = "alerta alerta-etica";
    const notasAlerta = [inst.alerta_interpretacion];
    if (!inst.baremos_locales_verificados) {
        notasAlerta.push("Baremos locales aún no verificados en el catálogo.");
    }
    alerta.textContent = notasAlerta.join(" ");

    const cita = document.createElement("p");
    cita.className = "instrumento-cita";
    cita.textContent = `Referencia: ${inst.referencia_apa}`;

    tarjeta.append(cabecera, justificacion, meta, etiquetas, alerta, cita);
    return tarjeta;
}

function renderizarResultados({ recomendados, descartados, alertasSolapamiento = [] }) {
    const contenedor = document.getElementById("resultados-recomendador");
    contenedor.textContent = "";

    const totalSugeridos =
        recomendados[1].length + recomendados[2].length + recomendados[3].length;

    const avisoProfesional = document.createElement("div");
    avisoProfesional.className = "alerta alerta-etica";
    avisoProfesional.textContent =
        "Material de apoyo a la decisión profesional: los roles y niveles orientan la planificación evaluativa, pero la selección final, la verificación de baremos y el juicio clínico recaen exclusivamente en el evaluador.";
    contenedor.appendChild(avisoProfesional);
    if (alertasSolapamiento.length > 0) {
        const cajaSolapamiento = document.createElement("div");
        cajaSolapamiento.className = "alerta alerta-etica";
        cajaSolapamiento.textContent = `Control de redundancia: ${alertasSolapamiento.join(" | ")}`;
        contenedor.appendChild(cajaSolapamiento);
    }

    if (totalSugeridos === 0) {
        const vacio = document.createElement("div");
        vacio.className = "tarjeta";
        vacio.textContent =
            "Ningún instrumento coincide con todos los filtros seleccionados. Revisa el desplegable de descartados abajo o amplía la precisión por hipótesis.";
        contenedor.appendChild(vacio);
    } else {
        for (const nivel of [1, 2, 3]) {
            if (recomendados[nivel].length === 0) continue;

            const bloque = document.createElement("section");
            bloque.className = "bloque-nivel";

            const encabezado = document.createElement("h3");
            encabezado.textContent = ETIQUETAS_NIVEL[nivel];
            bloque.appendChild(encabezado);

            for (const inst of recomendados[nivel]) {
                bloque.appendChild(crearTarjetaInstrumento(inst));
            }
            contenedor.appendChild(bloque);
        }
    }

    if (descartados.length > 0) {
        const detalle = document.createElement("details");
        detalle.className = "tarjeta";

        const resumen = document.createElement("summary");
        resumen.style.cursor = "pointer";
        resumen.style.fontWeight = "600";
        resumen.textContent = `Ver instrumentos descartados y motivo (${descartados.length})`;
        detalle.appendChild(resumen);

        const lista = document.createElement("ul");
        lista.style.marginTop = "10px";
        lista.style.paddingLeft = "20px";

        for (const item of descartados) {
            const li = document.createElement("li");
            li.textContent = `${item.sigla} (${item.nombre}): ${item.motivos.join("; ")}.`;
            lista.appendChild(li);
        }
        detalle.appendChild(lista);
        contenedor.appendChild(detalle);
    }
}

async function inicializar() {
    document.querySelectorAll(".nav-btn").forEach((boton) => {
        boton.addEventListener("click", () => cambiarVista(boton.dataset.vista));
    });

    document.getElementById("btn-ir-inicio").addEventListener("click", () => {
        cambiarVista("inicio");
    });

    const inputFecha = document.getElementById("fecha-consentimiento");
    inputFecha.value = new Date().toISOString().split("T")[0];

    document.getElementById("form-consentimiento").addEventListener("submit", (evento) => {
        evento.preventDefault();

        const codigo = document.getElementById("codigo-caso").value.trim();
        const edadAnios = Number(document.getElementById("edad-anios").value);
        const edadMesesExtra = Number(document.getElementById("edad-meses").value);
        const fechaConsentimiento = document.getElementById("fecha-consentimiento").value;
        const consentimientoOk = document.getElementById("consentimiento-ok").checked;
        const mensaje = document.getElementById("mensaje-inicio");

        if (!codigo || !consentimientoOk || !fechaConsentimiento) {
            mensaje.className = "alerta alerta-error";
            mensaje.textContent = "Completa el código del caso, la fecha y la confirmación del consentimiento informado.";
            return;
        }

        estado.casoActivo = {
            codigo,
            edadAnios,
            edadMesesExtra,
            edadTotalMeses: edadAnios * 12 + edadMesesExtra,
            fechaConsentimiento
        };
        
        actualizarEstadoSuperior();
        mensaje.className = "alerta alerta-exito";
        mensaje.textContent = `Sesión activada para ${codigo}. Ya puedes pasar al Recomendador de evaluación.`;
    });

    document.getElementById("form-recomendador").addEventListener("submit", (evento) => {
        evento.preventDefault();
        if (!estado.casoActivo || !estado.catalogo) return;

        const elProposito = document.getElementById("filtro-proposito");
        const elDsm = document.getElementById("filtro-dsm5tr");
        const elAlcance = document.getElementById("filtro-alcance");
        const elDominio = document.getElementById("filtro-dominio");
        const elAcreditado = document.getElementById("filtro-acreditado");

        if (!elProposito || !elDsm || !elAlcance || !elDominio || !elAcreditado) {
            const contenedor = document.getElementById("resultados-recomendador");
            contenedor.textContent = "";
            const err = document.createElement("div");
            err.className = "alerta alerta-error";
            err.textContent =
                "Error de interfaz: falta uno de los filtros en src/index.html. Guarda los archivos y recarga con Ctrl + Shift + R.";
            contenedor.appendChild(err);
            return;
        }

        const informantesMarcados = Array.from(
            document.querySelectorAll('input[name="informante"]:checked')
        ).map((el) => el.value);

        const perfil = {
            edadMeses: estado.casoActivo.edadTotalMeses,
            proposito: elProposito.value,
            hipotesisDsm: elDsm.value,
            alcanceHipotesis: elAlcance.value,
            dominio: elDominio.value,
            informantes: informantesMarcados,
            acreditadoComercial: elAcreditado.checked,
            busqueda: document.getElementById("filtro-busqueda")?.value || "",
        };

        const resultado = recomendarInstrumentos(estado.catalogo.instrumentos, perfil);
        renderizarResultados(resultado);
    });

    const resumenCatalogo = document.getElementById("resumen-catalogo");
    try {
        estado.catalogo = await cargarCatalogoInstrumentos();
        const okDsm = poblarSelectDesdeDiccionario(
            "filtro-dsm5tr",
            estado.catalogo.categorias_dsm5tr,
            "Todas las categorías DSM-5-TR"
        );
        const okDom = poblarSelectDesdeDiccionario(
            "filtro-dominio",
            estado.catalogo.dominios_evaluativos,
            "Todos los dominios funcionales"
        );

        const advertencias = validarCatalogo(estado.catalogo);
        if (!okDsm || !okDom) {
            resumenCatalogo.className = "alerta alerta-error";
            resumenCatalogo.textContent =
                "Faltan los selectores filtro-dsm5tr o filtro-dominio en src/index.html. Verifica que hayas guardado el HTML.";
        } else if (advertencias.length > 0) {
            resumenCatalogo.className = "alerta alerta-etica";
            resumenCatalogo.textContent =
                `Catálogo v${estado.catalogo.version_esquema} cargado con ${advertencias.length} advertencia(s) de esquema: ` +
                advertencias.join(" | ");
        } else {
            resumenCatalogo.className = "alerta alerta-exito";
            resumenCatalogo.textContent =
                `Catálogo validado (${estado.catalogo.instrumentos.length} fichas, esquema v${estado.catalogo.version_esquema}).`;
        }
    } catch (error) {
        resumenCatalogo.className = "alerta alerta-error";
        resumenCatalogo.textContent =
            "No se pudo leer data/instrumentos.json. Verifica que el JSON sea válido y que el servidor local esté activo.";
        console.error(error);
    }
await inicializarAfc({ irAInicio: () => cambiarVista("inicio") });
await inicializarModulo4({ irAInicio: () => cambiarVista("inicio") });
    actualizarEstadoSuperior();
}

inicializar();