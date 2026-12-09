# Prompt para Figma Make — diseño completo de la app VISU

Copia todo el bloque de abajo y pégalo en Figma Make.

---

Diseña una app móvil completa (iOS y Android, frame 390×844) llamada **VISU**, para opositores de Biología y Geología en España que preparan la prueba de identificación visual ("visu"): en el examen se enseña una foto real de un ser vivo, roca, mineral o fósil, y hay que escribir su nombre científico exacto (por ejemplo *Mus musculus*), sin ninguna errata.

## Estilo
- Moderno, limpio y motivador, al estilo de las apps de test de oposiciones (tipo InnoTest) con toques de gamificación de Duolingo / Preguntados, pero serio y académico.
- Colores: verde naturaleza como primario (#2E7D5B), secundario azul petróleo (#1F5F7A), acento ámbar para rachas y logros (#F2A93B), verde de acierto (#2BA84A), rojo de fallo (#D64545), fondos claros casi blancos (#F7F8F5). Incluye también modo oscuro.
- Tipografía sans serif redondeada (Inter o similar). Los nombres científicos SIEMPRE en cursiva, con el género en mayúscula y el epíteto en minúscula.
- La foto es la protagonista: grande, con esquinas redondeadas, ampliable con pellizco.
- Botones grandes pensados para usar con el pulgar, navegación inferior con 4 pestañas: **Inicio, Estudiar, Progreso, Perfil**.
- Todo el texto en español.

## Datos de ejemplo (úsalos en las pantallas)
- Región: **Andalucía** (en el futuro: Extremadura, Madrid…).
- El temario es amplio y está organizado en **6 bloques**, cada uno con su icono y color propio. Todos están disponibles (no los muestres como "próximamente"):
  - **Animales**: Poríferos, Cnidarios, Ctenóforos, Platelmintos, Nematodos, Anélidos, Moluscos, Artrópodos (insectos, crustáceos, arácnidos), Equinodermos, Peces, Anfibios, Reptiles, Aves, Mamíferos.
  - **Plantas**: Briófitos (musgos), Pteridófitos (helechos), Gimnospermas, Angiospermas (árboles, arbustos, herbáceas), Algas.
  - **Hongos y líquenes**.
  - **Rocas**: ígneas, sedimentarias, metamórficas.
  - **Minerales**: silicatos, carbonatos, sulfuros, óxidos, elementos nativos…
  - **Fósiles**: invertebrados, vertebrados, vegetales (con su era/periodo geológico).
- Especies de ejemplo:
  - Animales: *Acropora palmata* (Corales en cuernos), *Actinia equina* (Tomate de mar), *Fasciola hepatica* (Duela del hígado), *Octopus vulgaris* (Pulpo común), *Lynx pardinus* (Lince ibérico), *Mus musculus* (Ratón doméstico), *Aquila adalberti* (Águila imperial ibérica).
  - Plantas (solo nombre científico, sin nombre común): *Quercus ilex*, *Pinus pinea*, *Chamaerops humilis*, *Polypodium vulgare*, *Pinus halepensis*, *Olea europaea*.
  - Hongos: *Amanita muscaria* (Matamoscas), *Boletus edulis*.
  - Rocas: Granito, Basalto, Caliza, Pizarra, Mármol.
  - Minerales: Cuarzo, Calcita, Pirita, Yeso, Galena.
  - Fósiles: Ammonites, Trilobites, Nummulites (con periodo: Jurásico, Cámbrico, Eoceno).
- Importante: los seres vivos se responden con binomio (*Género epíteto*). Rocas y minerales se responden con su nombre (Granito, Cuarzo), sin género ni epíteto. Diseña ambas variantes de pregunta y de ficha.

## Pantallas
1. **Splash + onboarding (3 pasos)**: qué es el visu, cómo funciona la app (foto → nombre, 4 niveles), y elegir comunidad autónoma a la que te presentas (lista con Andalucía disponible y otras "Próximamente"). Opción de fecha del examen (opcional).
2. **Login / registro**: email, Google y Apple. Opción "Continuar sin cuenta".
3. **Inicio**: saludo, racha de días, objetivo diario (anillo de progreso), botón grande "Continuar estudiando", tarjeta "Repaso de hoy: 12 especies pendientes" (repetición espaciada), accesos rápidos a "Mis fallos" y "Simulacro", chip de la región seleccionada arriba.
4. **Estudiar — lista de bloques y temas**: primero una cuadrícula con los 6 bloques (Animales, Plantas, Hongos, Rocas, Minerales, Fósiles) con icono, color, nº de especies y % de dominio; al entrar en un bloque, la lista de sus temas al estilo temario de oposiciones; cada tema con barra de dominio (%), número de especies, y los 4 niveles como insignias (desbloqueado, en curso, bloqueado con candado, premium con corona). Opción "Mezclar todo el bloque" y, en general, "Todo el temario mezclado".
5. **Detalle del tema**: foto de portada, lista de especies con miniatura y estado de dominio (nueva, aprendiendo, dominada), selector de nivel y botón "Empezar test" y "Modo lección".
6. **Configurar sesión**: número de preguntas (10/20/30), nivel, solo fallos sí/no, temas a mezclar.
7. **Pregunta Nivel 1 y Nivel 2**: foto grande arriba, etiquetas de región sobre la foto (p. ej. "Andalucía"), barra de progreso (3/20), 4 opciones de respuesta en cursiva. Nivel 1 = opciones muy diferentes, nivel 2 = muy parecidas (mismo género o familia). Botón discreto con bandera "Reportar problema".
8. **Pregunta Nivel 3**: se muestra el género ya escrito (*Fasciola* ____) y el usuario escribe el epíteto, o al revés. Teclado visible, campo de texto destacado, botón "Comprobar".
9. **Pregunta Nivel 4**: escribir el binomio completo sin ayuda.
10. **Feedback de acierto**: animación verde, +XP, botón "Siguiente".
11. **Feedback de fallo (pantalla clave)**: lo que escribiste vs. la respuesta correcta con las letras erróneas resaltadas en rojo (p. ej. *Shistosoma* → *Schistosoma*), ficha breve (en animales y hongos: nombre común, filo, clase, orden, familia; en plantas: solo taxonomía, sin nombre común; en rocas y minerales: tipo y rasgos clave), "La confundiste con *Actinia equina*: diferencias…" con las dos fotos lado a lado, y un "Truco para recordarlo". Botones "Entendido" y "Ver ficha completa".
12. **Resumen de sesión**: aciertos/fallos, porcentaje, especies a repasar, nivel desbloqueado (celebración), botón "Repetir fallos".
13. **Ficha de especie / Modo lección**: carrusel de varias fotos, nombre científico grande en cursiva, nombre común, árbol taxonómico (Reino › Filo › Clase › Orden › Familia › Género) en latín y en español, regiones donde entra, "Se confunde con", tu dominio por nivel (4 barras). Variantes: **planta** (solo nombre científico y taxonomía, sin nombre común; porte, hoja, flor/fruto), **roca** (tipo: ígnea/sedimentaria/metamórfica, textura, minerales que la forman), **mineral** (fórmula química, sistema cristalino, dureza Mohs, brillo, color) y **fósil** (grupo, era y periodo geológico con línea del tiempo).
14. **Reportar problema** (bottom sheet): motivos "La foto no corresponde", "El nombre está mal escrito", "Foto de mala calidad", "Otro" + comentario + enviar. Confirmación tipo toast "Gracias, un revisor lo comprobará".
15. **Simulacro de examen**: temporizador, foto, solo nivel 4 (escribir), sin feedback hasta el final; resultado con nota tipo examen.
16. **Progreso**: dominio global, gráfico de actividad semanal, calendario de racha, dominio por tema, "especies más falladas", logros/insignias.
17. **Perfil y ajustes**: región(es) a las que te presentas, fecha del examen, objetivo diario, notificaciones, modo oscuro, suscripción.
18. **Paywall / Premium**: beneficios (todos los niveles, simulacros ilimitados, todas las regiones, sin anuncios), planes mensual/anual, prueba gratis.
19. **Panel del Revisor (rol curator)**: accesible desde Perfil solo para revisores. Bandeja de incidencias reportadas (foto, motivo, nº de reportes, usuario), filtro por estado (nueva, en revisión, resuelta). Detalle de incidencia con acciones: "Corregir nombre", "Cambiar foto", "Descartar reporte", "Marcar como resuelta". Lista de fichas importadas pendientes de revisar con avisos (p. ej. "Posible errata: *Trichinela* → *Trichinella*") y botones Aceptar / Corregir / Descartar.

## Componentes a crear como sistema de diseño
Tarjeta de foto con etiquetas de región, botón de opción (estados: normal, seleccionado, correcto, incorrecto, deshabilitado), campo de respuesta escrita (normal, foco, correcto, incorrecto), insignia de nivel (bloqueado, desbloqueado, premium, completado), barra de dominio, chip de región, tarjeta de tema, tarjeta de especie, bottom sheet, toast, navegación inferior, cabecera con progreso de test, árbol taxonómico.

## Prototipo
Conecta el flujo principal: Onboarding → Inicio → Estudiar → Tema → Pregunta nivel 1 → Fallo → Ficha → Siguiente pregunta → Resumen. Y el flujo Reportar problema → Panel del revisor.
