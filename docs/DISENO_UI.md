# Especificación de diseño de interfaz (UI/UX)

## 1. Estructura general de pantalla

- **Barra lateral izquierda fija (navegación):** dividida en dos bloques claros:
  - *Área Clínica-Conductual:* Casos, Recomendador de evaluación, AFC, Objetivos y seguimiento.
  - *Área de Psicología Educativa:* Instituciones y aulas, Planes por niveles (MTSS), Constructor de talleres, Guías para docentes.
- **Barra superior contextual:** muestra el código del caso o institución activa, el estado del consentimiento informado y el botón de respaldo cifrado.
- **Área principal de trabajo:** tarjetas limpias de lectura rápida, formularios en bloques cortos y paneles de alerta visibles.

## 2. Lineamientos visuales iniciales

- **Estilo:** sobrio, profesional y de baja carga visual para uso prolongado en consulta o gabinete escolar.
- **Paleta base (a definir en `src/css/tokens.css`):**
  - Fondo principal claro neutro (`#F8FAFC`) y superficies blancas (`#FFFFFF`).
  - Color primario azul clínico (`#1E40AF`) para acciones principales.
  - Acento educativo verde sobrio (`#0F766E`) para distinguir el modo escolar.
  - Alertas éticas o psicométricas en ámbar (`#B45309`) y errores críticos en rojo (`#B91C1C`).
- **Tipografía:** fuente sans-serif legible del sistema con tamaños mínimos de 15 px para cuerpo de texto y contraste accesible.

## 3. Reglas obligatorias de interacción

1. **Compuerta de consentimiento:** no se permite crear un expediente individual sin confirmar el estado y fecha del consentimiento informado.
2. **Transparencia del recomendador:** cada instrumento sugerido debe mostrar una etiqueta de nivel (Nivel 1, 2 o 3), su justificación teórica breve y alertas de baremos o accesibilidad.
3. **Separación de modos:** los talleres grupales de Nivel 1 y Nivel 2 trabajan con métricas agregadas anónimas y no solicitan datos identificables de estudiantes.