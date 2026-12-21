# 🕯️ PENUMBRA — La última cacería

Run & Gun 2D de desplazamiento lateral, estilo los clásicos de los 90 (tipo Contra), con universo original de **fantasía oscura** y pixel art 16-bit **procedural** (100% dibujado por código).

> Una grieta de sombras (el **Yermo**) corrompió el reino de **Velmarch**. Tres cazadores de la **Orden del Alba Muerta** cruzan tierras malditas para cerrar la **Grieta del Sol Negro**.

## 🎮 Cómo jugar

```bash
npm install
npm run dev      # servidor de desarrollo (http://localhost:5173)
npm run build    # build de producción en dist/
npm run preview  # sirve el build de producción
```

Jugable directo desde el navegador. Sin dependencias de runtime externas.

## ⌨️ Controles

| Acción | Teclas |
|---|---|
| Moverse | ← → / A D |
| Saltar | Espacio / Z |
| Agacharse | ↓ / S |
| Apuntar arriba | ↑ / W |
| Disparar | X / J / K |
| Pausa | P / Esc |
| Silenciar | M |
| Confirmar (menús) | Enter |

## 🧙 Los cazadores

| Personaje | Clase | Pasiva |
|---|---|---|
| **CORVO** | El Exorcista | Equilibrado, recarga más rápido |
| **SABLE** | La Berserker | Veloz, salta más alto, resiste menos |
| **THORN** | El Coloso | Lento pero tanque, golpea más fuerte |

## 🔫 Armas

1. **Fuego de Reliquia** — disparo convencional
2. **Esparcidor** — disparo múltiple (abanico)
3. **Lanza de Lumen** — láser perforante
4. **Aliento de Dragón** — lanzallamas
5. **Juicio de Roca** — lanzacohetes (daño en área)

Potenciadores: **velocidad**, **protección** (escudo) y **vida extra**.

## 🗺️ Niveles

1. **El Cementerio del Yermo** — selva/cementerio oscuro, introducción y combate
2. **La Ciudad en Ruinas** — ciudad destruida, enemigos desde edificios

Cada nivel tiene checkpoints, enemigos (8 tipos: terrestres, voladores y a distancia) y un **jefe** con patrones de ataque por fases.

## 🛠️ Tecnología

- **TypeScript** + **Vite**
- **Canvas 2D** con escalado pixel-art (resolución interna 480×270)
- **Web Audio API** para música y SFX procedimentales (sin assets)
- Sprites **procedurales** (dibujados por código, sin recursos copiados)
- Ranking local en `localStorage`

## 🧭 Arquitectura

```
src/
  main.ts      entrada
  config.ts    constantes, paleta, personajes, armas
  input.ts     teclado
  audio.ts     música y SFX (Web Audio)
  sprites.ts   pixel art procedural
  level.ts     mapas de tiles + colisiones
  entities.ts  jugador, enemigos, jefe, proyectiles, pickups, partículas
  game.ts      bucle, estados, cámara, HUD y pantallas
```

---

*Proyecto para la Gentleman Game Jam — "10 niveles, 3 vidas".*
