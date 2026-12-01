# CIBIOGEN · Backend de carnets y eventos (Apps Script + Google Sheets)

Este backend permite que los carnets, los eventos y la asistencia se compartan
entre todos los visitantes. Sin él, el sitio funciona en **modo local**
(`localStorage`): cada persona ve solo sus propios datos en su propio navegador.

## Qué guarda

- **Estudiantes** (`Estudiantes`): código, nombres, apellidos, carrera, ciclo, correo, foto.
- **Eventos** (`Eventos`): nombre, tipo, fecha, hora, lugar, cupo, descripción, requisitos, reglamento.
- **Asistencias** (`Asistencias`): evento, código, nombre, fecha/hora del registro.

Las fotos de los carnets se guardan en una carpeta de Google Drive llamada
`CIBIOGEN Carnets` y se enlazan al Sheet.

## Pasos para activarlo (una sola vez)

1. Entra a <https://script.google.com> y crea un **proyecto nuevo**.
2. Crea un **Google Sheet** vacío. Haz clic en *Extensiones → Apps Script* para
   abrir el editor ligado a ese Sheet.
3. Pega el contenido de `Codigo.gs` en el editor, reemplazando lo que haya.
4. Cambia `ADMIN_TOKEN = 'CAMBIA_ESTE_TOKEN_LARGO'` por una contraseña larga y única.
5. **Implementar → Nueva implementación → Aplicación web**:
   - *Ejecutar como*: **Yo**
   - *Quién tiene acceso*: **Cualquier persona**
   - Autoriza los permisos (Sheets y Drive).
   - Copia la URL que termina en **`/exec`**.
6. Abre `js/cibiogen-api.js` y pega esa URL en `API_URL`:
   ```js
   const API_URL = 'https://script.google.com/macros/s/.../exec';
   ```
7. En el sitio, entra a `admin-eventos.html`, pulsa **Configurar token** y pega
   el mismo `ADMIN_TOKEN`. Eso habilita crear/eliminar eventos y ver la asistencia.
8. Listo: los carnets y asistencias ya se comparten entre dispositivos.

> Cada vez que cambies `Codigo.gs` debes crear una **nueva implementación**
> (o editar la existente) para que los cambios se publiquen.

## Seguridad

- Las acciones de administración (crear/eliminar eventos y listar asistencia)
  exigen el `ADMIN_TOKEN`.
- El registro de asistencia y los carnets son públicas (cualquiera con un código
  de 6 dígitos puede registrar su carnet), que es lo esperado para un carnet de
  estudiante. Si necesitas validar contra la nómina oficial de la UNSAAC, se puede
  añadir una hoja `Padron` y comprobarla en `guardarCarnet`.
