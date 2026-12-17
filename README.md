# app-psicologia-aplicada

Aplicación *local-first* de apoyo a la decisión clínica, conductual y educativa.

## Propósito y alcance

Herramienta modular de uso local orientada a psicólogos y estudiantes en formación supervisada para organizar procesos de evaluación, análisis funcional de la conducta (AFC), planificación de objetivos y diseño de intervenciones escolares.

### Módulos planificados

1. **Inicio y resguardo:** clave local, respaldos cifrados y registro obligatorio de consentimiento informado.
2. **Perfil del caso o institución:** fichas seudonimizadas (nivel individual) o perfiles de aula/colegio (nivel grupal).
3. **Recomendador de evaluación:** sugerencia escalonada (Niveles 1, 2 y 3) basada únicamente en metadatos teóricos y psicométricos.
4. **Análisis funcional (AFC):** registro estructurado de operaciones motivadoras, antecedentes, conducta y consecuencias.
5. **Intervención y objetivos:** metas operacionales vinculadas a un catálogo editable de técnicas basadas en evidencia.
6. **Estudio de Psicología Educativa:** diseño de talleres, adaptaciones de aula y planes escolares por niveles.

## Principios éticos, legales y de seguridad

- **Privacidad local:** ningún dato de pacientes o instituciones se almacena en este repositorio ni en servidores externos.
- **Seguridad de los tests:** este proyecto no incluye reactivos, protocolos, claves de corrección ni baremos de instrumentos comerciales protegidos por derechos de autor.
- **Apoyo al juicio profesional:** todas las recomendaciones constituyen material de apoyo y no sustituyen el criterio clínico ni emiten diagnósticos automáticos.

## Estructura del repositorio

- `docs/`: arquitectura técnica, diseño de interfaz y reglas clínicas auditables.
- `data/`: base de conocimiento teórica en formato JSON (solo metadatos y referencias).
- `src/`: código fuente de la aplicación.
- `tests/`: casos ficticios para pruebas de funcionamiento.