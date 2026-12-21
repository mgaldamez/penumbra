# 🕯️ PENUMBRA: Operación Cadejo — Documento de Diseño

> Run & Gun 2D lateral (estilo Contra de los 90), fantasía oscura salvadoreña, pixel art 16-bit procedural. Documento de diseño para guiar el arte, los niveles y las imágenes generadas por IA.

---

## 1. Resumen

- **Género:** Run & Gun de desplazamiento lateral (2D).
- **Estética:** Pixel art de 16 bits, paleta nocturna con acentos de brasa naranja y corrupción violeta.
- **Universo:** El **Cadejo Negro** (perro sobrenatural del folklore centroamericano) abrió la **Grieta del Sol Negro** y desató el **Yermo** que corrompió el reino de **Velmarch**. La **Operación Cadejo** es la misión de 3 cazadores para cerrarla.
- **Tono:** Oscuro, con humor y jerga salvadoreña.

---

## 2. Los Cazadores

| Personaje | Clase | Referencia real | Stats |
|---|---|---|---|
| **NAYIB** | El Comandante | — | Equilibrado, recarga rápido |
| **LA TENCHIS CÉLIBER** | La Pupusera | Julio Yúdice | Rápida, salto alto, menos vida |
| **COCOLITO** | El Payaso | Roberto Alfaro | Tanque, lento, pega duro |
| **EL CADEJO BLANCO** 🔒 | El Guardián (secreto) | La leyenda | Rápido y leal, desbloqueable al ganar |

---

## 3. Armas y potenciadores

| Arma | Tipo |
|---|---|
| El Cuete | Disparo convencional |
| La Regadera | Disparo múltiple (abanico) |
| El Rayo | Láser perforante |
| El Chamusco | Lanzallamas |
| La Cuetona | Lanzacohetes (área) |

**Potenciadores:** El Pum (velocidad) · La Coraza (escudo) · **Pupusa** (vida extra).

---

## 4. Bestiario (8 enemigos)

| Enemigo | Comportamiento |
|---|---|
| El Bicho | Vecino corrompido, camina y pega |
| El Tacuazín | Zarigüeya que salta |
| El Cuetero | Tirador de lejos |
| El Zope | Zopilote que vuela y pica |
| El Murciélago | Rápido y errático |
| El Mero Mero | Matón lento y duro |
| La Torreta | Cristal que escupe ráfagas |
| La Salamanquesa | Se arrastra rápido y bajo |

---

## 5. Los 10 Niveles

Cada nivel tiene: ambientación, mecánica nueva, jefe y una **descripción visual + prompt para Gemini**.

---

### Nivel 1 — El Panteón de la Mara
- **Tema:** cementerio / selva oscura · **Mecánica:** intro y combate básico
- **Jefe:** El Cadejo
- **Paleta:** noche morada `#0a0714 → #1c1530`, luna pálida, lápidas grises.
- **Visual:** cementerio nocturno con lápidas, niebla, luna llena y árboles muertos.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A misty cemetery at night with crooked tombstones, dead trees, and a pale full moon. Deep purple and navy palette with silver moonlight. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 2 — La Colonia en Ruinas
- **Tema:** ciudad destruida · **Mecánica:** enemigos desde edificios
- **Jefe:** La Siguanaba
- **Paleta:** azul grisáceo `#0d0a16 → #241834`, hormigón, escombros.
- **Visual:** barrio urbano en ruinas, edificios derrumbados, cables y escombros.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A ruined urban neighborhood with collapsed concrete buildings, broken windows, rubble and hanging cables. Gloomy blue-grey palette with a faint purple glow. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 3 — Las Cavernas del Yermo
- **Tema:** cavernas · **Mecánica:** plataformas móviles
- **Jefe:** El Cipitío
- **Paleta:** marrón roca `#1a1208 → #2a1c10`, cristales violeta brillantes.
- **Visual:** cueva subterránea con estalactitas, estalagmitas y cristales de corrupción que brillan.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. An underground cave with stalactites, stalagmites and glowing purple corruption crystals. Warm brown rock with violet crystal glow. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 4 — La Base de la Mara
- **Tema:** base militar · **Mecánica:** trampas y torretas
- **Jefe:** El Justo Juez
- **Paleta:** verde militar `#0f1a0f → #1c2a18`, metal, luces de alarma rojas.
- **Visual:** interior de base militar con paneles metálicos, torretas, sacos de arena y reflectores.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A military base interior with metal panels, sandbags, turrets and red alarm lights. Olive green and steel grey palette. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 5 — El Desierto de Ceniza
- **Tema:** desierto · **Mecánica:** vehículos enemigos
- **Jefe:** La Carreta Chillona
- **Paleta:** atardecer naranja `#2a1408 → #4a2a10`, dunas, siluetas de cactus.
- **Visual:** desierto al atardecer con dunas, cactus, ruinas y cielo naranja/rojo.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A desert at sunset with sand dunes, cacti, ancient ruins and a dramatic orange-red sky. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 6 — La Sierra Nevada
- **Tema:** montaña nevada · **Mecánica:** superficies resbaladizas (hielo)
- **Jefe:** El Duende
- **Paleta:** blanco azulado `#0e1420 → #2a3a50`, nieve, hielo, pinos.
- **Visual:** montaña nevada con pinos, hielo brillante y nieve cayendo.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A snowy mountain with pine trees, shiny ice and falling snow. Cold white and blue palette with a pale moon. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 7 — La Fábrica del Yermo
- **Tema:** fábrica · **Mecánica:** cintas transportadoras
- **Jefe:** El Sombrerón
- **Paleta:** gris industrial `#141014 → #26202a`, humo, engranajes, tuberías.
- **Visual:** fábrica sombría con cintas transportadoras, engranajes, tuberías y humo.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A grim industrial factory with conveyor belts, gears, pipes and smoke. Dark grey palette with orange furnace glow. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 8 — El Laboratorio del Sol Negro
- **Tema:** laboratorio · **Mecánica:** enemigos mutantes
- **Jefe:** El Monstruo del Yermo
- **Paleta:** verde tóxico `#0a140a → #122a14`, tanques, matraces, brillo verde.
- **Visual:** laboratorio siniestro con tanques de cristal, matraces, líquido verde brillante y máquinas.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A sinister laboratory with glass tanks, test tubes, glowing green liquid and machines. Toxic green glow on dark grey. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 9 — La Nave de la Siguanaba
- **Tema:** nave espacial · **Mecánica:** gravedad reducida
- **Jefe:** El Vigía Celeste
- **Paleta:** negro espacial `#050510 → #0e0e22`, estrellas, casco metálico.
- **Visual:** interior de nave espacial con corredores metálicos, paneles, luces y ventanas al espacio estrellado.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A spaceship interior with metal corridors, control panels, glowing lights and windows showing starry outer space. Dark navy and black palette with cyan lights. No characters, wide 16:9 background, retro SNES style."

---

### Nivel 10 — La Fortaleza del Sol Negro
- **Tema:** fortaleza final · **Mecánica:** combate definitivo
- **Jefe:** **El Cadejo Negro (3 fases)**
- **Paleta:** rojo oscuro y negro `#1a0505 → #2a0a0a`, torres, almenas, un sol negro.
- **Visual:** fortaleza oscura con torres y almenas, un sol negro colgando en el cielo y brasas flotando.

**Prompt Gemini:**
> "16-bit pixel art video game background, side-scrolling run-and-gun, dark fantasy. A dark fortress with towers and battlements, a black sun hanging in the sky and floating embers. Deep red and black palette. No characters, wide 16:9 background, retro SNES style."

---

## 6. Secretos

- **Código Konami** (↑ ↑ ↓ ↓ ← → ← → B A) → 30 vidas.
- **EL CADEJO BLANCO** — personaje oculto, desbloqueable al ganar el juego.
- **Pupusas de Oro** — coleccionables ocultos en cada nivel (bonus de puntos).

---

## 7. Estilo de arte

- **Resolución interna:** 480×270 px, tiles de 16×16.
- **Paleta global:** noche `#06050a`, corrupción `#7a3cff`, brasa `#ff7a2a`, hueso `#e8e0d0`.
- **Sprites:** procedimentales (dibujados por código), sin assets copiados.
- **Imágenes por nivel:** usar los prompts de la sección 5 en Gemini / Google AI Studio / Imagen (o cualquier generador) para obtener fondos consistentes en estilo 16-bit.

---

*Documento de diseño en evolución. Se actualiza junto con `odd/tasks/penumbra.md`.*
