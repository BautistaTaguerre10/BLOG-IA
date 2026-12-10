# Blog IA

Biblioteca personal para organizar cursos, videos y documentos sobre
inteligencia artificial. La aplicación usa Neon PostgreSQL para los datos y
Neon Auth para el acceso con correo electrónico y contraseña.

## Requisitos

- Node.js 22.13 o superior
- Un proyecto de Neon con PostgreSQL y Neon Auth habilitado

## Configuración local

1. Instalá las dependencias:

   ```bash
   npm install
   ```

2. Copiá `.env.example` a `.env` y completá las variables del servidor:

   ```env
   DATABASE_URL="postgresql://..."
   NEON_AUTH_BASE_URL="https://.../auth"
   NEON_AUTH_COOKIE_SECRET="un-secreto-aleatorio-de-al-menos-32-caracteres"
   OPENAI_API_KEY=
   OPENAI_MODEL=gpt-5.6
   ```

   Obtené `DATABASE_URL` en **Connect** en Neon y `NEON_AUTH_BASE_URL` en
   **Settings → Better Auth → Project Info**. Generá un secreto aleatorio para
   `NEON_AUTH_COOKIE_SECRET`. Mantené estas variables privadas en el servidor.

3. En Neon, abrí **SQL Editor** y ejecutá una vez `neon/schema.sql` para crear
   perfiles, recursos, lecciones y progreso de cursos.

4. Para guardar el contenido del editor, ejecutá `neon/002-documentos.sql`.
   También podés aplicarlo con `npm run db:documents`.

5. Verificá la conexión y arrancá la aplicación:

   ```bash
   npm run db:check
   npm run dev
   ```

La aplicación crea el perfil de PostgreSQL cuando la persona inicia sesión.
No agregues contraseñas manualmente en PostgreSQL: Neon Auth administra la
cuenta y sus credenciales.

## Comandos

- `npm run dev`: inicia la aplicación local en Next.js.
- `npm run build`: prepara la compilación de producción para Vercel.
- `npm run start`: inicia el servidor de producción.
- `npm run lint`: revisa el código.
- `npm test`: ejecuta las pruebas de API con PostgreSQL local en memoria.
- `npm run db:check`: comprueba la conexión y las cinco tablas de la aplicación.
- `npm run db:documents`: crea o actualiza la tabla del editor.

## Estructura

```text
src/
  app/
    api/                    Rutas de Neon Auth y API del servidor
    recurso/[id]/           Página de detalle de cada recurso
  features/
    auth/components/        Registro e inicio de sesión
    resources/              Biblioteca, filtros, tarjetas y editor
      components/           Componentes visuales de recursos
      types.ts              Tipos de recursos
    courses/                Lecciones y progreso de cursos
      course-service.ts     Operaciones de cursos
      use-course.ts         Estado y acciones de cursos
      course-workspace.tsx  Interfaz de las lecciones
    study-assistant/        Asistente de estudio
  components/layout/        Cabecera compartida
  lib/
    auth/                   Clientes de Neon Auth
    server/                 Neon, perfiles y acceso a los datos
    api-client.ts           Conexión con las rutas del servidor

neon/                       Esquemas y cambios SQL de la base
scripts/                    Comprobación y mantenimiento de Neon
tests/                      Pruebas de las rutas y los permisos
public/                     Imágenes e iconos
```

Las importaciones que empiezan con `@/` apuntan a `src/`. Cada función grande
tiene su propio espacio en `src/features/`. `src/lib/` contiene servicios
compartidos, como la autenticación y la base de datos.

## Criterios de mantenimiento

- La biblioteca admite los tipos `curso`, `video` y `documento`.
- Los datos y contraseñas de Neon se usan únicamente desde el servidor.
- Las rutas verifican la sesión de Neon Auth y la propiedad de cada recurso.
- La API key del tutor se configura únicamente como secreto del servidor.
- Cada función grande vive en su propia carpeta dentro de `src/features/`.
- Los componentes de diseño compartidos no contienen reglas específicas de
  cursos o recursos.
- Los cambios del esquema PostgreSQL se agregan como archivos SQL dentro de
  `neon/`.

## Cursos y almacenamiento

Cursos permite crear y eliminar lecciones, añadir texto, duración y video,
navegar entre ellas y guardar el progreso individual de cada usuario.

El contenido de los documentos se guarda en PostgreSQL. La aplicación permite
adjuntar enlaces; la carga de archivos binarios todavía no forma parte de la
interfaz.
