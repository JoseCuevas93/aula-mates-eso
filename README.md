# 🎓 Aula Mates ESO

Portal educativo estático con juegos interactivos de **1.º ESO**, **2.º ESO** y base preparada para el **Juego de Rol Matemático**.

- **100 % estático:** gratis y sin dormirse nunca en **Render Static Site** o **GitHub Pages**.
- **Sin anuncios:** pensado para proyectar en pizarra digital en clase y usar con alumnado.

## Cómo publicarlo gratis en Render (Static Site)
1. Crea un repositorio nuevo en GitHub (por ejemplo `aula-mates-eso`) y sube esta carpeta.
2. En **Render** → **New → Static Site** → selecciona `aula-mates-eso`.
3. En **Publish Directory** escribe `.` (un punto) y deja **Build Command** vacío.
4. Pulsa **Create Static Site**: Render te dará tu nueva URL (ej. `https://aula-mates-eso.onrender.com`) que carga al instante y nunca se duerme.

## Cómo añadir nuevos juegos HTML
1. Copia el archivo `.html` en `juegos/1eso/` o `juegos/2eso/`.
2. Añade una entrada en `juegos/catalogo.json`.
3. Haz `git push` y Render lo actualiza en segundos.

## Cómo activar el guardado en la nube (Supabase) para el Juego de Rol
1. Crea un proyecto gratuito en https://supabase.com.
2. Ve a **SQL Editor**, pega el contenido de `rol/schema.sql` y pulsa **Run**.
3. Ve a **Project Settings → API** y copia `Project URL` y `anon public key` dentro de `rol/supabase-config.js`.
4. Sube el cambio a GitHub: el Juego de Rol pasará automáticamente a guardar usuarios, contraseñas cifradas y puntuaciones en la nube.
