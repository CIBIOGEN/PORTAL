// js/cibiogen-api.js — cliente de datos para carnets y eventos.
// Funciona en 2 modos:
//   1) LOCAL (por defecto): guarda en localStorage, útil mientras no haya backend.
//   2) APPS SCRIPT: si API_URL tiene la /exec, guarda en Google Sheets compartido.
//
// Para activar el backend: pega abajo la URL /exec de tu Web App.
(() => {
    const API_URL = ''; // <-- pega aquí tu URL de Apps Script (termina en /exec)

    const KEYS = {
        eventos: 'cibiogen_eventos',
        asistencias: 'cibiogen_asistencias',
        carnets: 'cibiogen_carnets'
    };

    const isRemote = () => API_URL.indexOf('/exec') !== -1;

    function read(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) { return fallback; }
    }
    function write(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }
    function uid() {
        return 'ev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    async function rpc(action, payload) {
        const token = localStorage.getItem('cibiogen_admin_token') || '';
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(Object.assign({ action, token }, payload || {}))
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (data && data.ok === false) throw new Error(data.error || 'Error del servidor');
        return data;
    }

    // ---- Eventos ----
    async function listEventos() {
        if (isRemote()) {
            const data = await rpc('list_eventos');
            return data.eventos || [];
        }
        return read(KEYS.eventos, []);
    }

    async function crearEvento(ev) {
        const evento = Object.assign({
            id: uid(),
            nombre: '',
            tipo: 'Charla',
            fecha: '',
            hora: '',
            lugar: '',
            cupo: 0,
            descripcion: '',
            requisitos: '',
            reglamento: ''
        }, ev);
        if (!evento.id) evento.id = uid();

        if (isRemote()) {
            const data = await rpc('crear_evento', { evento });
            return data.evento || evento;
        }
        const eventos = read(KEYS.eventos, []);
        eventos.push(evento);
        write(KEYS.eventos, eventos);
        return evento;
    }

    async function eliminarEvento(id) {
        if (isRemote()) {
            await rpc('eliminar_evento', { id });
            return;
        }
        write(KEYS.eventos, read(KEYS.eventos, []).filter(e => e.id !== id));
        write(KEYS.asistencias, read(KEYS.asistencias, []).filter(a => a.eventoId !== id));
    }

    // ---- Carnets / estudiantes ----
    async function guardarCarnet(datos) {
        if (isRemote()) {
            const data = await rpc('guardar_carnet', { carnet: datos });
            return data.carnet || datos;
        }
        const map = read(KEYS.carnets, {});
        map[datos.codigo] = datos;
        write(KEYS.carnets, map);
        return datos;
    }

    async function buscarCarnet(codigo) {
        if (isRemote()) {
            const data = await rpc('buscar_carnet', { codigo });
            return data.carnet || null;
        }
        const map = read(KEYS.carnets, {});
        return map[codigo] || null;
    }

    // ---- Asistencia ----
    async function registrarAsistencia(eventoId, codigo) {
        if (isRemote()) {
            const data = await rpc('registrar_asistencia', { eventoId, codigo });
            return data.asistencia;
        }
        const carnets = read(KEYS.carnets, {});
        const alumno = carnets[codigo];
        if (!alumno) throw new Error('No existe un carnet con ese código. Regístralo primero.');

        const asistencias = read(KEYS.asistencias, []);
        const yaEsta = asistencias.some(a => a.eventoId === eventoId && a.codigo === codigo);
        if (yaEsta) throw new Error('Ya registraste tu asistencia a este evento.');

        const registro = {
            eventoId,
            codigo,
            nombre: `${alumno.nombres || ''} ${alumno.apellidos || ''}`.trim(),
            fechaHora: new Date().toISOString()
        };
        asistencias.push(registro);
        write(KEYS.asistencias, asistencias);
        return registro;
    }

    async function listarAsistencia(eventoId) {
        if (isRemote()) {
            const data = await rpc('listar_asistencia', { eventoId });
            return data.asistencias || [];
        }
        return read(KEYS.asistencias, []).filter(a => a.eventoId === eventoId);
    }

    function contarAsistencia(eventoId) {
        // Sólo para modo local (render rápido). En remoto se consulta aparte.
        return read(KEYS.asistencias, []).filter(a => a.eventoId === eventoId).length;
    }

    function misAsistencias(codigo) {
        return read(KEYS.asistencias, []).filter(a => a.codigo === codigo);
    }

    window.CIBIOGEN_API = {
        isRemote,
        listEventos,
        crearEvento,
        eliminarEvento,
        guardarCarnet,
        buscarCarnet,
        registrarAsistencia,
        listarAsistencia,
        contarAsistencia,
        misAsistencias
    };
})();
