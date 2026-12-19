const estadoGuia = {
    datos: null,
    modoActivo: "aba_cuatro_terminos"
};

async function cargarDatosGuia() {
    const resp = await fetch("../data/afc_guia.json", { cache: "no-store" });
    if (!resp.ok) {
        throw new Error(`Error HTTP ${resp.status} al cargar afc_guia.json.`);
    }
    return resp.json();
}

function crearTarjetaAyuda(info) {
    const caja = document.createElement("div");
    caja.className = "caja-guia-campo";

    const titulo = document.createElement("strong");
    titulo.textContent = info.titulo;

    const pQue = document.createElement("p");
    pQue.innerHTML = `<b>Qué registrar:</b> `;
    pQue.append(document.createTextNode(info.que_es));

    const pPreg = document.createElement("p");
    pPreg.innerHTML = `<b>Pregunta guía:</b> `;
    pPreg.append(document.createTextNode(info.pregunta_clave));

    const pEj = document.createElement("p");
    pEj.className = "guia-ejemplo-ok";
    pEj.innerHTML = `<b>Ejemplo adecuado:</b> `;
    pEj.append(document.createTextNode(info.ejemplo_correcto));

    const pErr = document.createElement("p");
    pErr.className = "guia-ejemplo-error";
    pErr.innerHTML = `<b>Error a evitar:</b> `;
    pErr.append(document.createTextNode(info.error_evitar));

    const pRef = document.createElement("small");
    pRef.className = "texto-suave";
    pRef.textContent = `Respaldo teórico: ${info.respaldo}`;

    caja.append(titulo, pQue, pPreg, pEj, pErr, pRef);
    return caja;
}

function inyectarBotonesAyudaEnCampos() {
    if (!estadoGuia.datos?.campos) return;

    for (const [idCampo, info] of Object.entries(estadoGuia.datos.campos)) {
        const label = document.querySelector(`#form-eslabon-afc label[for="${idCampo}"]`);
        if (!label || label.querySelector(".btn-ayuda-campo")) continue;

        label.classList.add("label-con-ayuda");

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-ayuda-campo";
        btn.title = `Ver guía para: ${info.titulo}`;
        btn.setAttribute("aria-label", `Ver guía para ${info.titulo}`);
        btn.textContent = "?";

        btn.addEventListener("click", (ev) => {
            ev.preventDefault();
            const contenedorCampo = label.closest(".campo");
            if (!contenedorCampo) return;

            const existente = contenedorCampo.querySelector(".caja-guia-campo");
            if (existente) {
                existente.remove();
                btn.classList.remove("abierto");
                return;
            }

            const tarjeta = crearTarjetaAyuda(info);
            contenedorCampo.appendChild(tarjeta);
            btn.classList.add("abierto");
        });

        label.appendChild(btn);
    }

    // Inyecta boton de ayuda tambien en el bloque de funciones conductuales
    const encabezadoFunciones = document.getElementById("titulo-funciones-afc");
    if (encabezadoFunciones && estadoGuia.datos.guia_funciones && !encabezadoFunciones.querySelector(".btn-ayuda-campo")) {
        const infoFunc = estadoGuia.datos.guia_funciones;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-ayuda-campo";
        btn.title = "Ver guía sobre funciones de la conducta";
        btn.textContent = "?";

        btn.addEventListener("click", () => {
            const padre = encabezadoFunciones.parentElement;
            if (!padre) return;
            const existente = padre.querySelector(".caja-guia-campo");
            if (existente) {
                existente.remove();
                btn.classList.remove("abierto");
                return;
            }
            const tarjeta = crearTarjetaAyuda(infoFunc);
            encabezadoFunciones.insertAdjacentElement("afterend", tarjeta);
            btn.classList.add("abierto");
        });

        encabezadoFunciones.appendChild(btn);
    }
}

export function actualizarGuiaModo(modo) {
    estadoGuia.modoActivo = modo;
    const panel = document.getElementById("panel-guia-completa-afc");
    if (!panel || !estadoGuia.datos) return;

    panel.textContent = "";

    const esClinico = modo === "clinico_integrado";
    const cabecera = document.createElement("div");
    cabecera.className = "instrumento-cabecera";

    const titulo = document.createElement("h4");
    titulo.style.color = esClinico ? "#6B21A8" : "var(--color-primario)";
    titulo.textContent = esClinico
        ? "Guía rápida de llenado - Modelo Clínico Integrado (Froxán: Clásico + Operante)"
        : "Guía rápida de llenado - Modelo ABA de Cuatro Términos (OM - A - B - C)";

    const btnCerrar = document.createElement("button");
    btnCerrar.type = "button";
    btnCerrar.className = "btn-secundario";
    btnCerrar.style.padding = "4px 10px";
    btnCerrar.style.fontSize = "0.8rem";
    btnCerrar.textContent = "Ocultar guía";
    btnCerrar.addEventListener("click", () => {
        panel.classList.add("oculto");
    });

    cabecera.append(titulo, btnCerrar);
    panel.appendChild(cabecera);

    const reglas = estadoGuia.datos.reglas_oro?.[modo] || [];
    if (reglas.length > 0) {
        const cajaReglas = document.createElement("div");
        cajaReglas.className = "alerta alerta-etica";
        cajaReglas.style.marginTop = "10px";

        const sub = document.createElement("strong");
        sub.textContent = "Reglas clave de este enfoque:";
        cajaReglas.appendChild(sub);

        const ul = document.createElement("ul");
        ul.style.marginTop = "6px";
        ul.style.paddingLeft = "18px";
        for (const r of reglas) {
            const li = document.createElement("li");
            li.textContent = r;
            ul.appendChild(li);
        }
        cajaReglas.appendChild(ul);
        panel.appendChild(cajaReglas);
    }

    const listaCampos = Object.values(estadoGuia.datos.campos || {}).filter(
        (item) => item.modo === modo
    );

    const grid = document.createElement("div");
    grid.className = "grid-guia-completa";
    for (const item of listaCampos) {
        grid.appendChild(crearTarjetaAyuda(item));
    }
    if (estadoGuia.datos.guia_funciones) {
        grid.appendChild(crearTarjetaAyuda(estadoGuia.datos.guia_funciones));
    }
    panel.appendChild(grid);
}

export async function inicializarGuiaAfc({ obtenerModoActivo }) {
    const btnToggle = document.getElementById("btn-toggle-guia-completa");
    const panel = document.getElementById("panel-guia-completa-afc");

    try {
        estadoGuia.datos = await cargarDatosGuia();
        inyectarBotonesAyudaEnCampos();
        actualizarGuiaModo(obtenerModoActivo());

        btnToggle?.addEventListener("click", () => {
            if (!panel) return;
            actualizarGuiaModo(obtenerModoActivo());
            panel.classList.toggle("oculto");
        });
    } catch (error) {
        console.error("No se pudo cargar la guía AFC:", error);
    }
}