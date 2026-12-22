const CLAVE_TUTORIAL_VISTO = "psico_app_tutorial_visto_v1";

const CAPITULOS_TUTORIAL = [
    { id: "intro", etiqueta: "Inicio" },
    { id: "mod1", etiqueta: "Mód. 1" },
    { id: "mod2", etiqueta: "Mód. 2" },
    { id: "mod3", etiqueta: "Mód. 3" },
    { id: "mod4", etiqueta: "Mód. 4" },
    { id: "mod5", etiqueta: "Mód. 5" }
];

const PASOS_TUTORIAL = [
    // --- INTRODUCCION ---
    {
        capitulo: "intro",
        vista: "inicio",
        selector: ".marca",
        etiqueta: "Bienvenida y funcionamiento",
        titulo: "Bienvenido a Psicología Aplicada (100 % local)",
        descripcion:
            "Esta aplicación integra cinco módulos clínicos y educativos que se ejecutan completamente dentro de tu dispositivo sin enviar datos a servidores externos.",
        detalles: [
            "Privacidad local-first: todos los registros se guardan únicamente en este navegador y en los archivos .json que tú decidas descargar.",
            "Navegación libre en esta guía: usa Siguiente / Anterior, las flechas del teclado o los botones de capítulos arriba para saltar directo a cualquier módulo.",
            "Control total: puedes cerrar el recorrido en cualquier instante con Saltar tutorial o la tecla Esc."
        ],
        consejo:
            "Utiliza siempre códigos seudonimizados (por ejemplo, CASO-01 o IE-3B) en lugar de nombres reales o documentos de identidad."
    },

    // --- MODULO 1 ---
    {
        capitulo: "mod1",
        vista: "inicio",
        selector: "#form-consentimiento",
        etiqueta: "Módulo 1 – Registro de caso",
        titulo: "Cómo llenar los datos iniciales y activar la compuerta ética",
        descripcion:
            "Para habilitar los módulos clínicos (2, 3 y 4), registra primero un caso seudonimizado y confirma el consentimiento informado.",
        detalles: [
            "Código o pseudónimo: identificador interno del caso (sirve como llave para autoguardar y reabrir el expediente).",
            "Edad (años y meses): la app convierte ambos valores a meses totales para filtrar pruebas psicométricas con precisión en el Módulo 2.",
            "Fecha y quién otorga el consentimiento: documenta la vigencia ética y figura en el encabezado de tus reportes PDF.",
            "Casilla de confirmación + Activar sesión de trabajo: desbloquea de inmediato los Módulos 2, 3 y 4 y guarda el caso en este navegador."
        ],
        consejo:
            "Si ya habías trabajado con un código antes, al activarlo nuevamente o seleccionarlo abajo recuperarás su AFC y sus avances del Módulo 4."
    },
    {
        capitulo: "mod1",
        vista: "inicio",
        selector: ".topbar",
        etiqueta: "Módulo 1 – Barra superior",
        titulo: "Indicadores permanentes y acceso a la guía",
        descripcion:
            "Esta barra acompaña todas las vistas para confirmar en todo momento sobre qué caso estás trabajando.",
        detalles: [
            "Indicador izquierdo: muestra el código activo, la edad en años/meses y su equivalente total en meses.",
            "Insignia de consentimiento: aparece en ámbar (pendiente) antes de activar un caso y cambia a verde cuando la compuerta ética está habilitada.",
            "Botón ? Guía de uso: permite volver a abrir este tutorial completo desde cualquier módulo y saltar al apartado que necesites repasar."
        ],
        consejo:
            "Antes de registrar datos nuevos, comprueba arriba a la izquierda que esté activo el código del caso correcto."
    },
    {
        capitulo: "mod1",
        vista: "inicio",
        selector: "#vista-inicio .barra-respaldo-mod4",
        etiqueta: "Módulo 1 – Progreso y respaldos",
        titulo: "Cómo guardar tu progreso, trasladar casos y limpiar el equipo",
        descripcion:
            "Tus cambios se autoguardan automáticamente en el navegador, pero aquí administras copias portátiles en archivo .json y la limpieza segura.",
        detalles: [
            "Casos guardados + Abrir caso seleccionado: permite cambiar entre distintos casos guardados en este equipo sin perder sus avances.",
            "Guardar expediente completo (.json): descarga en un solo archivo el caso (Mód. 1), todas sus cadenas del AFC (Mód. 3) y sus objetivos, sesiones y gráficos (Mód. 4).",
            "Cargar expediente (.json): restaura un archivo descargado previamente en esta u otra computadora.",
            "Limpiar datos locales de este navegador: borra de inmediato todos los casos clínicos y proyectos educativos almacenados localmente."
        ],
        consejo:
            "En computadoras compartidas, descarga primero tu archivo .json y luego pulsa Limpiar datos locales antes de cerrar."
    },

    // --- MODULO 2 ---
    {
        capitulo: "mod2",
        vista: "recomendador",
        desbloquearPanel: "recomendador",
        selector: "#form-recomendador",
        etiqueta: "Módulo 2 – Filtros evaluativos",
        titulo: "Recomendador escalonado de instrumentos psicológicos",
        descripcion:
            "Filtra metadatos teóricos del catálogo local cruzando automáticamente la edad en meses del caso con tus criterios evaluativos.",
        detalles: [
            "Propósito y Hipótesis DSM-5-TR: acota entre cribado, formulación diagnóstica o monitoreo y enfoca la batería en una hipótesis clínica o educativa.",
            "Precisión por hipótesis: alterna entre solo pruebas nucleares, nucleares + complementarias o incluir descarte diferencial.",
            "Dominio funcional y Buscar por sigla: localiza instrumentos específicos por área (atención, lenguaje, conducta adaptativa) o por nombre.",
            "Fuentes disponibles y Acreditación editorial: excluye pruebas que requieran informantes no disponibles (docente, cuidadores) o licencia comercial.",
            "Generar propuesta escalonada: ejecuta el cruce y clasifica las pruebas compatibles."
        ],
        consejo:
            "Si el evaluado es menor de edad, desmarca Autorreporte cuando no corresponda a su perfil para depurar la lista."
    },
    {
        capitulo: "mod2",
        vista: "recomendador",
        desbloquearPanel: "recomendador",
        selector: "#panel-recomendador",
        etiqueta: "Módulo 2 – Lectura de resultados",
        titulo: "Cómo interpretar los 3 niveles, alertas y descartados",
        descripcion:
            "Debajo del formulario aparecerá la propuesta ordenada en tres niveles progresivos de profundidad evaluativa.",
        detalles: [
            "Niveles 1, 2 y 3: ordena de tamizaje y entrevista (Nivel 1), núcleo evaluativo comprensivo (Nivel 2) y profundización diferencial (Nivel 3).",
            "Control de redundancia: avisa si dos pruebas seleccionadas solapan el mismo constructo para evitar sobre-evaluación.",
            "Tarjetas de instrumento: detallan justificación clínica, rango etario en meses, tiempo estimado, alerta ética sobre baremos locales y cita APA.",
            "Ver instrumentos descartados y motivo: desplegable transparente al final que explica por qué se excluyó cada prueba (edad, informante o dominio)."
        ],
        consejo:
            "Usa los resultados como insumo de planificación; la decisión final y la verificación de baremos corresponden siempre al evaluador."
    },

    // --- MODULO 3 ---
    {
        capitulo: "mod3",
        vista: "afc",
        desbloquearPanel: "afc",
        selector: "#panel-afc .toggle-modo-afc",
        subirATarjeta: true,
        etiqueta: "Módulo 3 – Modalidades AFC",
        titulo: "Alterna entre ABA (4 términos) y Clínico Integrado (Froxán)",
        descripcion:
            "El Módulo 3 permite construir análisis funcionales con dos marcos teóricos complementarios dentro del mismo caso.",
        detalles: [
            "ABA (4 términos: OM - A - B - C): ideal para neurodesarrollo, conducta infantil y modificación de conducta basada en operaciones motivadoras y contingencias operantes.",
            "Clínico integrado (Froxán: Clásico + Operante): ideal para adolescentes y adultos con ansiedad, depresión o cadenas emocionales que integran variables disposicionales, condicionamiento clásico y operante.",
            "Nota teórica dinámica: explica debajo de los botones qué procesos evalúa la modalidad seleccionada."
        ],
        consejo:
            "Puedes incluso combinar eslabones de distinta modalidad dentro de una misma cadena si el caso clínico lo requiere."
    },
    {
        capitulo: "mod3",
        vista: "afc",
        desbloquearPanel: "afc",
        selector: "#form-nueva-cadena",
        subirATarjeta: true,
        etiqueta: "Módulo 3 – Cadenas y PDF",
        titulo: "Gestiona múltiples cadenas conductuales y exporta a PDF",
        descripcion:
            "Organiza conductas o contextos diferentes en pestañas separadas dentro del mismo caso.",
        detalles: [
            "Pestañas de cadenas: cada botón cambia la cadena activa para editarla o visualizarla sin mezclar episodios de contextos distintos (p. ej., casa frente a aula).",
            "+ Crear cadena: añade una nueva pestaña indicando su nombre y situación general.",
            "Exportar síntesis AFC (PDF): genera un reporte vectorial en hoja A4 horizontal con las tablas de cada cadena, conectores SVG y la síntesis multifuncional global."
        ],
        consejo:
            "Crea una cadena independiente por cada conducta problema o contexto relevante antes de registrar eslabones."
    },
    {
        capitulo: "mod3",
        vista: "afc",
        desbloquearPanel: "afc",
        selector: ".panel-asistente-ia",
        etiqueta: "Módulo 3 – Puente JSON gratuito",
        titulo: "Asistente AFC por Puente JSON (sin claves API ni costos)",
        descripcion:
            "Acelera el llenado de eslabones a partir de un relato clínico desidentificado utilizando cualquier chat de IA gratuito.",
        detalles: [
            "Modelo teórico de extracción: fuerza la salida en formato ABA, Froxán o sincronizada con el modo activo.",
            "Relato + alerta anti-PII + casilla ética: revisa localmente que el texto no contenga nombres, teléfonos ni correos antes de copiar.",
            "Paso 1 (Copiar prompt calibrado): genera y copia las instrucciones técnicas exactas; puedes revisarlas en el desplegable inferior.",
            "Paso 2 (Pegar JSON y Validar y cargar borrador): analiza el JSON devuelto por el chat, precarga los campos editables para que los valides y permite limpiar con Limpiar asistente."
        ],
        consejo:
            "El borrador cargado nunca reemplaza tu juicio clínico: revísalo y edítalo en el formulario inferior antes de guardar el eslabón."
    },
    {
        capitulo: "mod3",
        vista: "afc",
        desbloquearPanel: "afc",
        modoAfc: "aba_cuatro_terminos",
        selector: "#form-eslabon-afc",
        subirATarjeta: true,
        etiqueta: "Módulo 3 – Llenado ABA",
        titulo: "Formulario de eslabón ABA de 4 términos y ayudas de llenado",
        descripcion:
            "Registra paso a paso la contingencia operante con soporte contextual integrado en cada campo.",
        detalles: [
            "Botones superiores: Guía de llenado (abre la referencia teórica completa), Enlazar desde el eslabón anterior (traslada la consecuencia previa como nuevo antecedente) y Eliminar cadena.",
            "Botones (?): junto a cada campo encontrarás ayudas rápidas con definición y ejemplos clínicos.",
            "1. Operación Motivadora (OM): selecciona efecto (OE/OA), origen (OMI/OMC) y describe la privación o evento aversivo.",
            "2. Antecedente (A), 3. Conducta (B) y 4. Consecuencia (C): consigna Ed/EΔ, topografía observable con parámetros y el cambio ambiental inmediato con su proceso operante."
        ],
        consejo:
            "Describe siempre la conducta en términos observables y medibles, evitando etiquetas diagnósticas o estados internos vagos."
    },
    {
        capitulo: "mod3",
        vista: "afc",
        desbloquearPanel: "afc",
        modoAfc: "clinico_integrado",
        selector: "#bloque-clinico",
        etiqueta: "Módulo 3 – Llenado Froxán",
        titulo: "Condicionamiento clásico encadenado y puente operante",
        descripcion:
            "En el modo Clínico Integrado puedes modelar respuestas emocionales elicitadas que luego evocan conductas de escape o evitación.",
        detalles: [
            "1. Variables disposicionales: separa factores del organismo (historia, fatiga, repertorios) y del entorno (estrés, red de apoyo), más precisión opcional de OM.",
            "+ Agregar estímulo elicitador: añade estímulos EI/EC y sus RI/RC en paralelo (sumación o ambivalencia).",
            "↳ Usar esta/última RC como nuevo EC: encadena automáticamente una respuesta condicionada previa (p. ej., un recuerdo o taquicardia) como siguiente estímulo elicitador.",
            "3. Puente clásico-operante: registra el Ed evocador, la conducta operante (manifiesta o encubierta) y sus consecuencias a corto frente a largo plazo."
        ],
        consejo:
            "Recuerda la regla terminológica: los EI y EC elicitan RI/RC (clásico), mientras que los Ed y OE evocan conductas operantes."
    },
    {
        capitulo: "mod3",
        vista: "afc",
        desbloquearPanel: "afc",
        modoAfc: "aba_cuatro_terminos",
        selector: "#contenedor-funciones-afc",
        subirATarjeta: false,
        etiqueta: "Módulo 3 – Funciones y síntesis",
        titulo: "Hipótesis multifuncionales, secuencia visual y puente al Mód. 4",
        descripcion:
            "Cierra cada eslabón marcando una o varias funciones hipotetizadas; debajo del formulario se graficará la cadena completa.",
        detalles: [
            "Casillas de función (multifuncional): diferencia explícitamente Escape (interrumpe un aversivo ya presente) de Evitación (previene un aversivo futuro), además de atención, tangible, automático y elicitación clásica.",
            "Agregar eslabón a la cadena activa: guarda el eslabón en almacenamiento local y actualiza la secuencia visual cronológica.",
            "Síntesis funcional global del caso: consolida automáticamente todas las cadenas del caso para mostrar qué funciones predominan."
        ],
        consejo:
            "Las funciones que marques aquí podrás importarlas en un clic dentro del Módulo 4 (técnicas) y del Módulo 5 (ajustes escolares)."
    },

    // --- MODULO 4 ---
    {
        capitulo: "mod4",
        vista: "objetivos",
        desbloquearPanel: "mod4",
        subtabMod4: "objetivos",
        selector: "#panel-mod4 .barra-respaldo-mod4",
        etiqueta: "Módulo 4 – Panel y exportaciones",
        titulo: "Expediente, PDFs y las 4 subpestañas de intervención",
        descripcion:
            "El Módulo 4 conecta el análisis funcional con objetivos medibles, técnicas basadas en evidencia, sesiones y seguimiento gráfico.",
        detalles: [
            "Autoguardado local: la insignia verde confirma la hora exacta del último guardado automático en el navegador.",
            "Guardar / Cargar respaldo (.json): exporta o restaura el expediente unificado (Módulos 1, 3 y 4) sin volver a Inicio.",
            "Exportar Plan (PDF) y Exportar Seguimiento (PDF): generan reportes vectoriales listos para archivar o entregar.",
            "4 subpestañas internas: 1. Objetivos operacionales, 2. Recomendador de técnicas, 3. Planificador de sesiones y 4. Seguimiento y progreso."
        ],
        consejo:
            "El flujo sugerido dentro del Módulo 4 es avanzar en orden de la subpestaña 1 a la 4."
    },
    {
        capitulo: "mod4",
        vista: "objetivos",
        desbloquearPanel: "mod4",
        subtabMod4: "objetivos",
        selector: "#form-objetivo-mod4",
        subirATarjeta: true,
        etiqueta: "Módulo 4 – Subpestaña 1",
        titulo: "Constructor de objetivos operacionales y Análisis de Tareas",
        descripcion:
            "Formula objetivos generales y específicos verificando los cuatro componentes operacionales y el criterio automático de logro.",
        detalles: [
            "Conmutador ABA / Conducta Verbal frente a Clínico general: adapta las áreas de intervención y habilita el selector de operantes verbales (mando, tacto, ecoica, intraverbal, precurrentes).",
            "4 componentes + alerta anti-verbos: redacta sujeto, conducta observable, condiciones y criterio en una sola frase; avisa automáticamente si escribes verbos inobservables (como aprender o comprender).",
            "Tipo de criterio automático: elige entre Ensayos (% independencia), Parámetro conductual (disminuir o aumentar hasta un umbral) o Análisis de Tareas (habilita encadenamiento y pasos secuenciales uno por línea).",
            "Justificación clínica + Agregar objetivo: agrupa varios objetivos específicos bajo el mismo Objetivo General."
        ],
        consejo:
            "Para encadenamiento (lavado de manos, rutinas), selecciona Análisis de tareas en Tipo de criterio para desbloquear la lista de pasos."
    },
    {
        capitulo: "mod4",
        vista: "objetivos",
        desbloquearPanel: "mod4",
        subtabMod4: "tecnicas",
        selector: "#subvista-mod4-tecnicas",
        etiqueta: "Módulo 4 – Subpestaña 2",
        titulo: "Recomendador de 73 técnicas en 7 enfoques con contraindicaciones",
        descripcion:
            "Filtra procedimientos empíricamente respaldados según enfoque terapéutico, función del AFC y propósito clínico.",
        detalles: [
            "Importar funciones detectadas en el AFC: marca automáticamente las funciones halladas en el Módulo 3 y ordena las técnicas por mayor cobertura funcional.",
            "7 enfoques seleccionables: ABA y Conducta Verbal, Enfoques Naturalistas (NDBI), Análisis Funcional Clínico (Froxán) y FAP, TCC, ACT, DBT y Entrevista Motivacional.",
            "Alertas rojas de contraindicación: advierte ficha por ficha cuándo un procedimiento está contraindicado para la función activa (p. ej., tiempo fuera ante escape o RIRD ante atención).",
            "+ Seleccionar para plan de sesión: guarda las técnicas elegidas para insertarlas con un clic en la subpestaña 3 (Planificador de sesiones)."
        ],
        consejo:
            "Pulsa Restablecer filtros si deseas explorar libremente las 73 técnicas del catálogo sin restricciones de función."
    },
    {
        capitulo: "mod4",
        vista: "objetivos",
        desbloquearPanel: "mod4",
        subtabMod4: "sesiones",
        selector: "#subvista-mod4-sesiones",
        etiqueta: "Módulo 4 – Subpestaña 3",
        titulo: "Planificador de sesiones con protocolo ABC y desvanecimiento",
        descripcion:
            "Estructura sesiones ejecutables con control automático de tiempos y guiones imprimibles en PDF.",
        detalles: [
            "+ Crear nueva sesión: define título, fecha, modalidad (DTT, NDBI/NET, Clínico integrado, cuidadores o monitoreo), duración meta y objetivos vinculados.",
            "Bloques de actividad: para cada actividad consigna minutos, materiales, técnicas seleccionadas del catálogo y la estrategia de desvanecimiento de ayudas (Least-to-Most, Most-to-Least, demora temporal o guía graduada).",
            "Mini-protocolo ABC: especifica Antecedente (Ed), Conducta Esperada (CE), Consecuencia ante CE y Actuación ante Conducta No Esperada (CNE).",
            "Contador de tiempo y Exportar Guion (PDF): compara los minutos asignados contra la meta y genera el guion listo para la mesa de trabajo."
        ],
        consejo:
            "Si superas los minutos meta de la sesión, el contador superior cambiará a color ámbar para ayudarte a reajustar tiempos."
    },
    {
        capitulo: "mod4",
        vista: "objetivos",
        desbloquearPanel: "mod4",
        subtabMod4: "seguimiento",
        selector: "#subvista-mod4-seguimiento",
        etiqueta: "Módulo 4 – Subpestaña 4",
        titulo: "Seguimiento, jerarquía de ayudas, generalización y gráfico SVG",
        descripcion:
            "Registra el desempeño sesión a sesión para evaluar tendencias, desvanecimiento real y generalización.",
        detalles: [
            "Selector de objetivo y semáforo: actualiza automáticamente el estado (Inicio, Proceso o Logrado) según las sesiones consecutivas configuradas y verifica si hubo generalización en al menos 2 contextos y 2 interlocutores.",
            "Modo Ensayos (ayudas completas): distingue ayudas de estímulo (Ep, Em, Er) y de respuesta graduadas de peso 1 a 6 (At, Ag, Ivp, Mod, Ivt, Ifp, Ift), calculando el índice de intrusividad (0 a 6) para diferenciar avance real de dependencia de ayudas.",
            "Modo Parámetros y Modo Análisis de Tareas: mide frecuencia/duración/latencia/USAs o puntúa cada paso de la cadena (incluyendo Ad para pasos del adulto) con diagnóstico automático de eslabones bloqueados.",
            "Gráfico SVG por fase: corta estrictamente las líneas entre Línea base, Intervención y Mantenimiento para inspección visual de caso único."
        ],
        consejo:
            "Registra siempre Contexto e Interlocutor en cada medición para que la app verifique si el logro se transfirió fuera del consultorio."
    },

    // --- MODULO 5 ---
    {
        capitulo: "mod5",
        vista: "educativo",
        desbloquearPanel: "mod5",
        selector: "#vista-educativo > .barra-respaldo-edu",
        etiqueta: "Módulo 5 – Proyectos educativos",
        titulo: "Psicología educativa: funciona de forma autónoma por aula o proyecto",
        descripcion:
            "Este módulo no exige tener un caso clínico abierto en Inicio; administra proyectos institucionales, aulas o grupos de familias con su propio autoguardado.",
        detalles: [
            "Proyectos o aulas guardados + Abrir / Eliminar: cambia rápidamente entre distintas aulas, secciones o programas escolares guardados en este navegador.",
            "+ Crear o actualizar proyecto / aula: ingresa el código seudonimizado (p. ej., IE-NORTE-3B), nivel educativo, grado/sección, población destinataria y confirma la autorización institucional.",
            "Activar y guardar proyecto educativo: habilita las cuatro subpestañas del Módulo 5 para ese grupo."
        ],
        consejo:
            "Al igual que en los módulos clínicos, nunca registres nombres propios de estudiantes ni datos sensibles dentro de proyectos grupales."
    },
    {
        capitulo: "mod5",
        vista: "educativo",
        desbloquearPanel: "mod5",
        subtabMod5: "talleres",
        selector: "#panel-mod5 .barra-respaldo-edu",
        etiqueta: "Módulo 5 – Respaldos e informes",
        titulo: "Respaldo portátil (.json) e Informes Educativos en PDF",
        descripcion:
            "Esta barra concentra la exportación del proyecto educativo activo y sus documentos de entrega para dirección o docentes.",
        detalles: [
            "Guardar proyecto (.json) y Cargar proyecto (.json): descarga o restaura en un archivo independiente todos los talleres, estrategias, ajustes y datos Pre/Post de esa aula.",
            "Exportar Plan / Ajustes (PDF): genera únicamente la matriz de barreras, ajustes razonables en aula y pautas familiares.",
            "Informe Educativo Consolidado (PDF): compila en un solo documento las estrategias MTSS/DUA seleccionadas, el listado de talleres, la matriz de ajustes y el gráfico SVG de impacto Pre/Post."
        ],
        consejo:
            "Usa Guardar proyecto (.json) al cerrar cada bimestre o programa de talleres para archivar una copia de respaldo."
    },
    {
        capitulo: "mod5",
        vista: "educativo",
        desbloquearPanel: "mod5",
        subtabMod5: "talleres",
        selector: "#subvista-mod5-talleres",
        etiqueta: "Módulo 5 – Subpestaña 1",
        titulo: "Diseñador de talleres psicoeducativos por momentos didácticos",
        descripcion:
            "Estructura sesiones grupales para estudiantes, familias o docentes bajo metodologías activas.",
        detalles: [
            "+ Crear taller: define título, eje temático, metodología predominante (ABP, Aprendizaje-Servicio, BST, vivencial o DUA), duración meta, participantes estimados y objetivos general y específico.",
            "Agregar momento a la secuencia: organiza bloques por momento didáctico (Inicio, Exploración, Desarrollo, Transferencia y Cierre) con duración, materiales, estrategias del banco, consigna e indicador de verificación.",
            "Flechas ↑ / ↓, Quitar y Exportar Guion de Taller (PDF): reordena la secuencia en un clic, controla el total de minutos y exporta el guion horizontal listo para facilitar el taller."
        ],
        consejo:
            "Marca primero tus estrategias en la subpestaña 2 (Banco MTSS / DUA) para que aparezcan como casillas rápidas al crear cada momento."
    },
    {
        capitulo: "mod5",
        vista: "educativo",
        desbloquearPanel: "mod5",
        subtabMod5: "estrategias",
        selector: "#subvista-mod5-estrategias",
        etiqueta: "Módulo 5 – Subpestaña 2",
        titulo: "Banco de 20 estrategias educativas (MTSS / PBIS y DUA)",
        descripcion:
            "Explora prácticas escolares basadas en evidencia clasificadas por intensidad de apoyo y destinatario.",
        detalles: [
            "Nivel de apoyo (MTSS): filtra entre Nivel 1 (universal y preventivo), Nivel 2 (focalizado en grupos pequeños como CICO o DBRC) y Nivel 3 (intensivo e individualizado).",
            "Destinatarios y Foco escolar: cruza estrategias para estudiantes, familias o docentes en convivencia, DUA, autorregulación, socioemocional, alianza familia-escuela u orientación vocacional.",
            "Buscador y Restablecer filtros: localiza prácticas por palabra clave (p. ej., CICO, DUA, ABP, acoso).",
            "+ Seleccionar para talleres: vincula las estrategias al proyecto activo para incluirlas en tus guiones y en el Informe Consolidado."
        ],
        consejo:
            "Revisa la franja ámbar de cada ficha para verificar consideraciones éticas y pedagógicas antes de llevar la estrategia al aula."
    },
    {
        capitulo: "mod5",
        vista: "educativo",
        desbloquearPanel: "mod5",
        subtabMod5: "plan",
        selector: "#subvista-mod5-plan",
        etiqueta: "Módulo 5 – Subpestaña 3",
        titulo: "Plan escolar, matriz de ajustes razonables y puente clínico",
        descripcion:
            "Traduce barreras escolares o hallazgos del expediente clínico individual en pautas claras para docentes y familias.",
        detalles: [
            "Consultar AFC y objetivos del caso activo (puente opcional): si tienes un caso abierto en Inicio, importa sus funciones del Módulo 3 y objetivos del Módulo 4 para precargar borradores de ajustes razonables editables.",
            "Formulario de matriz: clasifica tipo de plan (PEI/PAI, convivencia, tutoría o DUA), dimensión (acceso, metodología, evaluación, regulación o familia), barrera, ajuste en aula, pauta familiar, responsable y estado.",
            "Matriz dinámica + Exportar matriz (PDF): permite actualizar el estado (Planificado, En aplicación o Consolidado) directamente en cada tarjeta."
        ],
        consejo:
            "Si trabajas un plan grupal de aula, ignora el puente clínico superior y llena directamente las barreras y pautas del grupo."
    },
    {
        capitulo: "mod5",
        vista: "educativo",
        desbloquearPanel: "mod5",
        subtabMod5: "impacto",
        selector: "#subvista-mod5-impacto",
        etiqueta: "Módulo 5 – Subpestaña 4",
        titulo: "Evaluación de impacto Pretest frente a Postest y cierre",
        descripcion:
            "Demuestra cuantitativamente los resultados de tus talleres o planes escolares con gráficos automáticos.",
        detalles: [
            "Registro Pre / Post: ingresa el indicador, la unidad (%, puntaje, incidentes, escala 1 a 5), la dirección esperada de mejora (aumentar o disminuir), Pretest, Postest, participantes (N), sesiones y observaciones.",
            "Gráfico SVG de barras pareadas: compara Pretest y Postest con escala proporcional independiente por indicador, coloreando en verde las mejoras y en rojo los retrocesos.",
            "Tabla de variación: muestra el cambio absoluto y porcentual de cada indicador y se incluye automáticamente en el Informe Educativo Consolidado (PDF)."
        ],
        consejo:
            "Pulsa Finalizar guía para comenzar a trabajar; cuando quieras repasar cualquier módulo, haz clic en ? Guía de uso en la barra superior."
    }
];

const estadoTutorial = {
    activo: false,
    indice: 0,
    vistaPrevia: "inicio",
    callbackCambiarVista: null,
    domCreado: false,
    instantaneaUi: null
};

function capturarInstantaneaUi() {
    const idsPaneles = [
        "bloqueo-recomendador",
        "panel-recomendador",
        "bloqueo-afc",
        "panel-afc",
        "bloqueo-mod4",
        "panel-mod4",
        "panel-mod5"
    ];
    const ocultos = {};
    for (const id of idsPaneles) {
        const el = document.getElementById(id);
        if (el) ocultos[id] = el.classList.contains("oculto");
    }

    return {
        vista: document.querySelector(".nav-btn.activo")?.dataset?.vista || "inicio",
        modoAfc: document.querySelector("#panel-afc .btn-modo-afc.activo")?.dataset?.modo || "aba_cuatro_terminos",
        subtabMod4: document.querySelector(".btn-subtab-mod4.activo")?.dataset?.subtab || "objetivos",
        subtabMod5: document.querySelector(".btn-subtab-mod5.activo")?.dataset?.subtabMod5 || "talleres",
        ocultos
    };
}

function restaurarInstantaneaUi() {
    const snap = estadoTutorial.instantaneaUi;
    if (!snap) return;

    for (const [id, estabaOculto] of Object.entries(snap.ocultos || {})) {
        document.getElementById(id)?.classList.toggle("oculto", estabaOculto);
    }

    document.querySelector(`#panel-afc .btn-modo-afc[data-modo="${snap.modoAfc}"]`)?.click();
    document.querySelector(`.btn-subtab-mod4[data-subtab="${snap.subtabMod4}"]`)?.click();
    document.querySelector(`.btn-subtab-mod5[data-subtab-mod5="${snap.subtabMod5}"]`)?.click();

    if (estadoTutorial.callbackCambiarVista && snap.vista) {
        estadoTutorial.callbackCambiarVista(snap.vista);
    }

    estadoTutorial.instantaneaUi = null;
}

function aplicarContextoVisualPaso(paso) {
    if (estadoTutorial.callbackCambiarVista && paso.vista) {
        estadoTutorial.callbackCambiarVista(paso.vista);
    }

    if (paso.desbloquearPanel === "recomendador") {
        document.getElementById("bloqueo-recomendador")?.classList.add("oculto");
        document.getElementById("panel-recomendador")?.classList.remove("oculto");
    } else if (paso.desbloquearPanel === "afc") {
        document.getElementById("bloqueo-afc")?.classList.add("oculto");
        document.getElementById("panel-afc")?.classList.remove("oculto");
    } else if (paso.desbloquearPanel === "mod4") {
        document.getElementById("bloqueo-mod4")?.classList.add("oculto");
        document.getElementById("panel-mod4")?.classList.remove("oculto");
    } else if (paso.desbloquearPanel === "mod5") {
        document.getElementById("panel-mod5")?.classList.remove("oculto");
    }

    if (paso.modoAfc) {
        document.querySelector(`#panel-afc .btn-modo-afc[data-modo="${paso.modoAfc}"]`)?.click();
    }
    if (paso.subtabMod4) {
        document.querySelector(`.btn-subtab-mod4[data-subtab="${paso.subtabMod4}"]`)?.click();
    }
    if (paso.subtabMod5) {
        document.querySelector(`.btn-subtab-mod5[data-subtab-mod5="${paso.subtabMod5}"]`)?.click();
    }
}

function crearDomTutorial() {
    if (estadoTutorial.domCreado) return;

    const bloqueo = document.createElement("div");
    bloqueo.id = "tutorial-capa-bloqueo";
    bloqueo.className = "tutorial-capa-bloqueo oculto";

    const foco = document.createElement("div");
    foco.id = "tutorial-foco";
    foco.className = "tutorial-foco oculto";
    foco.setAttribute("aria-hidden", "true");

    const tarjeta = document.createElement("div");
    tarjeta.id = "tutorial-tarjeta";
    tarjeta.className = "tutorial-tarjeta oculto";
    tarjeta.setAttribute("role", "dialog");
    tarjeta.setAttribute("aria-modal", "true");
    tarjeta.setAttribute("aria-labelledby", "tutorial-titulo");

    const botonesCapituloHtml = CAPITULOS_TUTORIAL.map(
        (cap) =>
            `<button type="button" class="btn-tutorial-cap" data-cap="${cap.id}">${cap.etiqueta}</button>`
    ).join("");

    tarjeta.innerHTML = `
        <div class="tutorial-cabecera">
            <span id="tutorial-etiqueta" class="badge badge-activo"></span>
            <span id="tutorial-contador" class="tutorial-contador"></span>
        </div>
        <div id="tutorial-capitulos" class="tutorial-capitulos" role="navigation" aria-label="Capítulos de la guía">
            ${botonesCapituloHtml}
        </div>
        <div class="tutorial-barra-progreso" aria-hidden="true">
            <div id="tutorial-barra-relleno" class="tutorial-barra-relleno"></div>
        </div>
        <div class="tutorial-cuerpo">
            <h3 id="tutorial-titulo" class="tutorial-titulo"></h3>
            <p id="tutorial-descripcion" class="tutorial-descripcion"></p>
            <ul id="tutorial-detalles" class="tutorial-detalles"></ul>
            <div id="tutorial-consejo" class="tutorial-consejo"></div>
        </div>
        <div class="tutorial-acciones">
            <button type="button" id="btn-tutorial-saltar" class="btn-tutorial-saltar">Saltar tutorial</button>
            <div class="acciones-inline">
                <button type="button" id="btn-tutorial-anterior" class="btn-secundario">Anterior</button>
                <button type="button" id="btn-tutorial-siguiente" class="btn-primario">Siguiente</button>
            </div>
        </div>
    `;

    document.body.append(bloqueo, foco, tarjeta);

    tarjeta.querySelectorAll(".btn-tutorial-cap").forEach((btn) => {
        btn.addEventListener("click", () => {
            const idxCap = PASOS_TUTORIAL.findIndex((p) => p.capitulo === btn.dataset.cap);
            if (idxCap !== -1) {
                estadoTutorial.indice = idxCap;
                renderizarPasoActual();
            }
        });
    });

    document.getElementById("btn-tutorial-saltar")?.addEventListener("click", () => cerrarTutorial(true));
    document.getElementById("btn-tutorial-anterior")?.addEventListener("click", () => {
        if (estadoTutorial.indice > 0) {
            estadoTutorial.indice -= 1;
            renderizarPasoActual();
        }
    });
    document.getElementById("btn-tutorial-siguiente")?.addEventListener("click", () => {
        if (estadoTutorial.indice < PASOS_TUTORIAL.length - 1) {
            estadoTutorial.indice += 1;
            renderizarPasoActual();
        } else {
            cerrarTutorial(true);
        }
    });

    window.addEventListener("resize", actualizarPosicionFoco);
    window.addEventListener("scroll", actualizarPosicionFoco, true);
    document.addEventListener("keydown", (ev) => {
        if (!estadoTutorial.activo) return;
        if (ev.key === "Escape") {
            cerrarTutorial(true);
        } else if (ev.key === "ArrowRight") {
            if (estadoTutorial.indice < PASOS_TUTORIAL.length - 1) {
                estadoTutorial.indice += 1;
                renderizarPasoActual();
            } else {
                cerrarTutorial(true);
            }
        } else if (ev.key === "ArrowLeft" && estadoTutorial.indice > 0) {
            estadoTutorial.indice -= 1;
            renderizarPasoActual();
        }
    });

    estadoTutorial.domCreado = true;
}

function obtenerElementoPasoActual() {
    const paso = PASOS_TUTORIAL[estadoTutorial.indice];
    if (!paso?.selector) return null;
    const base = document.querySelector(paso.selector);
    if (!base) return null;
    if (paso.subirATarjeta) {
        return base.closest(".tarjeta") || base;
    }
    return base;
}

function actualizarPosicionFoco() {
    if (!estadoTutorial.activo) return;
    const foco = document.getElementById("tutorial-foco");
    const bloqueo = document.getElementById("tutorial-capa-bloqueo");
    if (!foco || !bloqueo) return;

    const destino = obtenerElementoPasoActual();
    if (!destino) {
        foco.classList.add("oculto");
        bloqueo.classList.add("con-fondo-oscuro");
        return;
    }

    const rect = destino.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
        foco.classList.add("oculto");
        bloqueo.classList.add("con-fondo-oscuro");
        return;
    }

    const margen = 6;
    const top = Math.max(4, rect.top - margen);
    const left = Math.max(4, rect.left - margen);
    const right = Math.min(window.innerWidth - 4, rect.right + margen);
    const bottom = Math.min(window.innerHeight - 4, rect.bottom + margen);
    const width = Math.max(24, right - left);
    const height = Math.max(24, bottom - top);

    bloqueo.classList.remove("con-fondo-oscuro");
    foco.classList.remove("oculto");
    foco.style.top = `${top}px`;
    foco.style.left = `${left}px`;
    foco.style.width = `${width}px`;
    foco.style.height = `${height}px`;
}

function renderizarPasoActual() {
    const paso = PASOS_TUTORIAL[estadoTutorial.indice];
    if (!paso) return;

    aplicarContextoVisualPaso(paso);

    const total = PASOS_TUTORIAL.length;
    const actual = estadoTutorial.indice + 1;

    document.getElementById("tutorial-etiqueta").textContent = paso.etiqueta;
    document.getElementById("tutorial-contador").textContent = `Paso ${actual} de ${total}`;
    document.getElementById("tutorial-titulo").textContent = paso.titulo;
    document.getElementById("tutorial-descripcion").textContent = paso.descripcion;

    document.querySelectorAll(".btn-tutorial-cap").forEach((btn) => {
        btn.classList.toggle("activo", btn.dataset.cap === paso.capitulo);
    });

    const ulDetalles = document.getElementById("tutorial-detalles");
    if (ulDetalles) {
        ulDetalles.textContent = "";
        for (const item of paso.detalles || []) {
            const li = document.createElement("li");
            const idxDosPuntos = item.indexOf(":");
            if (idxDosPuntos > 0 && idxDosPuntos < 62) {
                const strong = document.createElement("strong");
                strong.textContent = item.slice(0, idxDosPuntos + 1);
                li.append(strong, document.createTextNode(item.slice(idxDosPuntos + 1)));
            } else {
                li.textContent = item;
            }
            ulDetalles.appendChild(li);
        }
    }

    const boxConsejo = document.getElementById("tutorial-consejo");
    boxConsejo.textContent = "";
    const st = document.createElement("strong");
    st.textContent = "Recomendación práctica: ";
    boxConsejo.append(st, document.createTextNode(paso.consejo));

    const cuerpo = document.querySelector(".tutorial-cuerpo");
    if (cuerpo) cuerpo.scrollTop = 0;

    const relleno = document.getElementById("tutorial-barra-relleno");
    if (relleno) {
        relleno.style.width = `${Math.round((actual / total) * 100)}%`;
    }

    const btnAnt = document.getElementById("btn-tutorial-anterior");
    const btnSig = document.getElementById("btn-tutorial-siguiente");
    if (btnAnt) btnAnt.disabled = estadoTutorial.indice === 0;
    if (btnSig) {
        btnSig.textContent = estadoTutorial.indice === total - 1 ? "Finalizar guía" : "Siguiente";
    }

    const destino = obtenerElementoPasoActual();
    if (destino) {
        destino.scrollIntoView({ behavior: "auto", block: "start", inline: "nearest" });
    }
    requestAnimationFrame(() => {
        actualizarPosicionFoco();
        setTimeout(actualizarPosicionFoco, 80);
    });
}

export function abrirTutorial({ desdeInicio = true, capituloInicial = null } = {}) {
    crearDomTutorial();

    if (!estadoTutorial.activo) {
        estadoTutorial.instantaneaUi = capturarInstantaneaUi();
    }

    estadoTutorial.activo = true;
    if (capituloInicial) {
        const idx = PASOS_TUTORIAL.findIndex((p) => p.capitulo === capituloInicial);
        estadoTutorial.indice = idx !== -1 ? idx : 0;
    } else if (desdeInicio) {
        estadoTutorial.indice = 0;
    }

    document.getElementById("tutorial-capa-bloqueo")?.classList.remove("oculto");
    document.getElementById("tutorial-tarjeta")?.classList.remove("oculto");

    renderizarPasoActual();
    document.getElementById("btn-tutorial-siguiente")?.focus();
}

export function cerrarTutorial(marcarComoVisto = true) {
    estadoTutorial.activo = false;

    document.getElementById("tutorial-capa-bloqueo")?.classList.add("oculto");
    document.getElementById("tutorial-foco")?.classList.add("oculto");
    document.getElementById("tutorial-tarjeta")?.classList.add("oculto");

    if (marcarComoVisto) {
        try {
            localStorage.setItem(CLAVE_TUTORIAL_VISTO, "1");
        } catch (err) {
            console.warn("No se pudo guardar el estado del tutorial:", err);
        }
    }

    restaurarInstantaneaUi();
}

export function inicializarTutorial({ cambiarVista }) {
    estadoTutorial.callbackCambiarVista = cambiarVista;
    crearDomTutorial();

    document.getElementById("btn-abrir-tutorial")?.addEventListener("click", () => {
        abrirTutorial({ desdeInicio: true });
    });

    let yaVisto = false;
    try {
        yaVisto = localStorage.getItem(CLAVE_TUTORIAL_VISTO) === "1";
    } catch {
        yaVisto = false;
    }

    if (!yaVisto) {
        setTimeout(() => abrirTutorial({ desdeInicio: true }), 350);
    }
}