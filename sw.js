const NOMBRE_CACHE = "psico-app-cache-v1.0.4";

const ARCHIVOS_CACHE = [
    "./index.html",
    "./src/index.html",
    "./src/manifest.webmanifest",
    "./src/icons/icono-192.png",
    "./src/icons/icono-512.png",
    "./src/icons/icono-psi.svg",
    "./src/css/tokens.css",
    "./src/css/estilos.css",
    "./src/js/app.js",
    "./src/js/tutorial.js",
    "./src/js/recomendador.js",
    "./src/js/afc.js",
    "./src/js/asistente_afc.js",
    "./src/js/guia_afc.js",
    "./src/js/exportar_afc_pdf.js",
    "./src/js/intervencion.js",
    "./src/js/exportar_mod4_pdf.js",
    "./src/js/educativo.js",
    "./src/js/exportar_mod5_pdf.js",
    "./data/instrumentos.json",
    "./data/afc_taxonomia.json",
    "./data/afc_guia.json",
    "./data/tecnicas_conductuales.json",
    "./data/estrategias_educativas.json"
];

self.addEventListener("install", (evento) => {
    evento.waitUntil(
        caches.open(NOMBRE_CACHE).then((cache) => cache.addAll(ARCHIVOS_CACHE))
    );
    self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
    evento.waitUntil(
        caches.keys().then((claves) =>
            Promise.all(
                claves
                    .filter((clave) => clave !== NOMBRE_CACHE)
                    .map((clave) => caches.delete(clave))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener("fetch", (evento) => {
    if (evento.request.method !== "GET") return;
    const url = new URL(evento.request.url);
    if (url.origin !== self.location.origin) return;

    evento.respondWith(
        fetch(evento.request)
            .then((respuesta) => {
                if (respuesta && respuesta.status === 200) {
                    const copia = respuesta.clone();
                    caches.open(NOMBRE_CACHE).then((cache) => cache.put(evento.request, copia));
                }
                return respuesta;
            })
            .catch(() => caches.match(evento.request, { ignoreSearch: true }))
    );
});