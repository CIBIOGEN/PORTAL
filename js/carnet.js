// js/carnet.js — genera y muestra el carnet estudiantil con QR
(() => {
    const API = window.CIBIOGEN_API;
    const LS_KEY = 'cibiogen_carnet';
    const form = document.getElementById('carnet-form');
    if (!form) return;

    const el = {
        nombre: document.getElementById('carnet-nombre'),
        codigo: document.getElementById('carnet-codigo'),
        carrera: document.getElementById('carnet-carrera'),
        ciclo: document.getElementById('carnet-ciclo'),
        foto: document.getElementById('carnet-photo'),
        qr: document.getElementById('carnet-qr'),
        notice: document.getElementById('carnet-notice')
    };

    let qrInstance = null;

    function notice(msg, type) {
        if (!msg) { el.notice.innerHTML = ''; return; }
        el.notice.innerHTML = `<div class="notice notice--${type || 'info'}">${msg}</div>`;
    }

    function loadLocal() {
        try { return JSON.parse(localStorage.getItem(LS_KEY)); }
        catch (e) { return null; }
    }

    function fileToResizedDataURL(file, maxSize) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
                    const w = Math.round(img.width * scale);
                    const h = Math.round(img.height * scale);
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', 0.82));
                };
                img.onerror = reject;
                img.src = reader.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    function makeQR(text) {
        el.qr.innerHTML = '';
        if (typeof QRCode === 'undefined') {
            el.qr.textContent = '';
            return;
        }
        qrInstance = new QRCode(el.qr, {
            text: text,
            width: 116,
            height: 116,
            correctLevel: QRCode.CorrectLevel.M
        });
    }

    function render(c) {
        const nombre = `${c.nombres || ''} ${c.apellidos || ''}`.trim() || 'Nombre del estudiante';
        el.nombre.textContent = nombre;
        el.codigo.textContent = c.codigo || '000000';
        el.carrera.textContent = c.carrera || 'Carrera';
        el.ciclo.textContent = c.ciclo ? ('Ciclo ' + c.ciclo) : '';
        el.foto.src = c.foto || 'img/logo_cibiogen.png';

        const url = `${location.origin}${location.pathname.replace(/carnet\.html$/, '')}carnet.html?c=${encodeURIComponent(c.codigo || '')}`;
        makeQR(url);
    }

    function fillForm(c) {
        if (!c) return;
        document.getElementById('codigo').value = c.codigo || '';
        document.getElementById('nombres').value = c.nombres || '';
        document.getElementById('apellidos').value = c.apellidos || '';
        document.getElementById('carrera').value = c.carrera || '';
        document.getElementById('ciclo').value = c.ciclo || '';
        document.getElementById('email').value = c.email || '';
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const codigo = document.getElementById('codigo').value.trim();
        if (!/^\d{6}$/.test(codigo)) {
            notice('El código universitario debe tener 6 dígitos.', 'err');
            return;
        }
        const dados = {
            codigo,
            nombres: document.getElementById('nombres').value.trim(),
            apellidos: document.getElementById('apellidos').value.trim(),
            carrera: document.getElementById('carrera').value.trim(),
            ciclo: document.getElementById('ciclo').value.trim(),
            email: document.getElementById('email').value.trim(),
            foto: (loadLocal() && loadLocal().codigo === codigo) ? loadLocal().foto : ''
        };

        const fotoInput = document.getElementById('foto');
        if (fotoInput.files && fotoInput.files[0]) {
            try {
                dados.foto = await fileToResizedDataURL(fotoInput.files[0], 360);
            } catch (err) {
                notice('No se pudo procesar la foto.', 'err');
            }
        }

        localStorage.setItem(LS_KEY, JSON.stringify(dados));
        render(dados);

        // Guarda también en la API: en modo local crea el registro que usa
        // el registro de asistencia; en modo remoto sincroniza con Sheets.
        try {
            await API.guardarCarnet(dados);
            notice(API.isRemote() ? 'Carnet guardado y sincronizado.' : 'Carnet guardado en este dispositivo.', 'ok');
        } catch (err) {
            notice('Carnet guardado en este dispositivo. No se pudo sincronizar con el servidor.', 'warn');
        }
    });

    document.getElementById('btn-print').addEventListener('click', () => window.print());

    document.getElementById('btn-share').addEventListener('click', async () => {
        const c = loadLocal();
        if (!c) { notice('Primero guarda tu carnet.', 'warn'); return; }
        const url = `${location.origin}${location.pathname.replace(/carnet\.html$/, '')}carnet.html?c=${encodeURIComponent(c.codigo)}`;
        try {
            await navigator.clipboard.writeText(url);
            notice('Enlace del carnet copiado.', 'ok');
        } catch (err) {
            notice('Enlace: ' + url, 'info');
        }
    });

    // Carga inicial: ?c=CODIGO o el guardado local
    (async () => {
        const params = new URLSearchParams(location.search);
        const codigo = params.get('c');
        if (codigo) {
            let c = null;
            if (API && API.isRemote()) {
                try { c = await API.buscarCarnet(codigo); } catch (e) { c = null; }
            }
            if (!c) c = loadLocal();
            if (c) { fillForm(c); render(c); }
            return;
        }
        const local = loadLocal();
        if (local) { fillForm(local); render(local); }
        else { render({}); }
    })();
})();