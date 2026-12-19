function escaparHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function construirBadgesFuncionesHtml(idsFunciones, obtenerInfoFuncion) {
    if (!idsFunciones || idsFunciones.length === 0) {
        return '<span class="chip chip-neutro">Sin funcion asignada</span>';
    }
    return idsFunciones
        .map((id) => {
            const info = obtenerInfoFuncion(id);
            const clase = info.clase_badge || "chip-neutro";
            return `<span class="chip ${escaparHtml(clase)}">${escaparHtml(info.etiqueta)}</span>`;
        })
        .join(" ");
}

function construirTablaAbaHtml(esl, indice, taxonomia, obtenerInfoFuncion) {
    const dicEfecto = taxonomia?.tipos_om_efecto || {};
    const dicOrigen = taxonomia?.tipos_om_origen || {};
    const dicProc = taxonomia?.procesos_consecuencia || {};

    const omPartes = [
        esl.omEfecto && esl.omEfecto !== "no_identificada"
            ? `<div><strong>Efecto:</strong> ${escaparHtml(dicEfecto[esl.omEfecto] || esl.omEfecto)}</div>`
            : "",
        esl.omOrigen && esl.omOrigen !== "no_aplica"
            ? `<div><strong>Tipo:</strong> ${escaparHtml(dicOrigen[esl.omOrigen] || esl.omOrigen)}</div>`
            : "",
        esl.omDesc ? `<div>${escaparHtml(esl.omDesc)}</div>` : ""
    ].filter(Boolean);

    const htmlOm = omPartes.length > 0 ? omPartes.join("") : '<span class="vacio">No especificada</span>';

    const htmlAnt = `
        <div><strong>${escaparHtml(esl.antTipo || "Antecedente")}:</strong></div>
        <div>${esl.antDesc ? escaparHtml(esl.antDesc) : '<span class="vacio">No especificado</span>'}</div>
    `;

    const htmlCond = `
        <div>${escaparHtml(esl.conducta || "No registrada")}</div>
        ${esl.parametros ? `<div class="meta-dato"><strong>Parámetros:</strong> ${escaparHtml(esl.parametros)}</div>` : ""}
    `;

    const htmlCons = `
        <div>${escaparHtml(esl.consecuencia || "No registrada")}</div>
        <div class="meta-dato"><strong>Proceso:</strong> ${escaparHtml(dicProc[esl.proceso] || esl.proceso || "En exploración")}</div>
    `;

    const badges = construirBadgesFuncionesHtml(esl.funciones, obtenerInfoFuncion);

    return `
        <section class="eslabon-bloque">
            <div class="eslabon-titulo">
                <strong>Eslabón ${indice + 1} – Modelo ABA (4 términos)</strong>
                ${esl.funciones.length > 1 ? `<span class="etiqueta-multi">Multifuncional (${esl.funciones.length})</span>` : ""}
            </div>
            <table class="tabla-afc tabla-aba">
                <thead>
                    <tr>
                        <th><strong>1. Operación Motivadora (OM)</strong></th>
                        <th><strong>2. Antecedente Evocador (A)</strong></th>
                        <th><strong>3. Conducta Operacional (B / R)</strong></th>
                        <th><strong>4. Consecuencia Inmediata (C)</strong></th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>${htmlOm}</td>
                        <td>${htmlAnt}</td>
                        <td>${htmlCond}</td>
                        <td>${htmlCons}</td>
                    </tr>
                    <tr class="fila-funciones">
                        <td colspan="4">
                            <strong>Hipótesis funcionales:</strong> ${badges}
                        </td>
                    </tr>
                </tbody>
            </table>
        </section>
    `;
}

function construirSvgConectoresRcHaciaEd(cantidadElicitadores) {
    const n = Math.max(1, cantidadElicitadores);
    // La tabla operante inferior tiene 4 columnas iguales (25% cada una);
    // el centro exacto de la columna 1 (Estimulo Discriminativo / Antecedente) es 12.5% -> x = 125 en viewBox 0..1000.
    const xDestino = 125;
    const yCodo = 28;
    const yFinLinea = 52;

    const rutas = [];
    for (let i = 0; i < n; i += 1) {
        const xOrigen = Math.round(((i + 0.5) / n) * 1000);
        // Punto de partida en el borde inferior de cada RC
        rutas.push(`<circle cx="${xOrigen}" cy="4" r="4" fill="#7E22CE" />`);
        if (Math.abs(xOrigen - xDestino) < 4) {
            rutas.push(
                `<path d="M ${xOrigen} 4 L ${xDestino} ${yFinLinea}" fill="none" stroke="#7E22CE" stroke-width="2.2" />`
            );
        } else {
            rutas.push(
                `<path d="M ${xOrigen} 4 L ${xOrigen} ${yCodo} L ${xDestino} ${yCodo} L ${xDestino} ${yFinLinea}" fill="none" stroke="#7E22CE" stroke-width="2.2" />`
            );
        }
    }

    // Punta de flecha aterrizando en la columna 1 (Ed / Antecedente Evocador)
    rutas.push(`<polygon points="${xDestino - 7},${yFinLinea - 2} ${xDestino + 7},${yFinLinea - 2} ${xDestino},62" fill="#7E22CE" />`);

    // Etiqueta explicativa del puente clasico-operante
    const xEtiqueta = xDestino + 16;
    rutas.push(
        `<text x="${xEtiqueta}" y="47" font-size="11.5" font-family="Segoe UI, Arial, sans-serif" font-weight="600" fill="#6B21A8">Cada RC actúa como puente / antecedente evocador hacia el Ed</text>`
    );

    return `
        <div class="conector-svg-wrapper">
            <svg viewBox="0 0 1000 64" width="100%" height="64" aria-label="Conexión desde cada RC hacia el Estímulo Discriminativo">
                ${rutas.join("\n")}
            </svg>
        </div>
    `;
}

function construirEsquemaFroxanHtml(esl, indice, taxonomia, obtenerInfoFuncion) {
    const dicTipo = taxonomia?.tipos_elicitador_clasico || {};
    const dicVal = taxonomia?.valencias_elicitador || {};
    const dicProc = taxonomia?.procesos_consecuencia || {};
    const elicitadores = Array.isArray(esl.elicitadores) ? esl.elicitadores : [];

    // 1. Banda superior: Variables disposicionales
    const dispOm =
        esl.omEfecto && esl.omEfecto !== "no_identificada"
            ? `${esl.omEfecto.toUpperCase()}${esl.omOrigen && esl.omOrigen !== "no_aplica" ? " / " + esl.omOrigen.toUpperCase() : ""}`
            : "No especificada";

    const tablaDisposicional = `
        <table class="tabla-afc tabla-disposicional">
            <thead>
                <tr>
                    <th style="width: 40%;"><strong>Variables Disposicionales del Organismo</strong></th>
                    <th style="width: 40%;"><strong>Variables Disposicionales del Entorno</strong></th>
                    <th style="width: 20%;"><strong>Precisión OM (opcional)</strong></th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>${esl.dispOrganismo ? escaparHtml(esl.dispOrganismo) : '<span class="vacio">No registradas</span>'}</td>
                    <td>${esl.dispEntorno ? escaparHtml(esl.dispEntorno) : '<span class="vacio">No registradas</span>'}</td>
                    <td>${escaparHtml(dispOm)}</td>
                </tr>
            </tbody>
        </table>
    `;

    // 2. Bloque superior de Condicionamiento Clasico (cada columna = un par EI/EC -> RI/RC)
    let bloqueClasicoHtml = "";
    let conectorHtml = "";

    if (elicitadores.length > 0) {
        const encabezados = elicitadores
            .map((el, idx) => {
                let marcaRel = "Elicitador inicial";
                if (idx > 0) {
                    marcaRel =
                        el.relacion === "encadenado_desde_rc"
                            ? `↳ Encadenado (RC${idx} actúa como EC${idx + 1})`
                            : `+ En paralelo / compuesto`;
                }
                return `
                    <th>
                        <strong>Cond. Clásico – Paso ${idx + 1}</strong>
                        <div class="sub-th">${escaparHtml(marcaRel)}</div>
                    </th>
                `;
            })
            .join("");

        const filaEstimulos = elicitadores
            .map((el, idx) => {
                const tipoTxt = dicTipo[el.tipo] || el.tipo || "";
                const valTxt = dicVal[el.valencia] || el.valencia || "";
                return `
                    <td>
                        <div class="etiqueta-celda"><strong>Estímulo Elicitador (EI / EC${idx + 1}):</strong></div>
                        <div>${escaparHtml(el.estimulo || "No especificado")}</div>
                        <div class="meta-dato">${escaparHtml(tipoTxt)} | ${escaparHtml(valTxt)}</div>
                    </td>
                `;
            })
            .join("");

        const filaFlechasInternas = elicitadores
            .map(() => `<td class="celda-flecha-interna">↓ elicita ↓</td>`)
            .join("");

        const filaRespuestas = elicitadores
            .map((el, idx) => {
                return `
                    <td class="celda-rc">
                        <div class="etiqueta-celda"><strong>Respuesta Elicitada (RI / RC${idx + 1}):</strong></div>
                        <div>${escaparHtml(el.respuesta || "No especificada")}</div>
                    </td>
                `;
            })
            .join("");

        bloqueClasicoHtml = `
            <div class="subtitulo-esquema clasico-bar"><strong>NIVEL SUPERIOR: CONDICIONAMIENTO CLÁSICO (FUNCIÓN ELICITADORA: EI/EC → RI/RC)</strong></div>
            <table class="tabla-afc tabla-clasica">
                <thead>
                    <tr>${encabezados}</tr>
                </thead>
                <tbody>
                    <tr>${filaEstimulos}</tr>
                    <tr>${filaFlechasInternas}</tr>
                    <tr>${filaRespuestas}</tr>
                </tbody>
            </table>
        `;

        conectorHtml = construirSvgConectoresRcHaciaEd(elicitadores.length);
    } else {
        bloqueClasicoHtml = `
            <div class="subtitulo-esquema clasico-bar"><strong>NIVEL SUPERIOR: CONDICIONAMIENTO CLÁSICO</strong></div>
            <div class="sin-clasico-box">Sin estímulos elicitadores registrados en este eslabón (secuencia predominantemente operante).</div>
        `;
    }

    // 3. Bloque inferior: Secuencia Operante (4 columnas iguales -> Col 1 = Ed al 25%)
    const badges = construirBadgesFuncionesHtml(esl.funciones, obtenerInfoFuncion);

    const tablaOperante = `
        <div class="subtitulo-esquema operante-bar"><strong>NIVEL INFERIOR: CONDICIONAMIENTO OPERANTE (Ed EVOCA R → CONSECUENCIAS)</strong></div>
        <table class="tabla-afc tabla-operante">
            <thead>
                <tr>
                    <th class="col-ed-destino"><strong>Estímulo Discriminativo / Antecedente Evocador (Ed / EΔ)</strong></th>
                    <th><strong>Conducta Operante (R)</strong></th>
                    <th><strong>Consecuencia Inmediata (Corto Plazo)</strong></th>
                    <th><strong>Consecuencia Mediano / Largo Plazo (Coste Clínico)</strong></th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td class="celda-ed-destino">${esl.puenteEd ? escaparHtml(esl.puenteEd) : '<span class="vacio">No registrado</span>'}</td>
                    <td>${esl.conducta ? escaparHtml(esl.conducta) : '<span class="vacio">Solo componente respondiente</span>'}</td>
                    <td>
                        <div>${esl.consecuencia ? escaparHtml(esl.consecuencia) : '<span class="vacio">No registrada</span>'}</div>
                        <div class="meta-dato"><strong>Proceso:</strong> ${escaparHtml(dicProc[esl.proceso] || esl.proceso || "En exploración")}</div>
                    </td>
                    <td>${esl.consLargo ? escaparHtml(esl.consLargo) : '<span class="vacio">No registrada</span>'}</td>
                </tr>
                <tr class="fila-funciones">
                    <td colspan="4">
                        <strong>Hipótesis funcionales:</strong> ${badges}
                    </td>
                </tr>
            </tbody>
        </table>
    `;

    return `
        <section class="eslabon-bloque eslabon-froxan">
            <div class="eslabon-titulo titulo-froxan">
                <strong>Eslabón ${indice + 1} – Modelo Clínico Integrado (Froxán: Clásico + Operante)</strong>
                ${esl.funciones.length > 1 ? `<span class="etiqueta-multi">Multifuncional (${esl.funciones.length})</span>` : ""}
            </div>
            ${tablaDisposicional}
            ${bloqueClasicoHtml}
            ${conectorHtml}
            ${tablaOperante}
        </section>
    `;
}

function construirResumenGlobalHtml(cadenas, obtenerInfoFuncion) {
    const conteo = new Map();
    let totalEslabones = 0;

    for (const cad of cadenas) {
        totalEslabones += cad.eslabones.length;
        for (const esl of cad.eslabones) {
            for (const id of esl.funciones) {
                conteo.set(id, (conteo.get(id) || 0) + 1);
            }
        }
    }

    if (totalEslabones === 0) {
        return '<p class="vacio">No hay eslabones registrados aún en este caso.</p>';
    }

    const filas = Array.from(conteo.entries())
        .map(([id, cant]) => {
            const info = obtenerInfoFuncion(id);
            return `
                <tr>
                    <td><strong>${escaparHtml(info.etiqueta)}</strong></td>
                    <td>${escaparHtml(info.descripcion || "-")}</td>
                    <td style="text-align: center;"><strong>${cant}</strong></td>
                </tr>
            `;
        })
        .join("");

    return `
        <section class="bloque-sintesis">
            <h3>Síntesis Funcional Global del Caso</h3>
            <table class="tabla-afc tabla-sintesis">
                <thead>
                    <tr>
                        <th style="width: 34%;"><strong>Función Hipotetizada</strong></th>
                        <th style="width: 54%;"><strong>Definición Operativa</strong></th>
                        <th style="width: 12%; text-align: center;"><strong>Eslabones</strong></th>
                    </tr>
                </thead>
                <tbody>
                    ${filas}
                </tbody>
            </table>
        </section>
    `;
}

function obtenerCssImpresion() {
    return `
        @page {
            size: A4 landscape;
            margin: 12mm;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }
        body {
            font-family: "Segoe UI", Arial, Helvetica, sans-serif;
            color: #0F172A;
            background-color: #FFFFFF;
            font-size: 11px;
            line-height: 1.4;
        }
        .barra-acciones-pdf {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            background-color: #EFF6FF;
            border: 1px solid #BFDBFE;
            padding: 10px 14px;
            margin-bottom: 16px;
            border-radius: 8px;
        }
        .btn-pdf {
            background-color: #1E40AF;
            color: #FFFFFF;
            border: none;
            padding: 8px 14px;
            border-radius: 6px;
            font-weight: 700;
            cursor: pointer;
            font-size: 12px;
        }
        .btn-cerrar-pdf {
            background-color: #E2E8F0;
            color: #0F172A;
            border: 1px solid #CBD5E1;
            padding: 8px 12px;
            border-radius: 6px;
            font-weight: 600;
            cursor: pointer;
            font-size: 12px;
        }
        .encabezado-doc {
            border-bottom: 2px solid #1E40AF;
            padding-bottom: 10px;
            margin-bottom: 16px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            gap: 16px;
        }
        .encabezado-doc h1 {
            font-size: 17px;
            color: #1E40AF;
            margin-bottom: 4px;
        }
        .meta-caso {
            font-size: 11px;
            color: #334155;
        }
        .aviso-etico {
            background-color: #FFFBEB;
            border: 1px solid #FDE68A;
            border-left: 4px solid #D97706;
            padding: 7px 10px;
            font-size: 10px;
            color: #78350F;
            margin-bottom: 16px;
            border-radius: 4px;
        }
        .bloque-cadena {
            margin-bottom: 22px;
        }
        .cabecera-cadena {
            background-color: #F1F5F9;
            border-left: 4px solid #1E40AF;
            padding: 7px 10px;
            margin-bottom: 12px;
        }
        .cabecera-cadena h2 {
            font-size: 13.5px;
            color: #0F172A;
        }
        .cabecera-cadena p {
            font-size: 10.5px;
            color: #475569;
        }
        .eslabon-bloque {
            margin-bottom: 14px;
            break-inside: avoid;
            page-break-inside: avoid;
            border: 1px solid #CBD5E1;
            border-radius: 6px;
            padding: 10px;
            background-color: #FFFFFF;
        }
        .eslabon-froxan {
            border-color: #D8B4FE;
        }
        .eslabon-titulo {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background-color: #EFF6FF;
            color: #1E3A8A;
            padding: 6px 10px;
            border-radius: 4px;
            margin-bottom: 8px;
            font-size: 11.5px;
        }
        .titulo-froxan {
            background-color: #F3E8FF;
            color: #581C87;
        }
        .etiqueta-multi {
            background-color: #FEF3C7;
            color: #92400E;
            border: 1px solid #FDE68A;
            padding: 2px 7px;
            border-radius: 999px;
            font-size: 9.5px;
            font-weight: 700;
        }
        .tabla-afc {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin-bottom: 6px;
        }
        .tabla-afc th,
        .tabla-afc td {
            border: 1px solid #CBD5E1;
            padding: 7px 8px;
            vertical-align: top;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }
        .tabla-aba thead th {
            background-color: #1E40AF;
            color: #FFFFFF;
            text-align: left;
            font-size: 10.5px;
        }
        .tabla-disposicional thead th {
            background-color: #E2E8F0;
            color: #0F172A;
            text-align: left;
            font-size: 10px;
        }
        .subtitulo-esquema {
            font-size: 9.5px;
            letter-spacing: 0.3px;
            padding: 4px 8px;
            margin-top: 6px;
            border-radius: 4px 4px 0 0;
        }
        .clasico-bar {
            background-color: #6B21A8;
            color: #FFFFFF;
        }
        .operante-bar {
            background-color: #1E40AF;
            color: #FFFFFF;
        }
        .tabla-clasica {
            margin-bottom: 0;
        }
        .tabla-clasica thead th {
            background-color: #F3E8FF;
            color: #581C87;
            text-align: left;
            font-size: 10px;
            border-color: #D8B4FE;
        }
        .tabla-clasica td {
            border-color: #D8B4FE;
            background-color: #FAF5FF;
        }
        .sub-th {
            font-weight: 400;
            font-size: 9px;
            color: #6B21A8;
            margin-top: 2px;
        }
        .etiqueta-celda {
            margin-bottom: 3px;
            color: #3B0764;
        }
        .celda-flecha-interna {
            text-align: center !important;
            font-weight: 700;
            color: #7E22CE;
            padding: 3px 6px !important;
            background-color: #FFFFFF !important;
            font-size: 10px;
        }
        .celda-rc {
            background-color: #F3E8FF !important;
            border-bottom: 2px solid #7E22CE !important;
        }
        .conector-svg-wrapper {
            width: 100%;
            line-height: 0;
            margin: 0;
        }
        .sin-clasico-box {
            border: 1px dashed #D8B4FE;
            padding: 8px;
            font-size: 10px;
            color: #6B21A8;
            margin-bottom: 8px;
            background-color: #FAF5FF;
        }
        .tabla-operante thead th {
            background-color: #EFF6FF;
            color: #1E3A8A;
            text-align: left;
            font-size: 10px;
        }
        .col-ed-destino {
            border-top: 3px solid #7E22CE !important;
            background-color: #EDE9FE !important;
            color: #4C1D95 !important;
        }
        .celda-ed-destino {
            background-color: #F5F3FF;
        }
        .fila-funciones td {
            background-color: #F8FAFC;
            font-size: 10px;
        }
        .meta-dato {
            margin-top: 5px;
            font-size: 9.5px;
            color: #334155;
            border-top: 1px dashed #CBD5E1;
            padding-top: 4px;
        }
        .vacio {
            color: #64748B;
            font-style: italic;
        }
        .flecha-entre-eslabones {
            text-align: center;
            font-weight: 700;
            color: #1E40AF;
            font-size: 11px;
            margin: 4px 0 10px 0;
        }
        .chip {
            display: inline-block;
            padding: 2px 7px;
            border-radius: 999px;
            font-size: 9.5px;
            font-weight: 600;
            margin: 2px 3px 2px 0;
            border: 1px solid #CBD5E1;
            background-color: #F1F5F9;
            color: #0F172A;
        }
        .badge-func-pos { background-color: #DCFCE7; color: #166534; border-color: #BBF7D0; }
        .badge-func-escape { background-color: #FEF3C7; color: #92400E; border-color: #FDE68A; }
        .badge-func-evitacion { background-color: #EDE9FE; color: #5B21B6; border-color: #DDD6FE; }
        .badge-func-auto { background-color: #E0F2FE; color: #075985; border-color: #BAE6FD; }
        .badge-func-clasico { background-color: #FAE8FF; color: #86198F; border-color: #F5D0FE; }
        .bloque-sintesis {
            margin-top: 18px;
            break-inside: avoid;
            page-break-inside: avoid;
        }
        .bloque-sintesis h3 {
            font-size: 13px;
            color: #1E40AF;
            margin-bottom: 8px;
        }
        .tabla-sintesis thead th {
            background-color: #0F172A;
            color: #FFFFFF;
            text-align: left;
            font-size: 10px;
        }
        @media print {
            .barra-acciones-pdf {
                display: none !important;
            }
        }
    `;
}

export function exportarSintesisPdf({ casoActivo, cadenas, taxonomia, obtenerInfoFuncion }) {
    if (!casoActivo) return;

    const fecha = new Date().toISOString().split("T")[0];
    const edadTexto =
        casoActivo.edadAnios !== undefined
            ? `${casoActivo.edadAnios} años, ${casoActivo.edadMesesExtra || 0} meses`
            : "No especificada";

    const bloquesCadenasHtml = cadenas
        .map((cad) => {
            const contenidoEslabones =
                cad.eslabones.length === 0
                    ? '<p class="vacio">Sin eslabones registrados en esta cadena.</p>'
                    : cad.eslabones
                          .map((esl, idx) => {
                              const separador =
                                  idx > 0
                                      ? '<div class="flecha-entre-eslabones">↓ Encadenamiento conductual ↓</div>'
                                      : "";
                              const esquema =
                                  esl.modo === "clinico_integrado"
                                      ? construirEsquemaFroxanHtml(esl, idx, taxonomia, obtenerInfoFuncion)
                                      : construirTablaAbaHtml(esl, idx, taxonomia, obtenerInfoFuncion);
                              return `${separador}${esquema}`;
                          })
                          .join("");

            return `
                <article class="bloque-cadena">
                    <div class="cabecera-cadena">
                        <h2>${escaparHtml(cad.nombre)}</h2>
                        <p><strong>Contexto general:</strong> ${escaparHtml(cad.contexto || "Sin especificar")}</p>
                    </div>
                    ${contenidoEslabones}
                </article>
            `;
        })
        .join("");

    const resumenGlobalHtml = construirResumenGlobalHtml(cadenas, obtenerInfoFuncion);

    const htmlDocumento = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>AFC_${escaparHtml(casoActivo.codigo)}_${fecha}</title>
    <style>${obtenerCssImpresion()}</style>
</head>
<body>
    <div class="barra-acciones-pdf">
        <div>
            <strong>Vista previa lista para PDF (A4 horizontal):</strong> en el diálogo de impresión elige <em>Guardar como PDF</em> y mantén activada la opción <em>Gráficos de fondo</em>.
        </div>
        <div>
            <button type="button" class="btn-pdf" onclick="window.print()">Guardar / Imprimir PDF</button>
            <button type="button" class="btn-cerrar-pdf" onclick="window.close()">Cerrar</button>
        </div>
    </div>

    <header class="encabezado-doc">
        <div>
            <h1>Síntesis de Análisis Funcional de la Conducta (AFC)</h1>
            <div class="meta-caso">
                <strong>Código de caso (seudonimizado):</strong> ${escaparHtml(casoActivo.codigo)} &nbsp;|&nbsp;
                <strong>Edad:</strong> ${escaparHtml(edadTexto)} &nbsp;|&nbsp;
                <strong>Consentimiento:</strong> ${escaparHtml(casoActivo.fechaConsentimiento || fecha)}
            </div>
        </div>
        <div class="meta-caso">
            <strong>Fecha de exportación:</strong> ${fecha}
        </div>
    </header>

    <div class="aviso-etico">
        <strong>Resguardo ético y metodológico:</strong> Documento de apoyo clínico generado localmente sin transmisión a servidores. Las funciones listadas constituyen hipótesis descriptivas sujetas a contraste observacional y criterio profesional.
    </div>

    ${bloquesCadenasHtml}
    ${resumenGlobalHtml}

    <script>
        window.addEventListener("load", () => {
            setTimeout(() => window.print(), 250);
        });
    </script>
</body>
</html>`;

    const ventana = window.open("", "_blank", "width=1180,height=820");
    if (!ventana) {
        alert(
            "El navegador bloqueó la ventana emergente para generar el PDF. Permite ventanas emergentes en localhost y vuelve a pulsar el botón."
        );
        return;
    }

    ventana.document.open();
    ventana.document.write(htmlDocumento);
    ventana.document.close();
}