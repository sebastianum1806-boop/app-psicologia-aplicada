function escaparHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function calcularMetricasImpacto(reg) {
    const pre = Number(reg.valorPre) || 0;
    const post = Number(reg.valorPost) || 0;
    const diff = Number((post - pre).toFixed(2));
    const pct = pre !== 0 ? Number((((post - pre) / Math.abs(pre)) * 100).toFixed(1)) : null;

    let resultado = "Sin cambio";
    let clase = "delta-neutro";
    if (reg.direccion === "disminuir") {
        if (post < pre) {
            resultado = "Mejora (reducción)";
            clase = "delta-mejora";
        } else if (post > pre) {
            resultado = "Incremento no deseado";
            clase = "delta-retroceso";
        }
    } else {
        if (post > pre) {
            resultado = "Mejora (incremento)";
            clase = "delta-mejora";
        } else if (post < pre) {
            resultado = "Disminución";
            clase = "delta-retroceso";
        }
    }

    const signo = diff > 0 ? "+" : "";
    const textoDelta =
        pct !== null ? `${signo}${diff} (${signo}${pct}%)` : `${signo}${diff}`;

    return { pre, post, diff, pct, resultado, clase, textoDelta };
}

export function generarSvgImpactoPrePost(registros) {
    if (!registros || registros.length === 0) {
        return `<div class="grafico-vacio">Aún no existen indicadores Pre / Post registrados para graficar el impacto educativo.</div>`;
    }

    const ancho = 760;
    const altoFila = 68;
    const padArriba = 26;
    const alto = padArriba + registros.length * altoFila + 14;
    const xInicioBarra = 250;
    const anchoMaxBarra = 365;

    const elementos = [];

    // Linea base vertical de inicio de barras
    elementos.push(
        `<line x1="${xInicioBarra}" y1="${padArriba - 6}" x2="${xInicioBarra}" y2="${alto - 14}" stroke="#64748B" stroke-width="1.4" />`
    );

    registros.forEach((reg, idx) => {
        const m = calcularMetricasImpacto(reg);
        const yBase = padArriba + idx * altoFila;
        const maxLocal = Math.max(Math.abs(m.pre), Math.abs(m.post), 1);

        const wPre = Math.max(4, Math.round((Math.abs(m.pre) / maxLocal) * anchoMaxBarra));
        const wPost = Math.max(4, Math.round((Math.abs(m.post) / maxLocal) * anchoMaxBarra));
        const colorPost =
            m.clase === "delta-mejora"
                ? "#0F766E"
                : m.clase === "delta-retroceso"
                ? "#DC2626"
                : "#475569";

        const tituloCorto =
            reg.indicador.length > 34 ? `${reg.indicador.slice(0, 32)}…` : reg.indicador;

        if (idx > 0) {
            elementos.push(
                `<line x1="10" y1="${yBase - 6}" x2="${ancho - 10}" y2="${yBase - 6}" stroke="#E2E8F0" stroke-width="1" />`
            );
        }

        // Etiqueta del indicador a la izquierda
        elementos.push(
            `<text x="${xInicioBarra - 12}" y="${yBase + 16}" text-anchor="end" font-size="10.5" font-weight="700" fill="#0F172A" font-family="Segoe UI, Arial, sans-serif">${escaparHtml(tituloCorto)}</text>`
        );
        elementos.push(
            `<text x="${xInicioBarra - 12}" y="${yBase + 31}" text-anchor="end" font-size="9.5" fill="#475569" font-family="Segoe UI, Arial, sans-serif">${escaparHtml(reg.unidad)} (${reg.direccion === "disminuir" ? "meta: bajar" : "meta: subir"})</text>`
        );
        elementos.push(
            `<text x="${xInicioBarra - 12}" y="${yBase + 45}" text-anchor="end" font-size="9" fill="#64748B" font-family="Segoe UI, Arial, sans-serif">N=${reg.participantesN || "-"} | ${escaparHtml(reg.fecha || "")}</text>`
        );

        // Barra Pretest
        elementos.push(
            `<rect x="${xInicioBarra}" y="${yBase + 6}" width="${wPre}" height="18" rx="3" fill="#94A3B8" />`
        );
        elementos.push(
            `<text x="${xInicioBarra + wPre + 6}" y="${yBase + 19}" font-size="10" font-weight="600" fill="#475569" font-family="Segoe UI, Arial, sans-serif">Pre: ${m.pre}</text>`
        );

        // Barra Postest
        elementos.push(
            `<rect x="${xInicioBarra}" y="${yBase + 29}" width="${wPost}" height="18" rx="3" fill="${colorPost}" />`
        );
        elementos.push(
            `<text x="${xInicioBarra + wPost + 6}" y="${yBase + 42}" font-size="10" font-weight="700" fill="${colorPost}" font-family="Segoe UI, Arial, sans-serif">Post: ${m.post} (${escaparHtml(m.textoDelta)})</text>`
        );
    });

    return `
        <div class="svg-chart-card">
            <svg viewBox="0 0 ${ancho} ${alto}" width="100%" role="img" aria-label="Gráfico comparativo Pretest frente a Postest">
                ${elementos.join("\n")}
            </svg>
            <div class="leyenda-grafico">
                <span><i class="dot-pre"></i> Pretest (línea base)</span>
                <span><i class="dot-post-ok"></i> Postest con mejora</span>
                <span><i class="dot-post-alerta"></i> Postest sin mejora / retroceso</span>
                <span>(Cada indicador usa escala proporcional propia para comparar unidades distintas)</span>
            </div>
        </div>
    `;
}

function cssPdfEducativo() {
    return `
        @page { size: A4 landscape; margin: 12mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body { font-family: "Segoe UI", Arial, Helvetica, sans-serif; color: #0F172A; background: #FFFFFF; font-size: 11px; line-height: 1.4; }
        .barra-acciones-pdf { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #F0FDFA; border: 1px solid #99F6E4; padding: 10px 14px; margin-bottom: 16px; border-radius: 8px; }
        .btn-pdf { background: #0F766E; color: #FFFFFF; border: none; padding: 8px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }
        .btn-cerrar-pdf { background: #E2E8F0; color: #0F172A; border: 1px solid #CBD5E1; padding: 8px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 12px; }
        .encabezado-doc { border-bottom: 2px solid #0F766E; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; }
        .encabezado-doc h1 { font-size: 17px; color: #0F766E; margin-bottom: 4px; }
        .meta-doc { font-size: 10.5px; color: #334155; }
        .aviso-etico { background: #FFFBEB; border: 1px solid #FDE68A; border-left: 4px solid #D97706; padding: 7px 10px; font-size: 10px; color: #78350F; margin-bottom: 14px; border-radius: 4px; }
        .ficha-resumen { border: 1px solid #CBD5E1; border-left: 4px solid #0F766E; border-radius: 6px; padding: 10px 12px; margin-bottom: 14px; background: #F8FAFC; }
        .ficha-resumen p { margin-bottom: 5px; }
        .bloque-avoid { break-inside: avoid; page-break-inside: avoid; margin-bottom: 14px; }
        h2 { font-size: 13px; color: #115E59; margin: 14px 0 8px 0; }
        table { width: 100%; border-collapse: collapse; table-layout: fixed; margin-bottom: 12px; }
        th, td { border: 1px solid #CBD5E1; padding: 6px 8px; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; }
        thead th { background: #0F766E; color: #FFFFFF; text-align: left; font-size: 10px; }
        tbody tr:nth-child(even) { background: #F8FAFC; }
        .pill-momento { display: inline-block; padding: 2px 7px; border-radius: 999px; background: #CCFBF1; color: #115E59; font-weight: 700; font-size: 9.5px; margin-bottom: 4px; }
        .tiempo-celda { font-weight: 700; color: #0F766E; margin-top: 3px; }
        .pill-estado { display: inline-block; padding: 2px 7px; border-radius: 999px; font-weight: 700; font-size: 9.5px; }
        .est-Planificado { background: #E2E8F0; color: #334155; }
        .est-En { background: #FEF3C7; color: #92400E; }
        .est-Consolidado { background: #DCFCE7; color: #166534; }
        .delta-mejora { background: #DCFCE7; color: #166534; padding: 2px 6px; border-radius: 999px; font-weight: 700; font-size: 9.5px; display: inline-block; }
        .delta-neutro { background: #E2E8F0; color: #334155; padding: 2px 6px; border-radius: 999px; font-weight: 700; font-size: 9.5px; display: inline-block; }
        .delta-retroceso { background: #FEE2E2; color: #991B1B; padding: 2px 6px; border-radius: 999px; font-weight: 700; font-size: 9.5px; display: inline-block; }
        .svg-chart-card { border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px; background: #FFFFFF; margin: 8px 0 12px 0; }
        .leyenda-grafico { display: flex; flex-wrap: wrap; gap: 14px; font-size: 9.5px; color: #334155; margin-top: 6px; justify-content: center; }
        .leyenda-grafico i { display: inline-block; width: 10px; height: 10px; border-radius: 999px; vertical-align: middle; margin-right: 4px; }
        .dot-pre { background: #94A3B8; }
        .dot-post-ok { background: #0F766E; }
        .dot-post-alerta { background: #DC2626; }
        .grafico-vacio { padding: 10px; font-style: italic; color: #64748B; }
        .sub-detalle { font-size: 9.5px; color: #475569; margin-top: 3px; }
        @media print { .barra-acciones-pdf { display: none !important; } }
    `;
}

function abrirVentanaPdfEdu(tituloArchivo, cuerpoHtml) {
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>${escaparHtml(tituloArchivo)}</title>
    <style>${cssPdfEducativo()}</style>
</head>
<body>
    <div class="barra-acciones-pdf">
        <div><strong>Vista previa para PDF (A4 horizontal):</strong> elige <em>Guardar como PDF</em> y mantén activada la opción <em>Gráficos de fondo</em>.</div>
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
        alert("El navegador bloqueó la ventana emergente para generar el PDF. Permite ventanas emergentes en localhost y vuelve a pulsar el botón.");
        return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
}

function encabezadoProyectoHtml(tituloDoc, proyecto) {
    const fechaHoy = new Date().toISOString().split("T")[0];
    return `
        <header class="encabezado-doc">
            <div>
                <h1>${escaparHtml(tituloDoc)}</h1>
                <div class="meta-doc">
                    <strong>Proyecto / Aula:</strong> ${escaparHtml(proyecto.codigo)} &nbsp;|&nbsp;
                    <strong>Nivel y grupo:</strong> ${escaparHtml(proyecto.nivel)} – ${escaparHtml(proyecto.grupo)} &nbsp;|&nbsp;
                    <strong>Destinatarios:</strong> ${escaparHtml(proyecto.destinatario)}
                </div>
            </div>
            <div class="meta-doc"><strong>Fecha de emisión:</strong> ${fechaHoy}</div>
        </header>
        <div class="aviso-etico">
            <strong>Resguardo ético e institucional:</strong> Documento educativo generado localmente (autorización institucional registrada el ${escaparHtml(proyecto.fechaAutorizacion || fechaHoy)}). No incluir nombres propios ni datos personales sensibles de menores o familias en documentos grupales.
        </div>
    `;
}

function tablaAjustesHtml(ajustes) {
    if (!ajustes || ajustes.length === 0) {
        return `<p class="grafico-vacio">Sin acciones de plan escolar ni ajustes razonables registrados.</p>`;
    }
    const filas = ajustes
        .map((a) => {
            const claseEst = a.estado === "Consolidado" ? "est-Consolidado" : a.estado === "En aplicación" ? "est-En" : "est-Planificado";
            return `
                <tr>
                    <td>
                        <strong>${escaparHtml(a.tipoPlan)}</strong>
                        <div class="sub-detalle">${escaparHtml(a.dimension)}</div>
                        ${a.origenVinculo ? `<div class="sub-detalle"><strong>Origen:</strong> ${escaparHtml(a.origenVinculo)}</div>` : ""}
                    </td>
                    <td>${escaparHtml(a.barrera)}</td>
                    <td>${escaparHtml(a.ajusteAula)}</td>
                    <td>${escaparHtml(a.pautaFamilia || "-")}</td>
                    <td>
                        <div>${escaparHtml(a.responsable || "-")}</div>
                        <div style="margin-top:4px;"><span class="pill-estado ${claseEst}">${escaparHtml(a.estado)}</span></div>
                    </td>
                </tr>
            `;
        })
        .join("");

    return `
        <table>
            <thead>
                <tr>
                    <th style="width:17%;"><strong>Tipo / Dimensión</strong></th>
                    <th style="width:20%;"><strong>Barrera / Necesidad</strong></th>
                    <th style="width:26%;"><strong>Ajuste / Pauta en Aula</strong></th>
                    <th style="width:22%;"><strong>Pauta para Familia</strong></th>
                    <th style="width:15%;"><strong>Responsable / Estado</strong></th>
                </tr>
            </thead>
            <tbody>${filas}</tbody>
        </table>
    `;
}

export function exportarGuionTallerPdf({ proyecto, taller }) {
    if (!proyecto || !taller) return;
    const fechaHoy = new Date().toISOString().split("T")[0];
    const totalMin = (taller.bloques || []).reduce((acc, b) => acc + (Number(b.duracion) || 0), 0);

    const filasBloques =
        (taller.bloques || []).length === 0
            ? `<tr><td colspan="5">Sin momentos didácticos registrados aún en este taller.</td></tr>`
            : taller.bloques
                  .map(
                      (b, idx) => `
                <tr>
                    <td>
                        <span class="pill-momento">${idx + 1}. ${escaparHtml(b.momento)}</span>
                        <div class="tiempo-celda">${Number(b.duracion) || 0} min</div>
                    </td>
                    <td>
                        <strong>${escaparHtml(b.actividad)}</strong>
                        ${b.consigna ? `<div style="margin-top:4px;color:#334155;">${escaparHtml(b.consigna)}</div>` : ""}
                    </td>
                    <td>${escaparHtml((b.estrategias || []).join("; ") || "-")}</td>
                    <td>${escaparHtml(b.materiales || "-")}</td>
                    <td>${escaparHtml(b.indicador || "-")}</td>
                </tr>
            `
                  )
                  .join("");

    const cuerpo = `
        ${encabezadoProyectoHtml(`Guion de Taller Psicoeducativo: ${taller.titulo}`, proyecto)}
        <div class="ficha-resumen">
            <p><strong>Eje temático:</strong> ${escaparHtml(taller.eje)} &nbsp;|&nbsp;
               <strong>Metodología predominante:</strong> ${escaparHtml(taller.metodologia)} &nbsp;|&nbsp;
               <strong>Fecha programada:</strong> ${escaparHtml(taller.fecha || "Sin fecha")} &nbsp;|&nbsp;
               <strong>Participantes estimados:</strong> ${escaparHtml(taller.participantes || "No especificado")} &nbsp;|&nbsp;
               <strong>Tiempo asignado:</strong> ${totalMin} min (Meta: ${Number(taller.duracionMeta) || 60} min)</p>
            <p><strong>Objetivo general:</strong> ${escaparHtml(taller.objetivoGeneral || "-")}</p>
            <p style="margin-bottom:0;"><strong>Objetivo específico operativo:</strong> ${escaparHtml(taller.objetivoEspecifico || "-")}</p>
        </div>

        <h2>Secuencia Didáctica por Momentos</h2>
        <table>
            <thead>
                <tr>
                    <th style="width:16%;"><strong>Momento / Tiempo</strong></th>
                    <th style="width:31%;"><strong>Actividad y Consigna Operativa</strong></th>
                    <th style="width:19%;"><strong>Estrategias MTSS / DUA</strong></th>
                    <th style="width:15%;"><strong>Materiales</strong></th>
                    <th style="width:19%;"><strong>Indicador de Verificación</strong></th>
                </tr>
            </thead>
            <tbody>${filasBloques}</tbody>
        </table>
    `;

    abrirVentanaPdfEdu(`Guion_Taller_${proyecto.codigo}_${fechaHoy}`, cuerpo);
}

export function exportarPlanEducativoPdf({ proyecto }) {
    if (!proyecto) return;
    const fechaHoy = new Date().toISOString().split("T")[0];
    const cuerpo = `
        ${encabezadoProyectoHtml("Plan Escolar y Matriz de Ajustes Razonables (PEI / PAI)", proyecto)}
        <h2>Matriz de Barreras, Ajustes en Aula y Pautas Familiares</h2>
        ${tablaAjustesHtml(proyecto.planAjustes || [])}
    `;
    abrirVentanaPdfEdu(`Plan_Ajustes_${proyecto.codigo}_${fechaHoy}`, cuerpo);
}

export function exportarInformeEducativoPdf({ proyecto, estrategiasObjetos }) {
    if (!proyecto) return;
    const fechaHoy = new Date().toISOString().split("T")[0];

    const filasTalleres =
        (proyecto.talleres || []).length === 0
            ? `<tr><td colspan="5">Sin talleres registrados en este proyecto.</td></tr>`
            : proyecto.talleres
                  .map((t) => {
                      const mins = (t.bloques || []).reduce((acc, b) => acc + (Number(b.duracion) || 0), 0);
                      return `
                        <tr>
                            <td><strong>${escaparHtml(t.titulo)}</strong><div class="sub-detalle">${escaparHtml(t.fecha || "-")}</div></td>
                            <td>${escaparHtml(t.eje)}</td>
                            <td>${escaparHtml(t.metodologia)}</td>
                            <td>${escaparHtml(t.objetivoEspecifico || t.objetivoGeneral || "-")}</td>
                            <td style="text-align:center;">${(t.bloques || []).length} mom. / ${mins} min</td>
                        </tr>
                    `;
                  })
                  .join("");

    const filasEstrategias =
        (estrategiasObjetos || []).length === 0
            ? `<tr><td colspan="3">Sin estrategias MTSS / DUA marcadas en el banco.</td></tr>`
            : estrategiasObjetos
                  .map(
                      (e) => `
                <tr>
                    <td><strong>${escaparHtml(e.nombre)}</strong></td>
                    <td>${escaparHtml(e.descripcion)}</td>
                    <td>${escaparHtml(e.aplicacion_aula)}</td>
                </tr>
            `
                  )
                  .join("");

    const regsImp = proyecto.impactoRegistros || [];
    const svgImpacto = generarSvgImpactoPrePost(regsImp);

    const filasImpacto =
        regsImp.length === 0
            ? `<tr><td colspan="6">Sin indicadores Pre / Post registrados aún.</td></tr>`
            : regsImp
                  .map((r) => {
                      const m = calcularMetricasImpacto(r);
                      return `
                        <tr>
                            <td><strong>${escaparHtml(r.indicador)}</strong><div class="sub-detalle">${escaparHtml(r.unidad)} (${escaparHtml(r.fecha || "-")})</div></td>
                            <td style="text-align:center;">${m.pre}</td>
                            <td style="text-align:center;"><strong>${m.post}</strong></td>
                            <td style="text-align:center;"><span class="${m.clase}">${escaparHtml(m.textoDelta)}</span><div class="sub-detalle">${escaparHtml(m.resultado)}</div></td>
                            <td style="text-align:center;">N=${r.participantesN || "-"} / ${r.sesionesEjecutadas || 1} ses.</td>
                            <td>${escaparHtml(r.observaciones || "-")}</td>
                        </tr>
                    `;
                  })
                  .join("");

    const cuerpo = `
        ${encabezadoProyectoHtml("Informe Educativo Consolidado (Talleres, Ajustes e Impacto)", proyecto)}

        <section class="bloque-avoid">
            <h2>1. Estrategias Educativas Seleccionadas (MTSS / PBIS y DUA)</h2>
            <table>
                <thead>
                    <tr>
                        <th style="width:27%;"><strong>Estrategia</strong></th>
                        <th style="width:37%;"><strong>Descripción</strong></th>
                        <th style="width:36%;"><strong>Aplicación en Aula / Taller</strong></th>
                    </tr>
                </thead>
                <tbody>${filasEstrategias}</tbody>
            </table>
        </section>

        <section class="bloque-avoid">
            <h2>2. Programa de Talleres Psicoeducativos</h2>
            <table>
                <thead>
                    <tr>
                        <th style="width:22%;"><strong>Taller / Fecha</strong></th>
                        <th style="width:18%;"><strong>Eje Temático</strong></th>
                        <th style="width:18%;"><strong>Metodología</strong></th>
                        <th style="width:30%;"><strong>Objetivo Operativo</strong></th>
                        <th style="width:12%;text-align:center;"><strong>Duración</strong></th>
                    </tr>
                </thead>
                <tbody>${filasTalleres}</tbody>
            </table>
        </section>

        <section class="bloque-avoid">
            <h2>3. Plan Escolar y Matriz de Ajustes Razonables</h2>
            ${tablaAjustesHtml(proyecto.planAjustes || [])}
        </section>

        <section class="bloque-avoid">
            <h2>4. Evaluación de Impacto Educativo (Pretest frente a Postest)</h2>
            ${svgImpacto}
            <table>
                <thead>
                    <tr>
                        <th style="width:23%;"><strong>Indicador / Unidad</strong></th>
                        <th style="width:9%;text-align:center;"><strong>Pretest</strong></th>
                        <th style="width:9%;text-align:center;"><strong>Postest</strong></th>
                        <th style="width:18%;text-align:center;"><strong>Variación</strong></th>
                        <th style="width:13%;text-align:center;"><strong>Cobertura</strong></th>
                        <th style="width:28%;"><strong>Observaciones y Sostenibilidad</strong></th>
                    </tr>
                </thead>
                <tbody>${filasImpacto}</tbody>
            </table>
        </section>
    `;

    abrirVentanaPdfEdu(`Informe_Educativo_${proyecto.codigo}_${fechaHoy}`, cuerpo);
}