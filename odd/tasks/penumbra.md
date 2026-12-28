# PENUMBRA — La última cacería

Run & Gun 2D lateral retro (estilo Contra 90s), universo original de fantasía oscura, pixel art 16-bit procedural, jugable en el navegador. Stack: Vite + TypeScript + Canvas. Alcance de esta feature: núcleo de mecánicas completo + 2 niveles (con jefe cada uno).

## Specs

- S1 — "Videojuego 2D de desplazamiento lateral (Run & Gun). Estética retro, pixel art de 8 o 16 bits. Jugable desde el navegador."
- S2 — "Mínimo 3 personajes seleccionables. Cada personaje debe tener habilidades, atributos y apariencia diferentes. Animaciones de movimiento, salto, disparo, daño y muerte."
- S3 — "Correr, saltar y agacharse. Disparar en múltiples direcciones. Plataformas y obstáculos. Sistema de colisiones. Tres vidas por partida. Invulnerabilidad temporal al recibir daño. Checkpoints."
- S4 — "Cinco tipos de armas: Disparo convencional, Disparo múltiple, Láser, Lanzallamas, Lanzacohetes. Potenciadores de velocidad, protección y vidas adicionales."
- S5 — "10 niveles, cada uno con ambientación diferente y mecánica nueva" → alcance acordado: núcleo + 2 niveles (N1 Cementerio/Selva oscura, N2 Ciudad en ruinas), cada uno con jefe.
- S6 — "Mínimo 8 tipos de enemigos con comportamientos diferentes. Enemigos terrestres, voladores y a distancia. Un jefe al final de cada nivel. Cada jefe debe tener un patrón de ataque diferente."
- S7 — "Pantalla de inicio, selector de personajes, instrucciones y controles, HUD con vidas/arma/puntuación/nivel, menú de pausa, pantalla de Game Over, pantalla de victoria, ranking local de puntuaciones."
- S8 — "Música de estilo retro, efectos de sonido para disparos/explosiones/saltos/daño, música especial para jefes, posibilidad de silenciar."
- S9 — Identidad original "PENUMBRA" (fantasía oscura): 3 cazadores — CORVO (Exorcista, equilibrado, recarga rápida), SABLE (Berserker, veloz, salto alto, menos vida, ráfaga densa), THORN (Coloso, lento, tanque, más daño). Prohibido copiar personajes/mapas/música de otros juegos.
- S10 — (usuario) "Metele jerga salvadoreña, personajes, palabras y demás. Por ejemplo un personaje llamado Nayib como el presidente. Mejora los personajes." → 3 cazadores salvadoreños: NAYIB (El Comandante, equilibrado), LA BICHA (La Cipota, rápida), EL CHERO (El Broder, tanque). Armas: El Cuete, La Regadera, El Rayo, El Chamusco, La Cuetona. Potenciadores: El Pum (velocidad), La Coraza (escudo), Pupusa (vida). Niveles: El Panteón de la Mara, La Colonia en Ruinas. Jefes (folklore): El Cadejo, La Siguanaba. Jerga en UI ("¡Qué chivo!", "¡Qué ondas!", "puchica", "chero", "cipote").
- S11 — (usuario) "Mejora los movimientos también." → dash con i-frames, coyote time, jump buffering, salto de altura variable, animaciones más fluidas.
- S12 — (usuario) "También ponele una ayuda para ver los comandos y teclas." → pantalla/overlay de ayuda con todos los comandos y teclas, accesible en cualquier momento (tecla F1/H), que vuelva al estado anterior al cerrar.
- S13 — (usuario) "Al inicio del juego puedes introducir como la historia del cadejo y los personajes así todo mundo sabe quienes son, además ayúdame a entender quienes son los enemigos, no lo entiendo." → pantalla de historia intro (leyenda del Cadejo, misión, cazadores) + bestiario de los 8 enemigos con nombre y descripción, y nombre del enemigo al matarlo.
- S14 — (usuario) "Podes poner algunos secretos y algo oculto, revisa los criterios a ver que cumplimos." → Código Konami (↑↑↓↓←→←→BA → 30 vidas), personaje oculto EL CADEJO BLANCO (desbloqueable al ganar, persistido), Pupusas de Oro ocultas en los niveles (contador de secretos).
- S15 — (usuario) "si dale, con subagentes" → completar niveles 3-10 (8 niveles) con ambientación y mecánica nueva cada uno, jefes con patrones distintos, y jefe final de 3 fases (EL CADEJO NEGRO).

## Tasks

- T1 (S1) Scaffold Vite + TypeScript: index.html, package.json, tsconfig, vite.config, estructura src/. Commit: build.
- T2 (S1,S3) Engine core: game loop (fixed timestep), InputManager, Camera, Renderer con escalado pixel-art. Commit: engine.
- T3 (S1,S9) Pixel art procedural: paleta + generador de sprites (jugadores, enemigos, tiles, proyectiles, pickups) + animaciones. Commit: sprites.
- T4 (S2,S3) Player: física + correr/saltar/agacharse/disparo 8 direcciones + 3 personajes con stats/pasivas. Commit: player.
- T5 (S4) Armas: 5 tipos + proyectiles + potenciadores (velocidad, escudo, vida extra). Commit: weapons.
- T6 (S6) Enemigos: 8 tipos (terrestres, voladores, a distancia) con comportamientos distintos. Commit: enemies.
- T7 (S5) Sistema de niveles + Nivel 1 (Cementerio/Selva oscura) + Nivel 2 (Ciudad en ruinas), tiles, plataformas, checkpoints. Commit: levels.
- T8 (S6) Jefes: uno por nivel con patrones de ataque distintos. Commit: bosses.
- T9 (S3) Vidas, daño, invulnerabilidad temporal, checkpoints, respawn. Commit: lives.
- T10 (S7) UI: inicio, selector, instrucciones, HUD, pausa, game over, victoria, ranking local (localStorage). Commit: ui.
- T11 (S8) Audio Web Audio procedural: música retro, SFX, música de jefe, mute. Commit: audio.
- T12 (S1) Pulido, balance, build de producción, verificación jugable en navegador. Commit: polish.
- T13 (S10) Contenido salvadoreño: personajes, armas, niveles, jefes, jerga en UI + sprites de personajes. Route: subagent (writer).
- T14 (S11) Movimiento: dash, coyote time, jump buffering, salto variable, animaciones. Route: subagent (writer).
- T15 (S10,S11) Integración de ambos subagentes + verificación en navegador + commit. Route: parent.
- T16 (S12) Ayuda de comandos/teclas accesible en todo momento (F1/H). Route: parent (post-subagentes).
- T17 (S13) Historia intro + bestiario de enemigos + nombre al matar. Route: subagent (writer).
- T18 (S14) Secretos: Konami (30 vidas), CADEJO BLANCO oculto, Pupusas de Oro. Route: subagent (writer).
- T20 (S15) 8 temas de tiles + fondos (cavernas, base militar, desierto, nieve, fábrica, laboratorio, nave, fortaleza). Route: subagent (writer, sprites.ts).
- T21 (S15) Niveles 3-10 + mecánicas (plataformas móviles, trampas, vehículos, hielo, cintas, mutantes, gravedad baja) + jefes 3-9. Route: subagent (writer).
- T22 (S15) Jefe final EL CADEJO NEGRO (3 fases) + integración/verificación/commit. Route: parent.

## Log

- L1 — (usuario) "estoy con el gentleman en vivo y queremos crear un jueguito retro tipo el contra de los 90, busca las instrucciones en el md de la raiz"
- L2 — (usuario) "proponeme algo sencillo pero bonito"
- L3 — Decisiones: alcance "Núcleo + 2 niveles"; tecnología "Vite + TypeScript"; gráficos "Pixel art procedural"; tema "Fantasía oscura" → PENUMBRA.
- L4 — Primera versión completa y verificada en navegador (T1-T12): engine, 3 cazadores, 5 armas, 8 enemigos, 2 niveles con jefes, vidas/checkpoints, UI completa, audio retro. Bug corregido: respawn reseteaba vidas a 3.
- L5 — (usuario) "metele jerga Salvadorena, personajes, palabras, y demas, por ejemplo un personaje llamado nayib como el presidente... mejora los personajes y los movimientos tambien. lanza subagentes pa que te ayuden."
- L6 — (usuario) "tambien ponele una ayuda para ver los comandos y teclas"
- L7 — Nombre final: "PENUMBRA: Operación Cadejo" (el Cadejo = perro sobrenatural del folklore centroamericano; blanco protege, negro corrompe). Subagentes: contenido salvadoreño + movimiento + ayuda, integrados y verificados. README con herramientas de IA (gentle-ai, DeepSeek V4 Pro, DeepSeek V4.1 Flash, gentle-shell-gpui).
- L8 — (usuario) "al inicio del juego puedes introducir como la historia del cadejo y los personajes asi todo mundo sabe quienes son, ademas ayudame a entender quienes son los enemigos, no lo entiendo"
- L9 — Personajes finales: LA TENCHIS CÉLIBER (La Pupusera, personaje de Julio Yúdice) y COCOLITO (El Payaso, Roberto Alfaro).
- L10 — (usuario) "podes poner algunos secretos y algo oculto, revisa los criterios a ver que cumplimos"
- L11 — (usuario) "si dale, con subagentes" (niveles 3-10 + jefe final 3 fases)
- L12 — Fix de sincronización personaje/entorno: en `drawWorld()` (src/game.ts) el entorno restaba `cameraX` pero las entidades (jugador, enemigos, jefe, pickups, proyectiles y partículas) se dibujaban en coordenadas de mundo sin transformar, causando desfase visual en precipicios al moverse la cámara. Unificado todo el renderizado de mundo bajo `g.translate(-Math.round(this.cameraX), 0)`, alineado el sprite de plataforma unidireccional al borde superior del tile (`y = 0` en src/sprites.ts) y ajustado el anclaje vertical del sprite del jugador (`this.y + this.h - this.sprites.h` en src/entities.ts) para que los pies y el cañón coincidan con el hitbox.
