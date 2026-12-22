import {
    cargarCatalogoInstrumentos,
    recomendarInstrumentos,
    validarCatalogo
} from "./recomendador.js";
import {
    exportarDatosAfcCaso,
    importarDatosAfcCaso,
    inicializarAfc,
    limpiarCacheAfcMemoria,
    sincronizarCasoAfc
} from "./afc.js";
import {
    exportarDatosMod4Caso,
    importarDatosMod4Caso,
    inicializarModulo4,
    limpiarCacheMod4Memoria,
    sincronizarCasoModulo4
} from "./intervencion.js";
import { inicializarModulo5, limpiarCacheMod5Memoria } from "./educativo.js";
import { inicializarTutorial } from "./tutorial.js";

const CLAVE_CASOS_LOCAL = "psico_app_casos_v1";
const CLAVE_ULTIMO_CASO = "psico_app_ultimo_caso_v1";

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

function fechaHoyIso() {
    return new Date().toISOString().split("T")[0];
}

function leerDiccionarioCasosLocal() {
    try {
        const crudo = localStorage.getItem(CLAVE_CASOS_LOCAL);
        const parsed = crudo ? JSON.parse(crudo) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
        return {};
    }
}

function guardarCasoEnLocal(caso) {
    if (!caso?.codigo) return;
    try {
        const dic = leerDiccionarioCasosLocal();
        dic[caso.codigo] = {
            ...caso,
            actualizadoEn: new Date().toISOString()
        };
        localStorage.setItem(CLAVE_CASOS_LOCAL, JSON.stringify(dic));
        localStorage.setItem(CLAVE_ULTIMO_CASO, caso.codigo);
    } catch (err) {
        console.error("No se pudo guardar el caso en localStorage:", err);
    }
}

function mostrarEstadoExpedienteGlobal(clase, mensaje) {
    ["estado-expediente-global", "estado-respaldo-mod4"].forEach((id) => {
        const box = document.getElementById(id);
        if (!box) return;
        box.className = `alerta ${clase}`;
        box.textContent = mensaje;
    });
}

function renderizarSelectorCasosLocales() {
    const select = document.getElementById("select-casos-guardados");
    if (!select) return;
    const dic = leerDiccionarioCasosLocal();
    const codigos = Object.keys(dic).sort();

    select.textContent = "";
    if (codigos.length === 0) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "No hay casos guardados localmente";
        select.appendChild(opt);
        return;
    }

    for (const cod of codigos) {
        const c = dic[cod];
        const opt = document.createElement("option");
        opt.value = cod;
        opt.textContent = `${cod} (${c.edadAnios} años, ${c.edadMesesExtra || 0} m. - Consent.: ${c.fechaConsentimiento})`;
        if (estado.casoActivo?.codigo === cod) opt.selected = true;
        select.appendChild(opt);
    }
}

function cargarCasoEnFormularioInicio(caso) {
    if (!caso) return;
    const elCod = document.getElementById("codigo-caso");
    const elAnios = document.getElementById("edad-anios");
    const elMeses = document.getElementById("edad-meses");
    const elFecha = document.getElementById("fecha-consentimiento");
    const elResp = document.getElementById("responsable-consentimiento");
    const elOk = document.getElementById("consentimiento-ok");

    if (elCod) elCod.value = caso.codigo || "";
    if (elAnios) elAnios.value = caso.edadAnios ?? 18;
    if (elMeses) elMeses.value = caso.edadMesesExtra ?? 0;
    if (elFecha) elFecha.value = caso.fechaConsentimiento || fechaHoyIso();
    if (elResp && caso.responsableConsentimiento) elResp.value = caso.responsableConsentimiento;
    if (elOk) elOk.checked = true;
}

function activarCaso(caso, { guardar = true } = {}) {
    estado.casoActivo = caso;
    if (guardar && caso) {
        guardarCasoEnLocal(caso);
    }
    cargarCasoEnFormularioInicio(caso);
    renderizarSelectorCasosLocales();
    actualizarEstadoSuperior();
}

function exportarExpedienteCompletoJson() {
    if (!estado.casoActivo) {
        mostrarEstadoExpedienteGlobal(
            "alerta-etica",
            "Primero activa o abre un caso en Inicio y resguardo para exportar su expediente completo."
        );
        return;
    }

    const codigo = estado.casoActivo.codigo;
    const cadenasAfc = exportarDatosAfcCaso(codigo);
    const datosMod4 = exportarDatosMod4Caso(codigo);

    const payload = {
        version: "2.0.0",
        tipo: "expediente_completo_psico_app",
        fechaExportacion: new Date().toISOString(),
        caso: estado.casoActivo,
        afc: {
            cadenas: cadenasAfc
        },
        modulo4: datosMod4
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `Expediente_${codigo}_${fechaHoyIso()}.json`;
    enlace.click();
    URL.revokeObjectURL(url);

    const totalEslabones = cadenasAfc.reduce((acc, c) => acc + (c.eslabones?.length || 0), 0);
    mostrarEstadoExpedienteGlobal(
        "alerta-exito",
        `Expediente completo descargado (${codigo}): ${cadenasAfc.length} cadena(s) AFC (${totalEslabones} eslabones), ${datosMod4.objetivos.length} objetivo(s), ${datosMod4.sesiones.length} sesión(es) y ${datosMod4.registrosSeguimiento.length} registro(s).`
    );
}

function importarExpedienteCompletoJson(archivo) {
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => {
        try {
            const datos = JSON.parse(String(lector.result || "{}"));

            // Formato v2.0.0 unificado (Modulos 1 + 3 + 4)
            if (datos.tipo === "expediente_completo_psico_app" && datos.caso?.codigo) {
                const caso = {
                    codigo: String(datos.caso.codigo).trim(),
                    edadAnios: Number(datos.caso.edadAnios) || 0,
                    edadMesesExtra: Number(datos.caso.edadMesesExtra) || 0,
                    edadTotalMeses:
                        Number(datos.caso.edadTotalMeses) ||
                        (Number(datos.caso.edadAnios) || 0) * 12 + (Number(datos.caso.edadMesesExtra) || 0),
                    fechaConsentimiento: datos.caso.fechaConsentimiento || fechaHoyIso(),
                    responsableConsentimiento: datos.caso.responsableConsentimiento || "evaluado"
                };

                if (datos.afc?.cadenas) {
                    importarDatosAfcCaso(caso.codigo, datos.afc.cadenas);
                }
                if (datos.modulo4) {
                    importarDatosMod4Caso(caso.codigo, datos.modulo4);
                }

                activarCaso(caso, { guardar: true });
                mostrarEstadoExpedienteGlobal(
                    "alerta-exito",
                    `Expediente completo v2.0.0 restaurado para el caso ${caso.codigo} (Módulos 1, 3 y 4).`
                );
                return;
            }

            // Compatibilidad retroactiva con respaldos antiguos solo del Modulo 4 (v1.0.0)
            if (Array.isArray(datos.objetivos) || Array.isArray(datos.sesiones)) {
                const codigoDestino = estado.casoActivo?.codigo || datos.codigoCaso;
                if (!codigoDestino) {
                    throw new Error("Activa primero un caso para importar un respaldo parcial del Módulo 4.");
                }
                if (!estado.casoActivo) {
                    activarCaso(
                        {
                            codigo: codigoDestino,
                            edadAnios: 18,
                            edadMesesExtra: 0,
                            edadTotalMeses: 216,
                            fechaConsentimiento: fechaHoyIso(),
                            responsableConsentimiento: "evaluado"
                        },
                        { guardar: true }
                    );
                }
                importarDatosMod4Caso(codigoDestino, datos);
                mostrarEstadoExpedienteGlobal(
                    "alerta-exito",
                    `Respaldo del Módulo 4 (v1.0.0) importado correctamente en el caso ${codigoDestino}.`
                );
                return;
            }

            throw new Error("El archivo .json no corresponde a un expediente válido de esta aplicación.");
        } catch (error) {
            mostrarEstadoExpedienteGlobal("alerta-error", `No se pudo importar el expediente: ${error.message}`);
        }
    };
    lector.readAsText(archivo);
}

function limpiarDatosLocalesNavegador() {
    const confirmado = window.confirm(
        "¿Seguro que deseas borrar TODOS los casos, análisis funcionales, objetivos, sesiones y seguimientos guardados en este navegador?\n\nSi necesitas conservarlos, descarga antes un respaldo .json."
    );
    if (!confirmado) return;

    const clavesEliminar = [];
    for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith("psico_app_")) {
            clavesEliminar.push(k);
        }
    }
    clavesEliminar.forEach((k) => localStorage.removeItem(k));

    const clavesSesion = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith("psico_app_")) {
            clavesSesion.push(k);
        }
    }
    clavesSesion.forEach((k) => sessionStorage.removeItem(k));

    estado.casoActivo = null;
    limpiarCacheAfcMemoria();
    limpiarCacheMod4Memoria();
    limpiarCacheMod5Memoria();

    const formCons = document.getElementById("form-consentimiento");
    if (formCons) formCons.reset();
    const inputFecha = document.getElementById("fecha-consentimiento");
    if (inputFecha) inputFecha.value = fechaHoyIso();

    renderizarSelectorCasosLocales();
    actualizarEstadoSuperior();
    cambiarVista("inicio");

    const mensaje = document.getElementById("mensaje-inicio");
    if (mensaje) {
        mensaje.className = "oculto";
        mensaje.textContent = "";
    }

    mostrarEstadoExpedienteGlobal(
        "alerta-exito",
        `Datos locales eliminados de forma segura (${clavesEliminar.length} registro(s) borrado(s) de este navegador).`
    );
}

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

    document.getElementById("btn-ir-inicio")?.addEventListener("click", () => {
        cambiarVista("inicio");
    });

    const inputFecha = document.getElementById("fecha-consentimiento");
    if (inputFecha) inputFecha.value = fechaHoyIso();

    // Eventos del expediente local unificado en Inicio
    document.getElementById("btn-cargar-caso-local")?.addEventListener("click", () => {
        const codigoSel = document.getElementById("select-casos-guardados")?.value;
        if (!codigoSel) return;
        const dic = leerDiccionarioCasosLocal();
        if (!dic[codigoSel]) return;
        activarCaso(dic[codigoSel], { guardar: true });
        mostrarEstadoExpedienteGlobal(
            "alerta-exito",
            `Caso ${codigoSel} cargado desde el almacenamiento local (Módulos 1, 3 y 4 sincronizados).`
        );
    });

    document.getElementById("btn-exportar-expediente-global")?.addEventListener("click", exportarExpedienteCompletoJson);

    const inputImportGlobal = document.getElementById("input-importar-expediente-global");
    document.getElementById("btn-importar-expediente-global")?.addEventListener("click", () => inputImportGlobal?.click());
    inputImportGlobal?.addEventListener("change", (ev) => {
        const archivo = ev.target.files?.[0];
        if (archivo) importarExpedienteCompletoJson(archivo);
        ev.target.value = "";
    });

    document.getElementById("btn-limpiar-datos-locales")?.addEventListener("click", limpiarDatosLocalesNavegador);

    document.getElementById("form-consentimiento")?.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const codigo = document.getElementById("codigo-caso").value.trim();
        const edadAnios = Number(document.getElementById("edad-anios").value);
        const edadMesesExtra = Number(document.getElementById("edad-meses").value);
        const fechaConsentimiento = document.getElementById("fecha-consentimiento").value;
        const responsableConsentimiento = document.getElementById("responsable-consentimiento")?.value || "evaluado";
        const consentimientoOk = document.getElementById("consentimiento-ok").checked;
        const mensaje = document.getElementById("mensaje-inicio");

        if (!codigo || !consentimientoOk || !fechaConsentimiento) {
            mensaje.className = "alerta alerta-error";
            mensaje.textContent = "Completa el código del caso, la fecha y la confirmación del consentimiento informado.";
            return;
        }

        activarCaso(
            {
                codigo,
                edadAnios,
                edadMesesExtra,
                edadTotalMeses: edadAnios * 12 + edadMesesExtra,
                fechaConsentimiento,
                responsableConsentimiento
            },
            { guardar: true }
        );

        mensaje.className = "alerta alerta-exito";
        mensaje.textContent = `Sesión activada y guardada localmente para ${codigo}. Ya puedes navegar por todos los módulos.`;
    });

    document.getElementById("form-recomendador")?.addEventListener("submit", (evento) => {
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
            busqueda: document.getElementById("filtro-busqueda")?.value || ""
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
    await inicializarModulo4({
        irAInicio: () => cambiarVista("inicio"),
        alExportarExpediente: exportarExpedienteCompletoJson,
        alImportarExpediente: importarExpedienteCompletoJson
    });
    await inicializarModulo5();
    inicializarTutorial({ cambiarVista });

    // Restaurar automaticamente el ultimo caso activo si existe en localStorage
    const ultimoCodigo = localStorage.getItem(CLAVE_ULTIMO_CASO);
    const dicCasos = leerDiccionarioCasosLocal();
    if (ultimoCodigo && dicCasos[ultimoCodigo]) {
        activarCaso(dicCasos[ultimoCodigo], { guardar: false });
    } else {
        renderizarSelectorCasosLocales();
        actualizarEstadoSuperior();
    }
if (
        "serviceWorker" in navigator &&
        (window.location.protocol === "https:" ||
            window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1")
    ) {
        navigator.serviceWorker.register("../sw.js").catch((err) => {
            console.warn("No se pudo registrar el Service Worker:", err);
        });
    }
}

inicializar();