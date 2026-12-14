# Cómo editar la página sin tocar código

Todo el contenido que cambia (eventos, grupos, sedes y horarios, transmisión en vivo) vive en la carpeta `data/`.

## Opción A: panel en /admin (recomendado)
1. Entra a https://icjesusellibertador.com/admin e inicia sesión con GitHub.
2. Elige "Eventos", "Grupos pequeños" o "Sedes y transmisión en vivo", edita y pulsa **Publicar**.
3. En 1–2 minutos Netlify actualiza la página.

### Configuración inicial (una sola vez)
1. GitHub → Settings → Developer settings → OAuth Apps → **New OAuth App**.
   - Homepage URL: `https://icjesusellibertador.com`
   - Authorization callback URL: `https://api.netlify.com/auth/done`
2. Copia el **Client ID** y genera el **Client Secret**.
3. Netlify → Site configuration → Access & security → **OAuth** → Install provider → GitHub → pega ambos valores.
4. Solo quien tenga permiso de escritura en el repositorio `Michelalcc/JL` podrá editar.

## Opción B: editar los archivos en GitHub
Abre `data/eventos.json`, `data/grupos.json` o `data/sitio.json`, pulsa el lápiz, cambia el texto y guarda ("Commit changes").

## Reglas rápidas
- **Eventos:** la fecha va como `AAAA-MM-DD` y la hora en 24 h (`18:30`). Cuando pasa la fecha, el evento se oculta solo.
- **Grupos:** `"visible": false` lo oculta sin borrarlo. `"estado": "cerrado"` muestra "Inscripciones cerradas".
- **WhatsApp:** solo números, con 51 delante (`51925812110`).
- **En vivo:** `dia_semana` 0 = domingo; `hora` en formato 24 h de Lima. La página abre el reproductor en vivo 10 minutos antes.
- **Formularios:** los mensajes llegan en Netlify → Forms. Activa allí las notificaciones por correo.
