# Publicación y copias de seguridad

Guía para publicar el sistema en Vercel y mantener copias de seguridad de la base.
El código ya está preparado; lo que sigue son los pasos que se hacen desde los
paneles de Vercel, MongoDB Atlas y GitHub.

## 1. Base de datos (MongoDB Atlas)

1. **Base de producción con nombre propio.** Agregá el nombre de la base a la URI,
   por ejemplo `.../azahares?retryWrites=true&w=majority`. Sin nombre, MongoDB usa
   `test`, que suele mezclarse con datos de prueba.
2. **Acceso de red.** Vercel no tiene IPs fijas: en *Network Access* permití
   `0.0.0.0/0`. La seguridad queda en el usuario y la contraseña, así que usá un
   usuario exclusivo para producción, con contraseña larga y solo permisos de
   lectura y escritura sobre esa base.
3. **Transacciones.** Las compras y el cierre de caja usan transacciones. Atlas las
   soporta en todos sus planes (incluido el gratuito M0).

## 2. Backend en Vercel

Vercel usa como entrada el archivo `src/app.ts`, que exporta la app. `vercel.json`
fija el preset **Express** (`"framework": "express"`), así no depende de lo que diga
*Settings → Build and Deployment → Framework Preset*: si quedara en *Other*, Vercel
lo trataría como sitio estático y fallaría con `No Output Directory named "public"`.
También fija `"outputDirectory": "dist"`: Vercel corre `pnpm build` (`tsc`) y busca la
entrada en esa carpeta (`dist/app.js`). Sin ese valor toma el *Output Directory* del
panel, y si ahí quedó algo como `N/A` falla con `No entrypoint found in output directory`.
`src/main.ts` queda para desarrollo local (`pnpm dev`) y para hosts tradicionales
(`pnpm start`).

1. En Vercel: *Add New → Project* e importá el repositorio del **Backend**.
2. *Environment Variables* (Production):

   | Variable         | Valor                                                    |
   | ---------------- | -------------------------------------------------------- |
   | `MONGO_URI`      | URI de Atlas **con** el nombre de la base                |
   | `JWT_KEY`        | Clave larga y aleatoria (distinta a la de desarrollo)    |
   | `JWT_EXPIRES_IN` | `1d`                                                     |
   | `CORS_ORIGIN`    | URL del frontend, por ejemplo `https://azahares.vercel.app` |
   | `CLOUDINARY_CLOUD_NAME` | *Cloud name* de Cloudinary (Settings → API Keys)  |
   | `CLOUDINARY_API_KEY`    | *API Key* de Cloudinary                           |
   | `CLOUDINARY_API_SECRET` | *API Secret* de Cloudinary                        |
   | `CLOUDINARY_FOLDER`     | `azahares` (carpeta de producción)                |

   `CORS_ORIGIN` acepta varias URLs separadas por coma (sin barra final).
   Las credenciales de Cloudinary se pueden comprobar desde tu máquina con
   `pnpm cloudinary:check`.

   **Imágenes de productos.** Se suben junto con el producto (alta o edición),
   así que no quedan imágenes de formularios abandonados. Si el guardado falla,
   la imagen recién subida se borra; al reemplazar, quitar o eliminar, se borra
   la anterior. Para casos raros (una función cortada a mitad de camino),
   `pnpm images:cleanup` lista las imágenes que ningún producto usa y
   `pnpm images:cleanup --apply` las borra. Compara la carpeta de
   `CLOUDINARY_FOLDER` con la base de `MONGO_URI`: correlo siempre con la pareja
   del mismo entorno, porque desarrollo (`azahares-dev`) y producción
   (`azahares`) comparten la cuenta de Cloudinary.
3. *Deploy*. Para comprobarlo: `https://<backend>.vercel.app/health` debe responder
   `{"status":"ok"}`.
4. Crear los usuarios iniciales contra la base de producción, desde tu máquina:

   ```bash
   MONGO_URI="<uri de producción>" ADMIN_EMAIL=... ADMIN_PASSWORD=... pnpm seed
   ```

   Usá contraseñas reales: las del `.env.example` son solo para desarrollo.

**Cómo funciona en Vercel:** la conexión a MongoDB se abre en la primera petición
de cada instancia y se reutiliza en las siguientes (`connectDb` la guarda). Si la
base no responde, la petición devuelve error 500 y la siguiente vuelve a intentar,
sin tirar abajo la instancia.

## 3. Frontend en Vercel

1. *Add New → Project* e importá el repositorio del **Frontend**. `vercel.json` ya
   indica Vite, `pnpm build` y la carpeta `dist`.
2. *Environment Variables*: `VITE_API_URL=https://<backend>.vercel.app` (sin barra
   final). Las variables `VITE_` se leen al compilar: si la cambiás, volvé a
   desplegar.
3. *Deploy*. `vercel.json` redirige todas las rutas a `index.html`, así recargar
   `/pedidos` o `/reparto` no da 404.
4. Copiá la URL final del frontend en `CORS_ORIGIN` del backend y volvé a desplegar
   el backend.

## 4. Copias de seguridad

Hay dos niveles; conviene usar los dos.

### 4.1 Backup automático diario (GitHub Actions)

`.github/workflows/backup.yml` corre todos los días a las 03:00 (hora de Argentina)
y también se puede lanzar a mano desde *Actions → Backup de la base de datos → Run
workflow*. Guarda la copia como artefacto del workflow durante 30 días.

Para activarlo:

1. En GitHub: *Settings → Secrets and variables → Actions → New repository secret*.
   Nombre `MONGO_URI_BACKUP`, valor: la URI de producción. Conviene un usuario de
   Atlas **solo lectura** para esto.
2. GitHub ejecuta los workflows programados únicamente desde la rama por defecto
   (`main`). Hasta que el archivo llegue a `main`, solo se puede correr a mano.
3. Los artefactos de GitHub son privados para quienes tienen acceso al
   repositorio, pero contienen todos los datos: no hagas público el repositorio.

### 4.2 Backup manual

```bash
pnpm backup                         # guarda en ./backups/<fecha>
BACKUP_DIR=/otra/carpeta pnpm backup
```

Cada backup es una carpeta con un `.json.gz` por colección y un `manifest.json`
con la cantidad de documentos. Se guarda en Extended JSON, así se conservan los
`ObjectId` y las fechas. La carpeta `backups/` está en `.gitignore`.

### 4.3 Restaurar

```bash
pnpm restore backups/2026-12-18T06-00-00Z --confirm=<nombre-de-la-base>
```

- **Reemplaza** las colecciones del backup en la base de `MONGO_URI`. Por eso pide
  `--confirm` con el nombre exacto de la base.
- Verifica que cada archivo tenga la cantidad de documentos del manifiesto antes de
  tocar la base.
- Recomendado: restaurar primero en una base de prueba (otra URI) para revisar los
  datos, y recién después en producción.
- Para restaurar un artefacto de GitHub: descargalo desde la ejecución del workflow,
  descomprimilo y pasá la carpeta con fecha a `pnpm restore`.

### 4.4 Backups de Atlas

Atlas ofrece backups propios (*Backup* en el panel del cluster) en los clusters
pagos (M10 en adelante), con restauración a un momento exacto. El plan gratuito M0
no los incluye: en ese caso el backup diario de GitHub Actions es la copia de
seguridad principal.

## 5. Checklist de publicación

- [ ] Base de producción con nombre propio y usuario exclusivo en Atlas.
- [ ] *Network Access* de Atlas con `0.0.0.0/0`.
- [ ] Backend en Vercel con `MONGO_URI`, `JWT_KEY`, `JWT_EXPIRES_IN` y `CORS_ORIGIN`.
- [ ] `/health` del backend responde `ok`.
- [ ] Usuarios iniciales creados con `pnpm seed` y contraseñas reales.
- [ ] Frontend en Vercel con `VITE_API_URL`.
- [ ] Login, recarga de una ruta interna y una operación de prueba funcionan.
- [ ] Secreto `MONGO_URI_BACKUP` cargado y un backup manual del workflow exitoso.
- [ ] Prueba de restauración en una base de prueba.
