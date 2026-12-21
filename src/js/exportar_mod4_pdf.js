function escaparHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

const ETIQUETAS_FASE = {
    linea_base: "Línea base",
    intervencion: "Intervención",
    mantenimiento: "Mantenimiento / Generalización"
};

function describirMetaCorta(obj) {
    const ses = obj?.metaSesiones || 3;
    if (obj?.tipoCriterio === "param_disminuir") {
        return `Meta: ≤ ${obj.metaParamUmbral ?? 0} (${ses} ses.)`;
    }
    if (obj?.tipoCriterio === "param_aumentar") {
        return `Meta: ≥ ${obj.metaParamUmbral ?? 0} (${ses} ses.)`;
    }
    if (obj?.tipoCriterio === "analisis_tareas") {
        return `Meta TA (${obj.pasosCadena?.length || 0} pasos): ≥ ${obj?.metaPct || 80}% (${ses} ses.)`;
    }
    return `Meta: ≥ ${obj?.metaPct || 80}% (${ses} ses.)`;
}

function agruparSegmentosPorFase(registros) {
    const segmentos = [];
    registros.forEach((reg, idx) => {
        const ultimo = segmentos[segmentos.length - 1];
        if (!ultimo || ultimo.fase !== reg.fase) {
            segmentos.push({ fase: reg.fase, indices: [idx] });
        } else {
            ultimo.indices.push(idx);
        }
    });
    return segmentos;
}

export function generarSvgGraficoProgreso(registros, objetivo) {
    if (!registros || registros.length === 0) {
        return `<div class="grafico-vacio">Aún no existen registros de seguimiento para graficar la evolución de este objetivo.</div>`;
    }

    const esAnalisisTareas = registros.some((r) => r.modoRegistro === "analisis_tareas");
    const modoPorcentual = registros.some(
        (r) => r.modoRegistro === "ensayos" || r.modoRegistro === "analisis_tareas"
    );
    const registrosOrdenados = [...registros];
    const segmentosFase = agruparSegmentosPorFase(registrosOrdenados);

    const ancho = 760;
    const alto = 260;
    const padIzq = 54;
    const padDer = 26;
    const padArriba = 36;
    const padAbajo = 48;
    const anchoPlot = ancho - padIzq - padDer;
    const altoPlot = alto - padArriba - padAbajo;

    const n = registrosOrdenados.length;
    const calcularX = (idx) => {
        if (n === 1) return Math.round(padIzq + anchoPlot / 2);
        return Math.round(padIzq + (idx / (n - 1)) * anchoPlot);
    };

    const tieneMetaParam =
        !modoPorcentual &&
        (objetivo?.tipoCriterio === "param_disminuir" || objetivo?.tipoCriterio === "param_aumentar") &&
        objetivo?.metaParamUmbral !== undefined &&
        objetivo?.metaParamUmbral !== null;

    let maxY = 100;
    let unidadY = "%";
    if (!modoPorcentual) {
        const valores = registrosOrdenados.map((r) => Number(r.paramValor) || 0);
        if (tieneMetaParam) valores.push(Number(objetivo.metaParamUmbral) || 0);
        maxY = Math.max(5, Math.ceil(Math.max(...valores) * 1.15));
        unidadY = registrosOrdenados[0]?.paramTipo || objetivo?.metaParamUnidad || "Valor";
    }

    const calcularY = (val) => {
        const proporcion = Math.min(Math.max(val / maxY, 0), 1);
        return Math.round(padArriba + altoPlot - proporcion * altoPlot);
    };

    const elementos = [];

    // Rejilla horizontal y etiquetas del eje Y
    const pasosY = 4;
    for (let i = 0; i <= pasosY; i += 1) {
        const val = Number(((maxY / pasosY) * i).toFixed(1));
        const y = calcularY(val);
        elementos.push(
            `<line x1="${padIzq}" y1="${y}" x2="${ancho - padDer}" y2="${y}" stroke="#E2E8F0" stroke-width="1" />`
        );
        elementos.push(
            `<text x="${padIzq - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#475569" font-family="Segoe UI, Arial, sans-serif">${modoPorcentual ? `${Math.round(val)}%` : val}</text>`
        );
    }

    // Ejes principales
    elementos.push(
        `<line x1="${padIzq}" y1="${padArriba}" x2="${padIzq}" y2="${alto - padAbajo}" stroke="#64748B" stroke-width="1.5" />`
    );
    elementos.push(
        `<line x1="${padIzq}" y1="${alto - padAbajo}" x2="${ancho - padDer}" y2="${alto - padAbajo}" stroke="#64748B" stroke-width="1.5" />`
    );

    // Linea de criterio de logro (ensayos, analisis de tareas o parametros)
    if (modoPorcentual) {
        const metaPct = Number(objetivo?.metaPct) || 80;
        const yMeta = calcularY(metaPct);
        elementos.push(
            `<line x1="${padIzq}" y1="${yMeta}" x2="${ancho - padDer}" y2="${yMeta}" stroke="#15803D" stroke-width="1.4" stroke-dasharray="6,4" />`
        );
        elementos.push(
            `<text x="${ancho - padDer}" y="${yMeta - 5}" text-anchor="end" font-size="10" font-weight="600" fill="#15803D" font-family="Segoe UI, Arial, sans-serif">Criterio de logro (≥ ${metaPct}%)</text>`
        );
    } else if (tieneMetaParam) {
        const umbral = Number(objetivo.metaParamUmbral) || 0;
        const yMeta = calcularY(umbral);
        const simbolo = objetivo.tipoCriterio === "param_disminuir" ? "≤" : "≥";
        elementos.push(
            `<line x1="${padIzq}" y1="${yMeta}" x2="${ancho - padDer}" y2="${yMeta}" stroke="#15803D" stroke-width="1.4" stroke-dasharray="6,4" />`
        );
        elementos.push(
            `<text x="${ancho - padDer}" y="${yMeta - 5}" text-anchor="end" font-size="10" font-weight="600" fill="#15803D" font-family="Segoe UI, Arial, sans-serif">Meta (${simbolo} ${umbral})</text>`
        );
    }

    // Lineas verticales de cambio de fase y rotulos por fase (diseno de caso unico)
    segmentosFase.forEach((seg, sIdx) => {
        const primerIdx = seg.indices[0];
        const ultimoIdx = seg.indices[seg.indices.length - 1];
        const nombreFase = ETIQUETAS_FASE[seg.fase] || seg.fase;

        let xInicioFase = padIzq;
        if (sIdx > 0) {
            const xCambio = Math.round((calcularX(primerIdx - 1) + calcularX(primerIdx)) / 2);
            xInicioFase = xCambio;
            elementos.push(
                `<line x1="${xCambio}" y1="${padArriba - 14}" x2="${xCambio}" y2="${alto - padAbajo}" stroke="#0F172A" stroke-width="1.6" stroke-dasharray="5,4" />`
            );
        }

        const xFinFase =
            sIdx < segmentosFase.length - 1
                ? Math.round((calcularX(ultimoIdx) + calcularX(ultimoIdx + 1)) / 2)
                : ancho - padDer;
        const xCentroFase = Math.round((xInicioFase + xFinFase) / 2);

        elementos.push(
            `<text x="${xCentroFase}" y="${padArriba - 14}" text-anchor="middle" font-size="10" font-weight="700" fill="#0F172A" font-family="Segoe UI, Arial, sans-serif">${escaparHtml(nombreFase)}</text>`
        );
    });

    if (modoPorcentual) {
        for (const seg of segmentosFase) {
            const indicesPct = seg.indices.filter(
                (i) =>
                    registrosOrdenados[i].modoRegistro === "ensayos" ||
                    registrosOrdenados[i].modoRegistro === "analisis_tareas"
            );
            if (indicesPct.length > 1) {
                const puntosAyuda = indicesPct
                    .map((i) => `${calcularX(i)},${calcularY(registrosOrdenados[i].pctConAyuda ?? 0)}`)
                    .join(" ");
                elementos.push(
                    `<polyline points="${puntosAyuda}" fill="none" stroke="#D97706" stroke-width="2" stroke-dasharray="5,3" />`
                );

                const puntosIndep = indicesPct
                    .map((i) => `${calcularX(i)},${calcularY(registrosOrdenados[i].pctIndependiente ?? 0)}`)
                    .join(" ");
                elementos.push(
                    `<polyline points="${puntosIndep}" fill="none" stroke="#1E40AF" stroke-width="2.6" />`
                );
            }
        }

        registrosOrdenados.forEach((r, i) => {
            const x = calcularX(i);
            const etiquetaX = r.etiquetaSesion || `S${i + 1}`;
            elementos.push(
                `<text x="${x}" y="${alto - padAbajo + 16}" text-anchor="middle" font-size="10" fill="#334155" font-family="Segoe UI, Arial, sans-serif">${escaparHtml(etiquetaX)}</text>`
            );
            elementos.push(
                `<text x="${x}" y="${alto - padAbajo + 29}" text-anchor="middle" font-size="9" fill="#64748B" font-family="Segoe UI, Arial, sans-serif">${escaparHtml(r.fecha || "")}</text>`
            );

            if (r.modoRegistro !== "ensayos" && r.modoRegistro !== "analisis_tareas") return;

            const yInd = calcularY(r.pctIndependiente ?? 0);
            const yAyu = calcularY(r.pctConAyuda ?? 0);

            elementos.push(`<circle cx="${x}" cy="${yAyu}" r="4" fill="#FFFFFF" stroke="#D97706" stroke-width="2" />`);
            elementos.push(`<circle cx="${x}" cy="${yInd}" r="5" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1.5" />`);
            elementos.push(
                `<text x="${x}" y="${yInd - 9}" text-anchor="middle" font-size="10" font-weight="700" fill="#1E3A8A" font-family="Segoe UI, Arial, sans-serif">${r.pctIndependiente ?? 0}%</text>`
            );
        });
    } else {
        for (const seg of segmentosFase) {
            if (seg.indices.length > 1) {
                const puntosParam = seg.indices
                    .map((i) => `${calcularX(i)},${calcularY(Number(registrosOrdenados[i].paramValor) || 0)}`)
                    .join(" ");
                elementos.push(
                    `<polyline points="${puntosParam}" fill="none" stroke="#7E22CE" stroke-width="2.6" />`
                );
            }
        }

        registrosOrdenados.forEach((r, i) => {
            const x = calcularX(i);
            const val = Number(r.paramValor) || 0;
            const y = calcularY(val);
            elementos.push(`<circle cx="${x}" cy="${y}" r="5" fill="#7E22CE" stroke="#FFFFFF" stroke-width="1.5" />`);
            elementos.push(
                `<text x="${x}" y="${y - 9}" text-anchor="middle" font-size="10" font-weight="700" fill="#581C87" font-family="Segoe UI, Arial, sans-serif">${val}</text>`
            );
            const etiquetaX = r.etiquetaSesion || `S${i + 1}`;
            elementos.push(
                `<text x="${x}" y="${alto - padAbajo + 16}" text-anchor="middle" font-size="10" fill="#334155" font-family="Segoe UI, Arial, sans-serif">${escaparHtml(etiquetaX)}</text>`
            );
            elementos.push(
                `<text x="${x}" y="${alto - padAbajo + 29}" text-anchor="middle" font-size="9" fill="#64748B" font-family="Segoe UI, Arial, sans-serif">${escaparHtml(r.fecha || "")}</text>`
            );
        });
    }

    const etiquetaIndep = esAnalisisTareas
        ? "% Pasos independientes de la cadena (1)"
        : "% Respuestas independientes (1)";
    const etiquetaAyuda = esAnalisisTareas
        ? "% Pasos con ayuda (estímulo o respuesta)"
        : "% Respuestas con ayuda (estímulo o respuesta)";

    const leyenda = modoPorcentual
        ? `<div class="leyenda-grafico">
               <span><i class="dot-indep"></i> ${etiquetaIndep}</span>
               <span><i class="dot-ayuda"></i> ${etiquetaAyuda}</span>
               <span><i class="dot-meta"></i> Criterio cuantitativo de logro (líneas interrumpidas por fase)</span>
           </div>`
        : `<div class="leyenda-grafico">
               <span><i class="dot-param"></i> Evolución del parámetro: ${escaparHtml(unidadY)}</span>
               ${tieneMetaParam ? `<span><i class="dot-meta"></i> Umbral de logro (${objetivo.tipoCriterio === "param_disminuir" ? "≤" : "≥"} ${objetivo.metaParamUmbral})</span>` : ""}
           </div>`;

    return `
        <div class="svg-chart-card">
            <svg viewBox="0 0 ${ancho} ${alto}" width="100%" role="img" aria-label="Gráfico de progreso del objetivo por fase">
                ${elementos.join("\n")}
            </svg>
            ${leyenda}
        </div>
    `;
}

function cssBasePdf(orientacion = "landscape") {
    return `
        @page { size: A4 ${orientacion}; margin: 12mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body { font-family: "Segoe UI", Arial, Helvetica, sans-serif; color: #0F172A; background: #FFFFFF; font-size: 11px; line-height: 1.4; }
        .barra-acciones-pdf { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #EFF6FF; border: 1px solid #BFDBFE; padding: 10px 14px; margin-bottom: 16px; border-radius: 8px; }
        .btn-pdf { background: #1E40AF; color: #FFF; border: none; padding: 8px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }
        .btn-cerrar-pdf { background: #E2E8F0; color: #0F172A; border: 1px solid #CBD5E1; padding: 8px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 12px; }
        .encabezado-doc { border-bottom: 2px solid #1E40AF; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; }
        .encabezado-doc h1 { font-size: 17px; color: #1E40AF; margin-bottom: 4px; }
        .meta-caso { font-size: 10.5px; color: #334155; }
        .aviso-etico { background: #FFFBEB; border: 1px solid #FDE68A; border-left: 4px solid #D97706; padding: 7px 10px; font-size: 10px; color: #78350F; margin-bottom: 14px; border-radius: 4px; }
        h2 { font-size: 13px; color: #1E3A8A; margin: 14px 0 8px 0; }
        table { width: 100%; border-collapse: collapse; table-layout: fixed; margin-bottom: 12px; }
        th, td { border: 1px solid #CBD5E1; padding: 6px 8px; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; }
        thead th { background: #1E40AF; color: #FFFFFF; text-align: left; font-size: 10px; }
        tbody tr:nth-child(even) { background: #F8FAFC; }
        .estado-pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-weight: 700; font-size: 9.5px; }
        .estado-Inicio { background: #E2E8F0; color: #334155; }
        .estado-Proceso { background: #FEF3C7; color: #92400E; }
        .estado-Logrado { background: #DCFCE7; color: #166534; }
        .bloque-avoid { break-inside: avoid; page-break-inside: avoid; margin-bottom: 16px; border: 1px solid #CBD5E1; border-radius: 6px; padding: 10px; }
        .svg-chart-card { border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px; background: #FFFFFF; margin: 8px 0; }
        .leyenda-grafico { display: flex; flex-wrap: wrap; gap: 14px; font-size: 9.5px; color: #334155; margin-top: 6px; justify-content: center; }
        .leyenda-grafico i { display: inline-block; width: 10px; height: 10px; border-radius: 999px; vertical-align: middle; margin-right: 4px; }
        .dot-indep { background: #1E40AF; }
        .dot-ayuda { background: #D97706; }
        .dot-meta { background: #15803D; }
        .dot-param { background: #7E22CE; }
        .grafico-vacio { padding: 10px; font-style: italic; color: #64748B; }
        .sub-detalle { font-size: 9.5px; color: #475569; margin-top: 3px; }
        .nota-gen { font-size: 9.5px; padding: 5px 8px; border-radius: 4px; margin-bottom: 8px; background: #F1F5F9; color: #334155; }
        .lista-pasos-pdf { margin: 5px 0 0 16px; font-size: 9.5px; color: #334155; }
        @media print { .barra-acciones-pdf { display: none !important; } }
    `;
}

function abrirVentanaPdf(tituloDoc, cuerpoHtml, orientacion = "landscape") {
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>${escaparHtml(tituloDoc)}</title>
    <style>${cssBasePdf(orientacion)}</style>
</head>
<body>
    <div class="barra-acciones-pdf">
        <div><strong>Vista previa para PDF:</strong> elige <em>Guardar como PDF</em> y mantén activada la opción <em>Gráficos de fondo</em>.</div>
        <div>
            <button type="button" class="btn-pdf" onclick="window.print()">Guardar / Imprimir PDF</button>
            <button type="button" class="btn-cerrar-pdf" onclick="window.close()">Cerrar</button>
        </div>
    </div>
    ${cuerpoHtml}
    <script>window.addEventListener("load", () => setTimeout(() => window.print(), 250));</script>
</body>
</html>`;

    const win = window.open("", "_blank", "width=1160,height=820");
    if (!win) {
        alert("El navegador bloqueó la ventana emergente para el PDF. Permite ventanas emergentes en localhost y vuelve a intentarlo.");
        return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
}

function encabezadoComunHtml(titulo, casoActivo) {
    const fecha = new Date().toISOString().split("T")[0];
    const edad = casoActivo.edadAnios !== undefined
        ? `${casoActivo.edadAnios} años, ${casoActivo.edadMesesExtra || 0} meses`
        : "No especificada";
    return `
        <header class="encabezado-doc">
            <div>
                <h1>${escaparHtml(titulo)}</h1>
                <div class="meta-caso">
                    <strong>Caso (seudonimizado):</strong> ${escaparHtml(casoActivo.codigo)} &nbsp;|&nbsp;
                    <strong>Edad:</strong> ${escaparHtml(edad)} &nbsp;|&nbsp;
                    <strong>Consentimiento:</strong> ${escaparHtml(casoActivo.fechaConsentimiento || fecha)}
                </div>
            </div>
            <div class="meta-caso"><strong>Fecha de emisión:</strong> ${fecha}</div>
        </header>
        <div class="aviso-etico">
            <strong>Resguardo ético:</strong> Documento generado localmente en el equipo del profesional. Conservar bajo criterios de confidencialidad y consentimiento informado.
        </div>
    `;
}

export function exportarPlanIntervencionPdf({ casoActivo, objetivos, tecnicasSeleccionadas }) {
    if (!casoActivo) return;

    const filasObj = objetivos.length === 0
        ? `<tr><td colspan="5">Sin objetivos operacionales registrados.</td></tr>`
        : objetivos.map((obj) => {
            const bloqueTa =
                obj.pasosCadena && obj.pasosCadena.length > 0
                    ? `<div class="sub-detalle"><strong>Análisis de tareas (${escaparHtml(obj.tipoEncadenamiento || "Encadenamiento")}):</strong></div>
                       <ol class="lista-pasos-pdf">${obj.pasosCadena.map((p) => `<li>${escaparHtml(p)}</li>`).join("")}</ol>`
                    : "";

            return `
            <tr>
                <td>
                    <strong>${escaparHtml(obj.area)}</strong>
                    ${obj.operante && !obj.operante.startsWith("No aplica") ? `<div style="margin-top:4px;color:#6B21A8;">${escaparHtml(obj.operante)}</div>` : ""}
                </td>
                <td>${escaparHtml(obj.objetivoGeneral)}</td>
                <td>
                    <strong>- ${escaparHtml(obj.fraseCompleta)}</strong>
                    ${bloqueTa}
                </td>
                <td>${escaparHtml(obj.justificacion)}</td>
                <td style="text-align:center;">
                    <span class="estado-pill estado-${escaparHtml(obj.estado)}">${escaparHtml(obj.estado)}</span>
                    <div style="margin-top:4px;font-size:9.5px;color:#475569;">${escaparHtml(describirMetaCorta(obj))}</div>
                </td>
            </tr>
        `;
        }).join("");

    const filasTec = tecnicasSeleccionadas.length === 0
        ? `<tr><td colspan="3">Sin técnicas seleccionadas en el recomendador.</td></tr>`
        : tecnicasSeleccionadas.map((tec) => `
            <tr>
                <td><strong>${escaparHtml(tec.nombre)}</strong></td>
                <td>${escaparHtml(tec.descripcion)}</td>
                <td>${escaparHtml(tec.alerta_etica)}</td>
            </tr>
        `).join("");

    const cuerpo = `
        ${encabezadoComunHtml("Plan Individual de Intervención (Objetivos y Técnicas)", casoActivo)}
        <h2>1. Matriz de Objetivos Operacionales</h2>
        <table>
            <thead>
                <tr>
                    <th style="width:17%;"><strong>Área / Operante</strong></th>
                    <th style="width:18%;"><strong>Objetivo General</strong></th>
                    <th style="width:30%;"><strong>Objetivo Específico Operacional / Pasos TA</strong></th>
                    <th style="width:23%;"><strong>Justificación Clínica y Conductual</strong></th>
                    <th style="width:12%;text-align:center;"><strong>Estado (I/P/L)</strong></th>
                </tr>
            </thead>
            <tbody>${filasObj}</tbody>
        </table>

        <h2>2. Técnicas Seleccionadas para el Plan</h2>
        <table>
            <thead>
                <tr>
                    <th style="width:26%;"><strong>Técnica</strong></th>
                    <th style="width:44%;"><strong>Descripción Operativa</strong></th>
                    <th style="width:30%;"><strong>Consideración Ética / Clínica</strong></th>
                </tr>
            </thead>
            <tbody>${filasTec}</tbody>
        </table>
    `;

    abrirVentanaPdf(`Plan_Intervencion_${casoActivo.codigo}`, cuerpo, "landscape");
}

export function exportarGuionSesionPdf({ casoActivo, sesion, objetivosCaso }) {
    if (!casoActivo || !sesion) return;

    const totalMin = (sesion.bloques || []).reduce((acc, b) => acc + (Number(b.duracion) || 0), 0);
    const objetivosNombres = (sesion.objetivosIds || [])
        .map((id) => objetivosCaso.find((o) => o.id === id)?.fraseCompleta)
        .filter(Boolean);

    const filasBloques = (sesion.bloques || []).length === 0
        ? `<tr><td colspan="7">Sin bloques de actividad registrados en esta sesión.</td></tr>`
        : sesion.bloques.map((b, i) => `
            <tr>
                <td><strong>${i + 1}. ${escaparHtml(b.actividad)}</strong><div style="margin-top:4px;color:#1E40AF;">${Number(b.duracion) || 0} min</div></td>
                <td>${escaparHtml(b.materiales || "-")}</td>
                <td>
                    <div>${escaparHtml((b.tecnicas || []).join("; ") || "-")}</div>
                    ${b.estrategiaAyuda && !b.estrategiaAyuda.startsWith("No aplica") ? `<div class="sub-detalle"><strong>Desvanecimiento:</strong> ${escaparHtml(b.estrategiaAyuda)}</div>` : ""}
                </td>
                <td>${escaparHtml(b.ed || "-")}</td>
                <td>${escaparHtml(b.ce || "-")}</td>
                <td>${escaparHtml(b.consCe || "-")}</td>
                <td>${escaparHtml(b.cne || "-")}</td>
            </tr>
        `).join("");

    const cuerpo = `
        ${encabezadoComunHtml(`Guion de Sesión: ${sesion.titulo}`, casoActivo)}
        <div class="bloque-avoid">
            <p><strong>Fecha programada:</strong> ${escaparHtml(sesion.fecha || "Sin fecha")} &nbsp;|&nbsp;
               <strong>Enfoque / Modalidad:</strong> ${escaparHtml(sesion.enfoque)} &nbsp;|&nbsp;
               <strong>Duración asignada:</strong> ${totalMin} min (Meta: ${sesion.duracionMeta || 45} min)</p>
            <p style="margin-top:6px;"><strong>Objetivos priorizados en sesión:</strong> ${objetivosNombres.length > 0 ? escaparHtml(objetivosNombres.join(" | ")) : "No vinculados"}</p>
        </div>

        <h2>Estructura de Actividades y Protocolo ABC (Ed / CE / CNE)</h2>
        <table>
            <thead>
                <tr>
                    <th style="width:15%;"><strong>Actividad / Tiempo</strong></th>
                    <th style="width:12%;"><strong>Materiales</strong></th>
                    <th style="width:15%;"><strong>Técnicas y Desvanecimiento</strong></th>
                    <th style="width:14%;"><strong>Antecedente (Ed)</strong></th>
                    <th style="width:15%;"><strong>Conducta Esperada (CE)</strong></th>
                    <th style="width:14%;"><strong>Consecuencia ante CE</strong></th>
                    <th style="width:15%;"><strong>Actuación ante CNE</strong></th>
                </tr>
            </thead>
            <tbody>${filasBloques}</tbody>
        </table>
    `;

    abrirVentanaPdf(`Guion_Sesion_${casoActivo.codigo}`, cuerpo, "landscape");
}

export function exportarSeguimientoPdf({ casoActivo, objetivos, registrosPorObjetivo }) {
    if (!casoActivo) return;

    const bloquesObj = objetivos.length === 0
        ? `<p>No hay objetivos registrados para generar el informe de seguimiento.</p>`
        : objetivos.map((obj) => {
            const regs = registrosPorObjetivo(obj.id);
            const svg = generarSvgGraficoProgreso(regs, obj);

            const contextos = [...new Set(regs.map((r) => r.contexto).filter(Boolean))];
            const interlocutores = [...new Set(regs.map((r) => r.interlocutor).filter(Boolean))];
            const resumenGen =
                regs.length > 0
                    ? `Contextos evaluados (${contextos.length}): ${contextos.join(", ") || "No especificados"} | Interlocutores (${interlocutores.length}): ${interlocutores.join(", ") || "No especificados"}`
                    : "Sin mediciones de generalización registradas.";

            const filas = regs.length === 0
                ? `<tr><td colspan="6">Sin sesiones registradas aún para este objetivo.</td></tr>`
                : regs.map((r) => {
                    let indicadorHtml = "";
                    if (r.modoRegistro === "ensayos" || r.modoRegistro === "analisis_tareas") {
                        const prefijo = r.modoRegistro === "analisis_tareas" ? "Pasos indep." : "Indep.";
                        const txtIntrus =
                            r.indiceIntrusividad !== undefined && r.indiceIntrusividad !== null
                                ? ` | Intrusividad: ${r.indiceIntrusividad}/6`
                                : "";
                        indicadorHtml = `
                            <div><strong>${prefijo}: ${r.pctIndependiente}% | Ayuda: ${r.pctConAyuda}%${escaparHtml(txtIntrus)}</strong></div>
                            ${r.desgloseAyudas ? `<div class="sub-detalle">Detalle: ${escaparHtml(r.desgloseAyudas)}</div>` : ""}
                            ${r.estrategiaAyuda && r.estrategiaAyuda !== "No especificado" ? `<div class="sub-detalle">Estrategia: ${escaparHtml(r.estrategiaAyuda)}</div>` : ""}
                        `;
                    } else {
                        indicadorHtml = `<strong>${escaparHtml(r.paramTipo)}: ${escaparHtml(r.paramValor)}</strong>`;
                    }
                    return `
                        <tr>
                            <td>${escaparHtml(r.fecha)} (${escaparHtml(r.etiquetaSesion)})</td>
                            <td>
                                <div>${escaparHtml(ETIQUETAS_FASE[r.fase] || r.fase)}</div>
                                <div class="sub-detalle">${escaparHtml(r.contexto || "-")} / ${escaparHtml(r.interlocutor || "-")}</div>
                            </td>
                            <td>${indicadorHtml}</td>
                            <td>${escaparHtml(r.disposicion || "-")}</td>
                            <td>${escaparHtml(r.incidentes || "-")}</td>
                            <td>${escaparHtml(r.acuerdos || "-")}</td>
                        </tr>
                    `;
                }).join("");

            return `
                <section class="bloque-avoid">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                        <strong>${escaparHtml(obj.area)}: ${escaparHtml(obj.fraseCompleta)}</strong>
                        <span class="estado-pill estado-${escaparHtml(obj.estado)}">${escaparHtml(obj.estado)}</span>
                    </div>
                    <div class="nota-gen"><strong>Criterio:</strong> ${escaparHtml(describirMetaCorta(obj))} &nbsp;|&nbsp; <strong>Generalización:</strong> ${escaparHtml(resumenGen)}</div>
                    ${svg}
                    <table>
                        <thead>
                            <tr>
                                <th style="width:13%;"><strong>Fecha / Sesión</strong></th>
                                <th style="width:16%;"><strong>Fase / Contexto e Interlocutor</strong></th>
                                <th style="width:25%;"><strong>Desempeño / Intrusividad / Detalle</strong></th>
                                <th style="width:14%;"><strong>Disposición</strong></th>
                                <th style="width:16%;"><strong>Incidentes / Crisis</strong></th>
                                <th style="width:16%;"><strong>Acuerdos cuidadores / aula</strong></th>
                            </tr>
                        </thead>
                        <tbody>${filas}</tbody>
                    </table>
                </section>
            `;
        }).join("");

    const cuerpo = `
        ${encabezadoComunHtml("Informe de Seguimiento y Evolución Conductual", casoActivo)}
        ${bloquesObj}
    `;

    abrirVentanaPdf(`Seguimiento_${casoActivo.codigo}`, cuerpo, "landscape");
}