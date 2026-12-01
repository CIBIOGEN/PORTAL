// js/admin-eventos.js — crear eventos y ver/exportar asistencia
(() => {
    const API = window.CIBIOGEN_API;
    const form = document.getElementById('evento-form');
    const listBox = document.getElementById('admin-eventos');
    const noticeBox = document.getElementById('panel-notice');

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

    function render() {
        if (eventos.length === 0) {
            listBox.innerHTML = '<p class="notice">Todavía no hay eventos. Crea el primero arriba.</p>';
            return;
        }
        listBox.innerHTML = eventos.map(ev => `
            <div class="panel admin-evento">
                <div class="evento-foot evento-foot--top">
                    <div>
                        <span class="badge">${esc(ev.tipo || 'Evento')}</span>
                        <h3 class="admin-evento-title">${esc(ev.nombre)}</h3>
                        <div class="evento-meta">
                            <span>${esc(ev.fecha || 'Sin fecha')}${ev.hora ? ' · ' + esc(ev.hora) : ''}${ev.lugar ? ' · ' + esc(ev.lugar) : ''}</span>
                        </div>
                    </div>
                    <div class="plat-actions plat-actions--tight">
                        <button class="btn btn-ghost" data-ver="${esc(ev.id)}">Ver asistencia</button>
                        <button class="btn btn-danger" data-del="${esc(ev.id)}">Eliminar</button>
                    </div>
                </div>
                <div id="asist-${esc(ev.id)}"></div>
            </div>`).join('');

        listBox.querySelectorAll('[data-ver]').forEach(b => {
            b.addEventListener('click', () => verAsistencia(b.dataset.ver));
        });
        listBox.querySelectorAll('[data-del]').forEach(b => {
            b.addEventListener('click', async () => {
                if (!confirm('¿Eliminar este evento y su asistencia?')) return;
                await API.eliminarEvento(b.dataset.del);
                await cargar();
                notice('Evento eliminado.', 'ok');
            });
        });
    }

    async function verAsistencia(id) {
        const cont = document.getElementById('asist-' + id);
        cont.innerHTML = '<p class="notice">Cargando asistencia…</p>';
        let lista = [];
        try {
            lista = await API.listarAsistencia(id);
        } catch (e) {
            cont.innerHTML = '<p class="notice notice--err">No se pudo cargar la asistencia.</p>';
            return;
        }
        if (!lista.length) {
            cont.innerHTML = '<p class="notice">Sin asistencias registradas.</p>';
            return;
        }
        cont.innerHTML = `
            <div class="tabla-wrap"><table class="tabla">
                <thead><tr><th>#</th><th>Código</th><th>Nombre</th><th>Fecha y hora</th></tr></thead>
                <tbody>
                    ${lista.map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.codigo)}</td><td>${esc(a.nombre)}</td><td>${esc(new Date(a.fechaHora).toLocaleString())}</td></tr>`).join('')}
                </tbody>
            </table></div>
            <div class="plat-actions"><button class="btn btn-ghost" data-csv="${esc(id)}">Exportar CSV</button></div>`;
        const btn = cont.querySelector('[data-csv]');
        if (btn) btn.addEventListener('click', () => exportarCSV(id, lista));
    }

    function exportarCSV(id, lista) {
        const ev = eventos.find(e => e.id === id);
        const head = 'codigo,nombre,fecha_hora\n';
        const rows = lista.map(a => `${a.codigo},"${(a.nombre || '').replace(/"/g, '""')}",${a.fechaHora}`).join('\n');
        const blob = new Blob([head + rows], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `asistencia_${(ev ? ev.nombre : id).replace(/\s+/g, '_')}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    async function cargar() {
        try {
            eventos = await API.listEventos();
        } catch (e) {
            eventos = [];
            notice('No se pudieron cargar los eventos (backend sin configurar).', 'warn');
        }
        render();
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nombre = document.getElementById('ev-nombre').value.trim();
        if (!nombre) { notice('Escribe el nombre del evento.', 'err'); return; }
        try {
            await API.crearEvento({
                nombre,
                tipo: document.getElementById('ev-tipo').value,
                fecha: document.getElementById('ev-fecha').value,
                hora: document.getElementById('ev-hora').value,
                lugar: document.getElementById('ev-lugar').value.trim(),
                cupo: Number(document.getElementById('ev-cupo').value) || 0,
                descripcion: document.getElementById('ev-descripcion').value.trim(),
                requisitos: document.getElementById('ev-requisitos').value.trim(),
                reglamento: document.getElementById('ev-reglamento').value.trim()
            });
            form.reset();
            await cargar();
            notice('Evento publicado.', 'ok');
        } catch (err) {
            notice(err.message || 'No se pudo crear el evento.', 'err');
        }
    });

    document.getElementById('btn-token').addEventListener('click', () => {
        const actual = localStorage.getItem('cibiogen_admin_token') || '';
        const t = prompt('Token de administrador (solo modo servidor):', actual);
        if (t === null) return;
        localStorage.setItem('cibiogen_admin_token', t.trim());
        notice('Token guardado.', 'ok');
    });

    cargar();
})();
