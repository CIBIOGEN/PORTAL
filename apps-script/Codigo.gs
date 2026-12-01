// ==========================================================
// CIBIOGEN — Backend de carnets y eventos (Google Apps Script)
// Sheets + Drive. Desplegar como Web App (acceso: cualquiera).
// Luego pega la URL /exec en js/cibiogen-api.js -> API_URL
// ==========================================================

const ADMIN_TOKEN = 'CAMBIA_ESTE_TOKEN_LARGO';

const SHEET_EVENTOS = 'Eventos';
const SHEET_ESTUDIANTES = 'Estudiantes';
const SHEET_ASISTENCIAS = 'Asistencias';
const DRIVE_FOLDER = 'CIBIOGEN Carnets';

const HEADERS = {
  [SHEET_EVENTOS]: ['id', 'nombre', 'tipo', 'fecha', 'hora', 'lugar', 'cupo', 'descripcion', 'requisitos', 'reglamento'],
  [SHEET_ESTUDIANTES]: ['codigo', 'nombres', 'apellidos', 'carrera', 'ciclo', 'email', 'foto'],
  [SHEET_ASISTENCIAS]: ['eventoId', 'codigo', 'nombre', 'fechaHora']
};

function doGet() {
  return json({ ok: true, msg: 'API CIBIOGEN activa' });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const action = body.action;

    switch (action) {
      case 'list_eventos': return json({ ok: true, eventos: listEventos() });
      case 'crear_evento': return json(crearEvento(body));
      case 'eliminar_evento': return json(eliminarEvento(body));
      case 'guardar_carnet': return json(guardarCarnet(body));
      case 'buscar_carnet': return json(buscarCarnet(body));
      case 'registrar_asistencia': return json(registrarAsistencia(body));
      case 'listar_asistencia': return json(listarAsistencia(body));
      default: return json({ ok: false, error: 'Acción desconocida: ' + action });
    }
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

// ---------- utilidades ----------
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function tokenOk(body) {
  return body && body.token === ADMIN_TOKEN;
}

function sheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(HEADERS[name]);
  }
  return sh;
}

function rowsToObjects(values) {
  if (values.length < 2) return [];
  const head = values[0];
  return values.slice(1).map(r => {
    const o = {};
    head.forEach((h, i) => { o[h] = r[i]; });
    return o;
  });
}

// ---------- eventos ----------
function listEventos() {
  return rowsToObjects(sheet(SHEET_EVENTOS).getDataRange().getValues());
}

function crearEvento(body) {
  if (!tokenOk(body)) return { ok: false, error: 'Token inválido' };
  const ev = body.evento || {};
  const sh = sheet(SHEET_EVENTOS);
  // evitar id duplicado
  const existentes = rowsToObjects(sh.getDataRange().getValues());
  if (existentes.some(x => String(x.id) === String(ev.id))) {
    return { ok: false, error: 'El ID ya existe' };
  }
  sh.appendRow(HEADERS[SHEET_EVENTOS].map(h => ev[h] != null ? ev[h] : ''));
  return { ok: true, evento: ev };
}

function eliminarEvento(body) {
  if (!tokenOk(body)) return { ok: false, error: 'Token inválido' };
  const sh = sheet(SHEET_EVENTOS);
  const values = sh.getDataRange().getValues();
  const idxId = HEADERS[SHEET_EVENTOS].indexOf('id');
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idxId]) === String(body.id)) {
      sh.deleteRow(i + 1);
      break;
    }
  }
  // borrar asistencias del evento
  const ash = sheet(SHEET_ASISTENCIAS);
  const av = ash.getDataRange().getValues();
  const aIdx = HEADERS[SHEET_ASISTENCIAS].indexOf('eventoId');
  for (let i = av.length - 1; i >= 1; i--) {
    if (String(av[i][aIdx]) === String(body.id)) ash.deleteRow(i + 1);
  }
  return { ok: true };
}

// ---------- carnets ----------
function guardarCarnet(body) {
  const c = body.carnet || {};
  if (!/^\d{6}$/.test(String(c.codigo || ''))) {
    return { ok: false, error: 'Código inválido (6 dígitos)' };
  }

  // Guardar foto en Drive si viene como dataURL
  if (c.foto && String(c.foto).indexOf('data:image') === 0) {
    try {
      c.foto = subirFoto(c.codigo, c.foto);
    } catch (e) {
      // si falla, no bloqueamos el guardado
      c.foto = '';
    }
  }

  const sh = sheet(SHEET_ESTUDIANTES);
  const values = sh.getDataRange().getValues();
  const idxCod = HEADERS[SHEET_ESTUDIANTES].indexOf('codigo');
  const row = HEADERS[SHEET_ESTUDIANTES].map(h => c[h] != null ? c[h] : '');
  let encontrado = -1;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idxCod]) === String(c.codigo)) { encontrado = i; break; }
  }
  if (encontrado > 0) {
    sh.getRange(encontrado + 1, 1, 1, row.length).setValues([row]);
  } else {
    sh.appendRow(row);
  }
  return { ok: true, carnet: c };
}

function buscarCarnet(body) {
  const values = sheet(SHEET_ESTUDIANTES).getDataRange().getValues();
  const idxCod = HEADERS[SHEET_ESTUDIANTES].indexOf('codigo');
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idxCod]) === String(body.codigo)) {
      const o = {};
      HEADERS[SHEET_ESTUDIANTES].forEach((h, j) => { o[h] = values[i][j]; });
      return { ok: true, carnet: o };
    }
  }
  return { ok: true, carnet: null };
}

function subirFoto(codigo, dataUrl) {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.*)$/);
  if (!match) return '';
  const mime = match[1];
  const bytes = Utilities.base64Decode(match[2]);
  const ext = mime.split('/')[1];
  const blob = Utilities.newBlob(bytes, mime, 'carnet_' + codigo + '.' + ext);

  let folder;
  const it = DriveApp.getFoldersByName(DRIVE_FOLDER);
  folder = it.hasNext() ? it.next() : DriveApp.createFolder(DRIVE_FOLDER);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w400';
}

// ---------- asistencia ----------
function registrarAsistencia(body) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const eventoId = body.eventoId;
    const codigo = String(body.codigo || '');
    if (!/^\d{6}$/.test(codigo)) return { ok: false, error: 'Código inválido' };

    // estudiante debe existir
    const est = buscarCarnet({ codigo }).carnet;
    if (!est) return { ok: false, error: 'No existe un carnet con ese código. Regístralo primero.' };

    const ash = sheet(SHEET_ASISTENCIAS);
    const values = ash.getDataRange().getValues();
    const iEv = HEADERS[SHEET_ASISTENCIAS].indexOf('eventoId');
    const iCod = HEADERS[SHEET_ASISTENCIAS].indexOf('codigo');

    let count = 0;
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][iEv]) === String(eventoId)) count++;
      if (String(values[i][iEv]) === String(eventoId) && String(values[i][iCod]) === codigo) {
        return { ok: false, error: 'Ya registraste tu asistencia a este evento.' };
      }
    }

    // cupo (si > 0)
    const ev = listEventos().find(e => String(e.id) === String(eventoId));
    if (ev && Number(ev.cupo) > 0 && count >= Number(ev.cupo)) {
      return { ok: false, error: 'El evento alcanzó su cupo máximo.' };
    }

    const nombre = (est.nombres + ' ' + est.apellidos).trim();
    const registro = { eventoId, codigo, nombre, fechaHora: new Date().toISOString() };
    ash.appendRow(HEADERS[SHEET_ASISTENCIAS].map(h => registro[h]));
    return { ok: true, asistencia: registro };
  } finally {
    lock.releaseLock();
  }
}

function listarAsistencia(body) {
  if (!tokenOk(body)) return { ok: false, error: 'Token inválido' };
  const values = sheet(SHEET_ASISTENCIAS).getDataRange().getValues();
  const objs = rowsToObjects(values);
  return { ok: true, asistencias: objs.filter(a => String(a.eventoId) === String(body.eventoId)) };
}
