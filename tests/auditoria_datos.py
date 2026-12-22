import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

ARCHIVOS_REQUERIDOS = [
    "src/index.html",
    "src/css/estilos.css",
    "src/js/app.js",
    "src/js/tutorial.js",
    "src/js/recomendador.js",
    "src/js/afc.js",
    "src/js/asistente_afc.js",
    "src/js/guia_afc.js",
    "src/js/exportar_afc_pdf.js",
    "src/js/intervencion.js",
    "src/js/exportar_mod4_pdf.js",
    "src/js/educativo.js",
    "src/js/exportar_mod5_pdf.js",
    "data/instrumentos.json",
    "data/afc_taxonomia.json",
    "data/afc_guia.json",
    "data/tecnicas_conductuales.json",
    "data/estrategias_educativas.json",
]

errores = []
advertencias = []


def cargar_json(ruta_relativa: str):
    ruta = RAIZ / ruta_relativa
    try:
        return json.loads(ruta.read_text(encoding="utf-8"))
    except Exception as exc:
        errores.append(f"JSON invalido en {ruta_relativa}: {exc}")
        return None


def auditar():
    print("=== AUDITORIA INTEGRAL DEL REPOSITORIO ===\n")

    # 1. Verificar existencia de archivos clave
    for rel in ARCHIVOS_REQUERIDOS:
        if not (RAIZ / rel).exists():
            errores.append(f"Falta archivo requerido: {rel}")

    if not (RAIZ / "servidor.py").exists():
        advertencias.append("No se encontro servidor.py en la raiz (opcional si se usa Live Server).")

    if not (RAIZ / ".gitignore").exists():
        advertencias.append("Falta .gitignore en la raiz para bloquear respaldos .json y temporales.")

    if errores:
        informar_resultado()
        return

    # 2. Validar sintaxis de todos los catalogos JSON
    inst_data = cargar_json("data/instrumentos.json")
    afc_tax = cargar_json("data/afc_taxonomia.json")
    afc_guia = cargar_json("data/afc_guia.json")
    tec_data = cargar_json("data/tecnicas_conductuales.json")
    edu_data = cargar_json("data/estrategias_educativas.json")

    if not all([inst_data, afc_tax, afc_guia, tec_data, edu_data]):
        informar_resultado()
        return

    # 3. Integridad referencial: funciones de tecnicas_conductuales -> afc_taxonomia
    ids_funciones = {f["id"] for f in afc_tax.get("funciones_conducta", [])}
    enfoques_validos = set(tec_data.get("enfoques", {}).keys())
    propositos_validos = set(tec_data.get("propositos", {}).keys())
    ids_tec_vistos = set()

    for tec in tec_data.get("tecnicas", []):
        tid = tec.get("id", "sin_id")
        if tid in ids_tec_vistos:
            errores.append(f"ID de tecnica duplicado: {tid}")
        ids_tec_vistos.add(tid)

        if tec.get("enfoque") not in enfoques_validos:
            errores.append(f"Tecnica {tid} usa enfoque no declarado: {tec.get('enfoque')}")
        if tec.get("proposito") not in propositos_validos:
            errores.append(f"Tecnica {tid} usa proposito no declarado: {tec.get('proposito')}")

        for fn in tec.get("funciones_indicadas", []):
            if fn not in ids_funciones:
                errores.append(f"Tecnica {tid} referencia funcion_indicada inexistente: {fn}")
        for fn in tec.get("funciones_contraindicadas", []):
            if fn not in ids_funciones:
                errores.append(f"Tecnica {tid} referencia funcion_contraindicada inexistente: {fn}")

        if not str(tec.get("alerta_etica", "")).strip():
            advertencias.append(f"Tecnica {tid} sin alerta_etica.")
        if not str(tec.get("referencia_apa", "")).strip():
            advertencias.append(f"Tecnica {tid} sin referencia_apa.")

    # 4. Integridad del catalogo educativo (Modulo 5)
    niveles_edu = set(edu_data.get("niveles_mtss", {}).keys())
    dest_edu = set(edu_data.get("destinatarios", {}).keys())
    focos_edu = set(edu_data.get("focos", {}).keys())
    ids_edu_vistos = set()

    for est in edu_data.get("estrategias", []):
        eid = est.get("id", "sin_id")
        if eid in ids_edu_vistos:
            errores.append(f"ID de estrategia educativa duplicado: {eid}")
        ids_edu_vistos.add(eid)

        if est.get("nivel") not in niveles_edu:
            errores.append(f"Estrategia {eid} usa nivel MTSS no declarado: {est.get('nivel')}")
        if est.get("foco") not in focos_edu:
            errores.append(f"Estrategia {eid} usa foco educativo no declarado: {est.get('foco')}")
        for d in est.get("destinatarios", []):
            if d not in dest_edu:
                errores.append(f"Estrategia {eid} usa destinatario no declarado: {d}")
        if not str(est.get("alerta_etica", "")).strip() or not str(est.get("referencia_apa", "")).strip():
            advertencias.append(f"Estrategia {eid} con alerta_etica o referencia_apa incompleta.")

    # 5. Correspondencia de vistas e IDs en src/index.html
    html = (RAIZ / "src/index.html").read_text(encoding="utf-8")
    vistas_nav = set(re.findall(r'data-vista="([^"]+)"', html))
    vistas_sec = set(re.findall(r'id="vista-([^"]+)"', html))
    for v in vistas_nav:
        if v not in vistas_sec:
            errores.append(f"El boton data-vista='{v}' no tiene <section id='vista-{v}'> en src/index.html.")

    ids_html = set(re.findall(r'id="([^"]+)"', html))
    for campo_guia in afc_guia.get("campos", {}).keys():
        if campo_guia not in ids_html:
            errores.append(f"El campo '{campo_guia}' de data/afc_guia.json no existe en src/index.html.")

    # 6. Higiene de codigo: ausencia de restos de BYOK o claves en src/
    patrones_prohibidos = [
        (r"byok-proveedor", "Resto de interfaz BYOK"),
        (r"generativelanguage\.googleapis\.com", "Endpoint externo de API"),
        (r"AIza[0-9A-Za-z\-_]{20,}", "Posible clave API de Google expuesta"),
        (r"sk-[A-Za-z0-9]{20,}", "Posible clave API de OpenAI expuesta"),
    ]
    for archivo_src in (RAIZ / "src").rglob("*"):
        if archivo_src.is_file() and archivo_src.suffix in {".html", ".js", ".css"}:
            contenido = archivo_src.read_text(encoding="utf-8", errors="ignore")
            for patron, descripcion in patrones_prohibidos:
                if re.search(patron, contenido):
                    errores.append(f"{descripcion} detectado en {archivo_src.relative_to(RAIZ)}")

    # 7. Resumen estadistico
    print(f"- Instrumentos de evaluacion (Mod. 2): {len(inst_data.get('instrumentos', []))}")
    print(f"- Categorias funcionales AFC (Mod. 3): {len(ids_funciones)} (esquema v{afc_tax.get('version_esquema')})")
    print(f"- Campos con guia interactiva AFC: {len(afc_guia.get('campos', {}))}")
    print(f"- Tecnicas de intervencion (Mod. 4): {len(ids_tec_vistos)} en {len(enfoques_validos)} enfoques (esquema v{tec_data.get('version_esquema')})")
    print(f"- Estrategias educativas (Mod. 5): {len(ids_edu_vistos)} (esquema v{edu_data.get('version_esquema')})")
    print(f"- Vistas conectadas en index.html: {sorted(vistas_nav)}\n")

    informar_resultado()


def informar_resultado():
    if advertencias:
        print(f"ADVERTENCIAS ({len(advertencias)}):")
        for a in advertencias:
            print(f"  [!] {a}")
        print()

    if errores:
        print(f"ERRORES CRITICOS ({len(errores)}):")
        for e in errores:
            print(f"  [X] {e}")
        sys.exit(1)

    print("AUDITORIA APROBADA: 0 errores criticos detectados.")
    sys.exit(0)


if __name__ == "__main__":
    auditar()