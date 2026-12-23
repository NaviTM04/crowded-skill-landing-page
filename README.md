# Crowded Skill Studio | Landing page

Landing page oficial de **Crowded Skill Studio**, un estudio que desarrolla webs, sistemas a medida, automatización y soluciones con inteligencia artificial.

Hecha con HTML, CSS y JavaScript, sin dependencias ni proceso de compilación.

## Ver el proyecto

Abre `index.html` en el navegador o inicia un servidor local:

```bash
python -m http.server 5510
```

Después entra a <http://localhost:5510>.

## Datos de contacto

WhatsApp e Instagram se editan en un solo archivo: `js/config.js`. Si un canal está vacío, la página lo muestra como pendiente.

El formulario no guarda mensajes: abre WhatsApp con el texto ya escrito.

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html` | Las secciones de la página |
| `css/styles.css` | Estilos, diseño adaptable y animaciones |
| `js/config.js` | Datos de contacto |
| `js/escena.js` | Cubo 3D y redes del inicio (Canvas 2D) |
| `js/nosotros.js` | Cubo que se arma con cubitos en "Nosotros" (Canvas 2D) |
| `js/servicios.js` | Demostraciones animadas de los cuatro servicios |
| `js/red.js` | Red de "¿Por qué elegirnos?" y sus cuatro razones |
| `js/main.js` | Menú, formulario, torre de tecnologías y animaciones |
| `assets/logo.svg` | Logo |

Las animaciones se desactivan si el visitante tiene activada la opción "reducir movimiento" en su sistema.
