// js/eventos.js — lista de eventos y registro de asistencia
(() => {
    const API = window.CIBIOGEN_API;
    const grid = document.getElementById('eventos-grid');
    const vacio = document.getElementById('eventos-vacio');
    const select = document.getElementById('evento-select');
    const form = document.getElementById('asistencia-form');
    const noticeBox = document.getElementById('eventos-notice');
    const misBox = document.getElementById('mis-asistencias-lista');
    const LAST_CODE = 'cibiogen_ultimo_codigo';

    let eventos = [];

    function notice(msg, type) {
        if (!msg) { noticeBox.innerHTML = ''; return; }
        noticeBox.innerHTML = `<div class="notice notice--${type || 'info'}">${msg}</div>`;
    }
    function esc(s) {
        const d = document.createElement('div');
        d.textContent = s == null ? '' : String(s);
        return d.innerHTML;
    }
    function fechaTexto(ev) {
        const partes = [];
        if (ev.fecha) partes.push(ev.fecha);
        if (ev.hora) partes.push(ev.hora);
        return partes.join(' · ') || 'Fecha por confirmar';
    }

    function cardEvento(ev) {
        const reglamento = ev.reglamento
            ? `<a class="btn btn-ghost" href="${esc(ev.reglamento)}" target="_blank" rel="noopener">Reglamento</a>`
            : '';
        return `
            <article class="evento-card">
                <span class="badge">${esc(ev.tipo || 'Evento')}</span>
                <h3>${esc(ev.nombre || 'Evento sin título')}</h3>
                <div class="evento-meta">
                    <span>📅 <strong>${esc(fechaTexto(ev))}</strong></span>
                    ${ev.lugar ? `<span>📍 ${esc(ev.lugar)}</span>` : ''}
                    ${ev.requisitos ? `<span>📌 <strong>Requisitos:</strong> ${esc(ev.requisitos)}</span>` : ''}
                </div>
                ${ev.descripcion ? `<p class="evento-desc">${esc(ev.descripcion)}</p>` : ''}
                <div class="evento-foot">
                    <span class="cupo">${ev.cupo ? ('Cupo: ' + esc(ev.cupo)) : 'Cupo libre'}</span>
                    ${reglamento}
                </div>
            </article>`;
    }

    function renderEventos() {
        grid.innerHTML = eventos.map(cardEvento).join('');
        vacio.hidden = eventos.length > 0;

        select.innerHTML = '<option value="">Selecciona un evento…</option>' +
            eventos.map(ev => `<option value="${esc(ev.id)}">${esc(ev.nombre || 'Evento')}</option>`).join('');
    }

    function renderMisAsistencias() {
        const codigo = localStorage.getItem(LAST_CODE);
        if (!codigo) {
            misBox.innerHTML = '<p class="notice">Registra tu asistencia para verla aquí.</p>';
            return;
        }
        if (API.isRemote()) {
            // En remoto no hay un endpoint "mis asistencias"; se puede ampliar.
            misBox.innerHTML = '<p class="notice">Tus registros se guardan en el servidor. Consulta con el equipo del centro.</p>';
            return;
        }
        const mis = API.misAsistencias(codigo);
        if (mis.length === 0) {
            misBox.innerHTML = '<p class="notice">Aún no tienes asistencias registradas.</p>';
            return;
        }
        const porId = {};
        eventos.forEach(ev => { porId[ev.id] = ev; });
        misBox.innerHTML = `
            <div class="tabla-wrap"><table class="tabla">
                <thead><tr><th>Evento</th><th>Fecha de registro</th></tr></thead>
                <tbody>
                    ${mis.map(a => {
                        const ev = porId[a.eventoId];
                        return `<tr><td>${esc(ev ? ev.nombre : a.eventoId)}</td><td>${esc(new Date(a.fechaHora).toLocaleString())}</td></tr>`;
                    }).join('')}
                </tbody>
            </table></div>`;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const eventoId = select.value;
        const codigo = document.getElementById('asistencia-codigo').value.trim();
        if (!eventoId) { notice('Selecciona un evento.', 'err'); return; }
        if (!/^\d{6}$/.test(codigo)) { notice('El código debe tener 6 dígitos.', 'err'); return; }

        try {
            await API.registrarAsistencia(eventoId, codigo);
            localStorage.setItem(LAST_CODE, codigo);
            notice('Asistencia registrada correctamente. ✅', 'ok');
            renderMisAsistencias();
        } catch (err) {
            notice(err.message || 'No se pudo registrar la asistencia.', 'err');
        }
    });

    (async () => {
        try {
            eventos = await API.listEventos();
        } catch (err) {
            eventos = [];
            notice('No se pudieron cargar los eventos (¿backend sin configurar?).', 'warn');
        }
        renderEventos();
        renderMisAsistencias();
        const codigo = localStorage.getItem(LAST_CODE);
        if (codigo) document.getElementById('asistencia-codigo').value = codigo;
    })();
})();
