import math
import struct
import zlib
from pathlib import Path

OUT_DIR = Path("src/icons")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def dist_segmento(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    c1 = vx * wx + vy * wy
    if c1 <= 0.0:
        return math.hypot(px - ax, py - ay)
    c2 = vx * vx + vy * vy
    if c2 <= c1:
        return math.hypot(px - bx, py - by)
    t = c1 / c2
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy))


def dist_semicirculo_inf(px, py, cx, cy, radio):
    if py >= cy:
        return abs(math.hypot(px - cx, py - cy) - radio)
    return min(
        math.hypot(px - (cx - radio), py - cy),
        math.hypot(px - (cx + radio), py - cy),
    )


def dist_caja_redondeada(px, py, medio, radio):
    qx = abs(px) - (medio - radio)
    qy = abs(py) - (medio - radio)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - radio


def crear_chunk(tipo, datos):
    crc = zlib.crc32(tipo + datos) & 0xFFFFFFFF
    return struct.pack(">I", len(datos)) + tipo + datos + struct.pack(">I", crc)


def generar_icono_png(tamano, ruta_salida):
    px_u = 2.0 / tamano
    filas = bytearray()

    for y in range(tamano):
        filas.append(0)
        ny = (2.0 * (y + 0.5) / tamano) - 1.0
        for x in range(tamano):
            nx = (2.0 * (x + 0.5) / tamano) - 1.0

            d_fondo = dist_caja_redondeada(nx, ny, 0.96, 0.34)
            alfa_fondo = max(0.0, min(1.0, 0.5 - d_fondo / px_u))

            if alfa_fondo <= 0.0:
                filas.extend((0, 0, 0, 0))
                continue

            d_tallo = dist_segmento(nx, ny, 0.0, -0.56, 0.0, 0.56) - 0.068
            d_base = dist_segmento(nx, ny, -0.19, 0.56, 0.19, 0.56) - 0.048
            d_tope = dist_segmento(nx, ny, -0.13, -0.56, 0.13, -0.56) - 0.044
            d_curva = dist_semicirculo_inf(nx, ny, 0.0, -0.04, 0.39) - 0.064
            d_brazo_izq = dist_segmento(nx, ny, -0.39, -0.40, -0.39, -0.04) - 0.064
            d_brazo_der = dist_segmento(nx, ny, 0.39, -0.40, 0.39, -0.04) - 0.064
            d_remate_izq = dist_segmento(nx, ny, -0.47, -0.40, -0.32, -0.40) - 0.042
            d_remate_der = dist_segmento(nx, ny, 0.32, -0.40, 0.47, -0.40) - 0.042

            d_psi = min(
                d_tallo,
                d_base,
                d_tope,
                d_curva,
                d_brazo_izq,
                d_brazo_der,
                d_remate_izq,
                d_remate_der,
            )
            alfa_psi = max(0.0, min(1.0, 0.5 - d_psi / px_u))

            r = int(round(30 + (255 - 30) * alfa_psi))
            g = int(round(64 + (255 - 64) * alfa_psi))
            b = int(round(175 + (255 - 175) * alfa_psi))
            a = int(round(255 * alfa_fondo))
            filas.extend((r, g, b, a))

    ihdr = struct.pack(">IIBBBBB", tamano, tamano, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(filas), level=9)
    png = (
        b"\x89PNG\r\n\x1a\n"
        + crear_chunk(b"IHDR", ihdr)
        + crear_chunk(b"IDAT", idat)
        + crear_chunk(b"IEND", b"")
    )
    ruta_salida.write_bytes(png)
    print(f"Icono generado: {ruta_salida} ({tamano}x{tamano} px)")


if __name__ == "__main__":
    generar_icono_png(192, OUT_DIR / "icono-192.png")
    generar_icono_png(512, OUT_DIR / "icono-512.png")