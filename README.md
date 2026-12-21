# Psicología Aplicada – Entorno Local de Apoyo a la Decisión Clínica y Educativa

Aplicación web modular *local-first* (HTML5, CSS3 y JavaScript ES6 sin servidores ni suscripciones) diseñada como herramienta de apoyo metodológico para la evaluación psicológica, el análisis funcional de la conducta, la planificación de intervenciones conductuales y contextuales, el seguimiento de caso único y el diseño de programas en psicología educativa.

> **Aviso profesional y ético:** Esta herramienta constituye un soporte técnico para la organización de información y la toma de decisiones del psicólogo. No emite diagnósticos clínicos, no sustituye el criterio profesional ni almacena datos en la nube. Debe emplearse exclusivamente con códigos seudonimizados y bajo consentimiento informado o autorización institucional resguardados fuera de la aplicación.

## Arquitectura y principios de privacidad

* **100 % local y gratuita:** Todos los catálogos, cálculos, gráficos vectoriales (SVG) y reportes PDF se ejecutan dentro del navegador del usuario sin enviar información a servidores externos ni requerir claves API de pago.
* **Resguardo de datos:** El almacenamiento persistente utiliza `localStorage` bajo el prefijo unificado `psico_app_`, con exportación e importación manual de respaldos portátiles en `.json` y un botón de borrado seguro para equipos compartidos, alineado con la Ley N.° 29733 y su Reglamento (D.S. N.° 016-2024-JUS).

## Módulos implementados

### 1. Inicio, compuerta ética y expediente unificado
* Registro de caso seudonimizado (edad en años y meses y confirmación de consentimiento informado) como compuerta previa para habilitar los módulos clínicos.
* Selector de casos locales, respaldo completo unificado (Módulos 1, 3 y 4 en `.json`) y borrado seguro de datos del navegador.

### 2. Recomendador de evaluación psicológica
* Filtrado escalonado en tres niveles evaluativos por edad en meses, propósito, hipótesis DSM-5-TR o foco funcional, informantes disponibles, acreditación editorial y búsqueda directa.
* Control de redundancia entre instrumentos y listado transparente de pruebas descartadas con sus motivos.

### 3. Análisis Funcional de la Conducta (AFC)
* Doble modalidad conmutada: **ABA de cuatro términos** (`OM – A – B – C`) y **Clínico Integrado de Froxán** (variables disposicionales, condicionamiento clásico en paralelo o encadenado `EC1 -> RC1/EC2 -> RC2` y secuencia operante con consecuencias a corto y largo plazo).
* Rigor terminológico explícito diferenciando **estímulos elicitadores** (condicionamiento clásico) de **antecedentes evocadores** (condicionamiento operante) y **escape** frente a **evitación**.
* **Asistente por Puente JSON** gratuito con alerta local anti-datos identificables, **guía interactiva campo por campo (`?`)** y **exportación en PDF** con diagramas tabulares y conectores SVG desde cada `RC` hacia el `Ed`.

### 4. Objetivos, técnicas, sesiones y seguimiento
* **Constructor de objetivos operacionales:** modo ABA / Conducta Verbal y modo Clínico General con los cuatro componentes obligatorios (sujeto, conducta observable, condiciones y criterio cuantitativo), alerta de verbos inobservables y soporte para **Análisis de Tareas (*Task Analysis*)** paso a paso.
* **Recomendador multi-enfoque (`v2.0.0`):** 73 técnicas distribuidas en 7 enfoques (**ABA**, **NDBI**, **Froxán / FAP**, **TCC**, **ACT**, **DBT** y **Entrevista Motivacional**), importación directa de funciones desde el AFC y motor de **contraindicaciones funcionales** ficha por ficha.
* **Planificador de sesiones:** bloques cronometrados con materiales, técnicas, estrategia de desvanecimiento de ayudas y mini-protocolo ABC (`Ed`, `CE`, consecuencia ante `CE` y actuación ante `CNE`).
* **Seguimiento y gráfico SVG:** registro por ensayos con jerarquía completa de ayudas (estímulo y respuesta), índice de intrusividad (0.0 a 6.0) con detección real de *prompt dependency*, parámetros conductuales con meta automática, diagnóstico de bloqueos por paso en Análisis de Tareas, control de generalización (contexto e interlocutor), **gráficos SVG con corte estricto por fase** y exportación en PDF (Plan, Guion y Seguimiento).

### 5. Psicología Educativa (talleres y planes escolares)
* Funciona de forma autónoma por proyecto institucional o aula (sin requerir un caso individual activo) con respaldo propio en `.json`.
* **Banco de 20 estrategias MTSS / PBIS y DUA** clasificadas en Niveles 1, 2 y 3.
* **Diseñador de talleres psicoeducativos** (ABP, A+S, BST, DUA) con momentos didácticos reordenables, suma de minutos y exportación a Guion de Taller en PDF.
* **Matriz de Plan Escolar y Ajustes Razonables (PEI / PAI)** con puente opcional para importar funciones del AFC y objetivos del Módulo 4.
* **Evaluación de impacto Pretest frente a Postest** con variación porcentual, gráfico comparativo SVG e Informe Educativo Consolidado en PDF.

## Estructura del repositorio

```text
app-psicologia-aplicada/
├── data/
│   ├── instrumentos.json             # Catalogo de instrumentos evaluativos (Mod. 2)
│   ├── afc_taxonomia.json            # Taxonomia AFC v1.2.0 (Mod. 3)
│   ├── afc_guia.json                 # Guia contextual campo por campo (Mod. 3)
│   ├── tecnicas_conductuales.json    # 73 tecnicas en 7 enfoques v2.0.0 (Mod. 4)
│   └── estrategias_educativas.json   # 20 estrategias MTSS / DUA (Mod. 5)
├── src/
│   ├── index.html
│   ├── css/
│   │   ├── tokens.css
│   │   └── estilos.css
│   └── js/
│       ├── app.js
│       ├── recomendador.js
│       ├── afc.js
│       ├── asistente_afc.js
│       ├── guia_afc.js
│       ├── exportar_afc_pdf.js
│       ├── intervencion.js
│       ├── exportar_mod4_pdf.js
│       ├── educativo.js
│       └── exportar_mod5_pdf.js
├── tests/
│   └── auditoria_datos.py            # Verificador automatizado de integridad
├── servidor.py                       # Servidor HTTP local para Windows
├── .gitignore
└── README.md