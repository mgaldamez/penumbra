# 🕯️ PENUMBRA: Operación Cadejo

<a href="https://github.com/Gentleman-Programming/gentle-ai">
  <img width="220" src="https://raw.githubusercontent.com/Gentleman-Programming/gentle-ai/main/docs/assets/brand/built-with-gentle-ai.png" alt="Built with Gentle-AI" />
</a>

Run & Gun 2D de desplazamiento lateral, estilo los clásicos de los 90 (tipo Contra), con universo original de **fantasía oscura salvadoreña** y pixel art 16-bit **procedural** (100% dibujado por código).

> Una grieta de sombras (el **Yermo**) corrompió el reino de **Velmarch**. Tres cazadores de la **Orden del Alba Muerta** cruzan tierras malditas para cerrar la **Grieta del Sol Negro**.

## 🐕 La leyenda

El **Cadejo** es un perro sobrenatural del folklore centroamericano. Hay dos: el **blanco**, que protege a quien va de madrugada, y el **negro**, que corrompe y persigue. En el juego, el **Cadejo Negro** abrió la **Grieta del Sol Negro** y desató el Yermo; la **Operación Cadejo** es la misión de los 3 cazadores para cazarlo y cerrar la grieta.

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
| Dash (esquiva) | Shift / C |
| Pausa | P / Esc |
| Silenciar | M |
| Ayuda | F1 / H |
| Confirmar (menús) | Enter |

## 🧙 Los cazadores

| Personaje | Clase | Pasiva |
|---|---|---|
| **NAYIB** | El Comandante | El mero mero. Recarga más rápido |
| **LA TENCHIS CÉLIBER** | La Pupusera | La pupusera del barrio. Consejera y directa |
| **COCOLITO** | El Payaso | El payaso de fierro. ¡Qué chivo, vos! |

## 🔫 Armas

1. **El Cuete** — disparo convencional
2. **La Regadera** — disparo múltiple (abanico)
3. **El Rayo** — láser perforante
4. **El Chamusco** — lanzallamas
5. **La Cuetona** — lanzacohetes (daño en área)

Potenciadores: **El Pum** (velocidad), **La Coraza** (escudo) y **Pupusa** (vida extra).

## 🗺️ Niveles

1. **El Panteón de la Mara** — cementerio oscuro, jefe: **El Cadejo**
2. **La Colonia en Ruinas** — ciudad destruida, jefe: **La Siguanaba**

Cada nivel tiene checkpoints, enemigos (8 tipos: terrestres, voladores y a distancia) y un **jefe** con patrones de ataque por fases.

## 🛠️ Tecnología

- **TypeScript** + **Vite**
- **Canvas 2D** con escalado pixel-art (resolución interna 480×270)
- **Web Audio API** para música y SFX procedimentales (sin assets)
- Sprites **procedurales** (dibujados por código, sin recursos copiados)
- Ranking local en `localStorage`

## 🤖 Herramientas de IA utilizadas

<a href="https://github.com/Gentleman-Programming/gentle-ai">
  <img width="220" src="https://raw.githubusercontent.com/Gentleman-Programming/gentle-ai/main/docs/assets/brand/built-with-gentle-ai.png" alt="Built with Gentle-AI" />
</a>

- **gentle-ai** (orquestación con subagentes y Organic Driven Development)
- **DeepSeek V4 Pro (latest)** — agente principal / orquestador
- **DeepSeek V4.1 Flash** — subagentes de escritura (writers)
- Entorno: **gentle-shell-gpui**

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
