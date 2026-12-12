'use strict';
const KEY = 'agenda_pedidos_v1';
const ESTADOS = ['pendiente', 'en proceso', 'listo', 'entregado'];
const ETQ = { 'pendiente': 'Pendiente', 'en proceso': 'En proceso', 'listo': 'Listo', 'entregado': 'Entregado' };
const MAX_FOTOS = 4;
const VERSION = 10;
const $ = id => document.getElementById(id);
const app = $('app'), barra = $('barra'), modal = $('modal');

const P = {
  tel: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  plus: 'M12 5v14M5 12h14', back: 'M19 12H5M12 19l-7-7 7-7', search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  check: 'M20 6L9 17l-5-5', edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  money: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6', next: 'M5 12h14M12 5l7 7-7 7',
  down: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3', up: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  undo: 'M3 7v6h6M3 13a9 9 0 1 0 3-7', menu: 'M4 6h16M4 12h16M4 18h16',
  cal: 'M3 5h18v16H3zM3 10h18M8 2v6M16 2v6', chat: 'M21 12a8 8 0 0 1-11.7 7L3 21l2-5.5A8 8 0 1 1 21 12z',
  cam: 'M3 8h4l2-3h6l2 3h4v12H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  left: 'M15 18l-6-6 6-6', right: 'M9 18l6-6-6-6', globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20'
};
const ic = n => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[n] + '"/></svg>';
const gato = (cara) => cara ? '<img class="gato cara" src="img/gatita-cara.png" alt="" aria-hidden="true">' : '<img class="gato" src="img/gatita.png" alt="" aria-hidden="true">';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const slug = s => s.replace(' ', '-');

/* ---------- Datos ---------- */
function migrar(p) {
  if (!Array.isArray(p.pagos)) {
    const a = Number(p.adelanto) || 0;
    p.pagos = p.pagado ? [{ f: p.pedido || hoyISO(), m: Math.max(Number(p.total) || 0, a) }] : (a > 0 ? [{ f: p.pedido || hoyISO(), m: a }] : []);
  }
  if (!Array.isArray(p.fotos)) p.fotos = [];
  return p;
}
let pedidos = [];
try { pedidos = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { pedidos = []; }
pedidos.forEach(migrar);
let filtro = 'activos', busca = '';
let calMes = null, calSel = null, resMes = null;

function guardar() {
  try { localStorage.setItem(KEY, JSON.stringify(pedidos)); return true; }
  catch (e) { avisar('No hay espacio para guardar. Quite alguna foto o borre pedidos viejos.', [{ t: 'Entendido' }]); return false; }
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function isoDe(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function hoyISO() { return isoDe(new Date()); }
function aFecha(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
function dias(iso) { if (!iso) return null; const [y, m, d] = iso.split('-').map(Number); const [y0, m0, d0] = hoyISO().split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y0, m0 - 1, d0)) / 864e5); }
function fecha(iso) { return iso ? aFecha(iso).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Sin fecha'; }
function fcorta(iso) { return iso ? aFecha(iso).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Sin fecha'; }
function plata(n) { return '$ ' + (Number(n) || 0).toLocaleString('es', { maximumFractionDigits: 2 }); }
function pagado(p) { return p.pagos.reduce((s, x) => s + (Number(x.m) || 0), 0); }
function saldo(p) { return Math.max(0, (Number(p.total) || 0) - pagado(p)); }
function activo(p) { return p.estado !== 'entregado'; }
function cuando(p) {
  const d = dias(p.entrega);
  if (d === null) return { c: 'ok', t: 'Sin fecha de entrega' };
  if (!activo(p)) return { c: 'ok', t: fcorta(p.entrega) };
  if (d < 0) return { c: 'atrasado', t: '¡Atrasado ' + (-d) + (d === -1 ? ' día!' : ' días!'), e: 'rojo' };
  if (d === 0) return { c: 'hoy', t: '¡Es HOY!', e: 'naranja' };
  if (d === 1) return { c: 'hoy', t: 'Mañana', e: 'naranja' };
  if (d <= 3) return { c: 'pronto', t: 'En ' + d + ' días' };
  return { c: 'ok', t: 'En ' + d + ' días' };
}
function ordenar(a, b) { return (a.entrega || '9999').localeCompare(b.entrega || '9999'); }

/* ---------- Ventanas ---------- */
/* Botón "Atrás" del dispositivo: cada pantalla interna y cada ventana usan una entrada del historial */
let hondo = false, mPush = false, ignorar = 0, luego = null;
if (history.state) history.replaceState(null, '');
function enSub() { if (!hondo) { history.pushState({ s: 1 }, ''); hondo = true; } }
function enRaiz() { if (hondo) { hondo = false; ignorar++; history.back(); } }
function cerrarModal(fn) {
  modal.hidden = true;
  if (mPush) { mPush = false; luego = fn || null; ignorar++; history.back(); } else if (fn) fn();
}
window.addEventListener('popstate', () => {
  if (ignorar > 0) { ignorar--; const f = luego; luego = null; if (f) f(); return; }
  if (!modal.hidden) { modal.hidden = true; mPush = false; return; }
  if (hondo) { hondo = false; const a = $('atras'); if (a) a.click(); else lista(); }
});
function ventana(html, botones) { // botones: [{t, cls, fn}]
  modal.hidden = false;
  modal.innerHTML = '<div class="m">' + html + botones.map((b, i) => '<button class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + b.t + '</button>').join('') + '</div>';
  if (!mPush) { history.pushState({ m: 1 }, ''); mPush = true; }
  modal.querySelectorAll('button').forEach(bt => bt.onclick = () => cerrarModal(botones[bt.dataset.i].fn));
}
function avisar(texto, botones) { ventana(gato(1) + '<p>' + texto + '</p>', botones); }

/* ---------- Tarjeta de pedido ---------- */
function tarjeta(p) {
  const w = cuando(p);
  const bien = p.total > 0 && saldo(p) === 0;
  return '<button class="tarjeta ' + w.c + '" data-id="' + p.id + '"><span class="ini">' + esc(p.nombre.trim().charAt(0).toUpperCase()) + '</span><span><span class="n">' + esc(p.nombre) + '</span><br>' + esc(p.trabajo) +
    '<br><span class="etq ' + (w.e || '') + '">' + w.t + '</span> <span class="etq e-' + slug(p.estado) + '">' + ETQ[p.estado] + '</span>' +
    '<br>' + (saldo(p) ? '<b class="err">Debe ' + plata(saldo(p)) + '</b>' : bien ? '<b class="pagado">✔ Pagado</b>' : '<b>Sin total anotado</b>') + '</span></button>';
}
function enlazar(ret) { app.querySelectorAll('[data-id]').forEach(b => b.onclick = () => detalle(b.dataset.id, ret)); }

/* ---------- Lista principal ---------- */
function lista() {
  enRaiz();
  barra.innerHTML = gato(1) + '<h1>Mis pedidos</h1><button id="mas">' + ic('menu') + 'Más</button>';
  const act = pedidos.filter(activo);
  const prox = act.filter(p => { const d = dias(p.entrega); return d !== null && d <= 7; }).length;
  const atras = act.filter(p => { const d = dias(p.entrega); return d !== null && d < 0; }).length;
  const deben = pedidos.reduce((s, p) => s + saldo(p), 0);
  const v = pedidos.filter(p => {
    if (filtro === 'activos' ? !activo(p) : filtro !== 'todos' && p.estado !== filtro) return false;
    const q = busca.trim().toLowerCase();
    return !q || (p.nombre + ' ' + p.telefono + ' ' + p.trabajo).toLowerCase().includes(q);
  }).sort(ordenar);
  const F = [['activos', 'Por entregar'], ['pendiente', 'Pendientes'], ['en proceso', 'En proceso'], ['listo', 'Listos'], ['entregado', 'Entregados'], ['todos', 'Todos']];
  app.innerHTML =
    '<div class="resumen">' +
    '<div class="caja ' + (atras ? 'rojo' : '') + '"><small>Entregas en 7 días</small><b>' + prox + '</b>' + (atras ? '<small class="err">' + atras + ' atrasado(s)</small>' : '') + '</div>' +
    '<div class="caja ' + (deben ? 'rojo' : '') + '"><small>Me deben</small><b>' + plata(deben) + '</b></div></div>' +
    '<button class="btn gris chico" id="vcal">' + ic('cal') + 'Ver calendario de entregas</button>' +
    '<div class="buscar">' + ic('search') + '<input id="q" type="search" placeholder="Buscar cliente o trabajo" value="' + esc(busca) + '"></div>' +
    '<div class="filtros">' + F.map(f => '<button data-f="' + f[0] + '" class="' + (filtro === f[0] ? 'on' : '') + '">' + f[1] + '</button>').join('') + '</div>' +
    (v.length ? v.map(tarjeta).join('') : '<div class="vacio">' + (pedidos.length ? 'No hay pedidos con ese filtro.' : gato() + '<br>¡Hola! Todavía no hay pedidos.<br>Toque el botón de abajo para anotar el primero.') + '</div>') +
    '<input type="file" id="arch" accept=".json,application/json" hidden>' +
    '<div class="fijo"><button class="btn" id="nuevo">' + ic('plus') + 'Nuevo pedido</button></div>';
  const q = $('q');
  q.oninput = () => { busca = q.value; const pos = q.selectionStart; lista(); const n = $('q'); n.focus(); n.setSelectionRange(pos, pos); };
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtro = b.dataset.f; lista(); });
  enlazar(lista);
  $('nuevo').onclick = () => formulario();
  $('vcal').onclick = () => calendario();
  $('mas').onclick = menuMas;
  $('arch').onchange = importar;
  window.scrollTo(0, 0);
}

function menuMas() {
  ventana(gato(1) + '<p>Más opciones<br><small>Versión ' + VERSION + '</small></p>', [
    { t: ic('cal') + 'Calendario de entregas', cls: 'chico', fn: () => calendario() },
    { t: ic('chart') + 'Resumen del mes', cls: 'chico', fn: () => resumen() },
    { t: ic('down') + 'Guardar copia de respaldo', cls: 'gris chico', fn: exportar },
    { t: ic('up') + 'Recuperar copia de respaldo', cls: 'gris chico', fn: () => $('arch').click() },
    { t: ic('globe') + 'Código de país (WhatsApp)', cls: 'gris chico', fn: () => pedirPais(null) },
    { t: 'Cerrar', cls: 'gris chico' }]);
}

/* ---------- Saludo del día ---------- */
function saludoDelDia() {
  if (!pedidos.length) return;
  const hoy = hoyISO();
  if (localStorage.getItem('ultimo_saludo') === hoy) return;
  localStorage.setItem('ultimo_saludo', hoy);
  const h = new Date().getHours();
  const hola = h < 12 ? '¡Buenos días!' : h < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
  const act = pedidos.filter(activo);
  const n = f => act.filter(p => p.entrega && f(dias(p.entrega))).length;
  const atras = n(d => d < 0), hoyN = n(d => d === 0), man = n(d => d === 1);
  const L = [];
  if (atras) L.push('<b class="err">Hay ' + atras + (atras === 1 ? ' pedido atrasado' : ' pedidos atrasados') + '.</b>');
  if (hoyN) L.push('Hoy entrega <b>' + hoyN + (hoyN === 1 ? ' trabajo' : ' trabajos') + '</b>.');
  if (man) L.push('Mañana entrega <b>' + man + (man === 1 ? ' trabajo' : ' trabajos') + '</b>.');
  if (!L.length) L.push('Hoy no tiene entregas. ¡Día tranquilo!');
  ventana(gato(1) + '<p><b>' + hola + '</b></p><p>' + L.join('<br>') + '</p>', [{ t: 'Entendido' }]);
}

/* ---------- Formulario ---------- */
function formulario(id, ret) {
  enSub();
  ret = ret || lista;
  const p = pedidos.find(x => x.id === id) || { nombre: '', telefono: '', trabajo: '', notas: '', pedido: hoyISO(), entrega: '', total: '', estado: 'pendiente', pagos: [], fotos: [] };
  barra.innerHTML = '<button id="atras">' + ic('back') + 'Volver</button><h1>' + (id ? 'Editar pedido' : 'Nuevo pedido') + '</h1>';
  app.innerHTML =
    '<div class="bloque"><h2>1. ¿Quién lo pidió?</h2><label for="f-nombre">Nombre del cliente</label><input id="f-nombre" value="' + esc(p.nombre) + '" autocomplete="off">' +
    '<label for="f-tel">Teléfono</label><input id="f-tel" type="tel" inputmode="tel" value="' + esc(p.telefono) + '"></div>' +
    '<div class="bloque"><h2>2. ¿Qué trabajo es?</h2><label for="f-trabajo">Descripción del trabajo</label><input id="f-trabajo" value="' + esc(p.trabajo) + '">' +
    '<label for="f-notas">Detalles (medidas, colores, dirección…)</label><textarea id="f-notas">' + esc(p.notas) + '</textarea></div>' +
    '<div class="bloque"><h2>3. Fechas</h2><label for="f-pedido">Día que lo encargaron</label><input id="f-pedido" type="date" value="' + esc(p.pedido) + '">' +
    '<label for="f-entrega">Día de entrega</label><input id="f-entrega" type="date" value="' + esc(p.entrega) + '"></div>' +
    '<div class="bloque"><h2>4. Dinero</h2><label for="f-total">Total del trabajo ($)</label><input id="f-total" type="number" inputmode="decimal" min="0" value="' + esc(p.total) + '">' +
    (id ? '<p>Pagado hasta ahora: <b>' + plata(pagado(p)) + '</b><br><small>Los pagos se anotan en la pantalla del pedido.</small></p>'
        : '<label for="f-adel">Adelanto recibido ($)</label><input id="f-adel" type="number" inputmode="decimal" min="0" value="">') +
    '<div class="fila"><span>Falta cobrar:</span><b class="saldo" id="f-saldo"></b></div></div>' +
    '<p class="err" id="err"></p>' +
    '<div class="fijo"><button class="btn" id="guardar">' + ic('check') + 'Guardar pedido</button></div>';
  const calc = () => { const ad = id ? pagado(p) : (parseFloat($('f-adel').value) || 0); $('f-saldo').textContent = plata(Math.max(0, (parseFloat($('f-total').value) || 0) - ad)); };
  $('f-total').oninput = calc; if (!id) $('f-adel').oninput = calc; calc();
  $('atras').onclick = () => id ? detalle(id, ret) : ret();
  $('guardar').onclick = () => {
    const nombre = $('f-nombre').value.trim(), trabajo = $('f-trabajo').value.trim();
    if (!nombre) { $('err').textContent = 'Falta el nombre del cliente.'; $('f-nombre').focus(); return; }
    if (!trabajo) { $('err').textContent = 'Falta describir el trabajo.'; $('f-trabajo').focus(); return; }
    const total = Math.max(0, parseFloat($('f-total').value) || 0);
    Object.assign(p, { nombre, telefono: $('f-tel').value.trim(), trabajo, notas: $('f-notas').value.trim(), pedido: $('f-pedido').value, entrega: $('f-entrega').value, total });
    if (!id) {
      const ad = Math.max(0, parseFloat($('f-adel').value) || 0);
      p.id = String(Date.now()); p.pagos = ad > 0 ? [{ f: hoyISO(), m: ad }] : [];
      pedidos.push(p);
    }
    if (guardar()) detalle(p.id, ret);
  };
  window.scrollTo(0, 0);
}

/* ---------- Detalle ---------- */
function detalle(id, ret) {
  ret = ret || lista;
  const p = pedidos.find(x => x.id === id);
  if (!p) return ret();
  enSub();
  const w = cuando(p), tel = (p.telefono || '').replace(/[^\d+]/g, '');
  const bien = p.total > 0 && saldo(p) === 0;
  barra.innerHTML = '<button id="atras">' + ic('back') + 'Volver</button><h1>Pedido</h1>';
  app.innerHTML =
    '<div class="bloque"><h2 style="font-size:26px">' + esc(p.nombre) + '</h2><p>' + esc(p.trabajo) + '</p>' +
    '<span class="etq ' + (w.e || '') + '">' + w.t + '</span> <span class="etq e-' + slug(p.estado) + '">' + ETQ[p.estado] + '</span>' +
    '<div class="pasos">' + ESTADOS.map((e, i) => '<div class="' + (i <= ESTADOS.indexOf(p.estado) ? 'hecho' : '') + '">' + ETQ[e] + '</div>').join('') + '</div></div>' +
    (tel ? '<a class="btn azul" href="tel:' + tel + '">' + ic('tel') + 'Llamar a ' + esc(p.telefono) + '</a>' +
      '<button class="btn wa" id="wa">' + ic('chat') + 'Escribir por WhatsApp</button>' : '<p class="err">Este cliente no tiene teléfono.</p>') +
    '<div class="bloque">' +
    '<div class="fila"><span>Lo encargaron</span><b>' + fcorta(p.pedido) + '</b></div>' +
    '<div class="fila"><span>Entrega</span><b>' + fecha(p.entrega) + '</b></div>' +
    '<div class="fila"><span>Total</span><b>' + plata(p.total) + '</b></div>' +
    '<div class="fila"><span>Pagado</span><b>' + plata(pagado(p)) + '</b></div>' +
    '<div class="fila"><span>Falta cobrar</span>' + (saldo(p) ? '<b class="saldo">' + plata(saldo(p)) + '</b>' : bien ? '<b class="saldo pagado">✔ Pagado</b>' : '<b>—</b>') + '</div></div>' +
    '<div class="bloque"><h2>Pagos recibidos</h2>' +
    (p.pagos.length ? p.pagos.map((x, i) => '<div class="fila"><span>' + fcorta(x.f) + '</span><b>' + plata(x.m) + '</b><button class="mini" data-q="' + i + '">Quitar</button></div>').join('') : '<p>Todavía no hay pagos.</p>') +
    '<button class="btn chico" id="abono">' + ic('plus') + 'Anotar un pago</button></div>' +
    (p.notas ? '<div class="bloque"><h2>Detalles</h2><p style="white-space:pre-wrap">' + esc(p.notas) + '</p></div>' : '') +
    '<div class="bloque"><h2>Fotos</h2>' +
    (p.fotos.length ? '<div class="fotos">' + p.fotos.map((f, i) => '<button class="foto" data-fo="' + i + '"><img src="' + f + '" alt="Foto ' + (i + 1) + ' del trabajo"></button>').join('') + '</div>' : '<p>Todavía no hay fotos.</p>') +
    (p.fotos.length < MAX_FOTOS ? '<button class="btn gris chico" id="foto">' + ic('cam') + 'Agregar foto</button><input type="file" id="fin" accept="image/*" hidden>' : '<p><small>Máximo ' + MAX_FOTOS + ' fotos por pedido.</small></p>') + '</div>' +
    (saldo(p) ? '<button class="btn" id="pagar">' + ic('money') + 'Marcar como pagado</button>' : '') +
    (p.estado !== 'entregado' ? '<button class="btn naranja" id="estado">' + ic('next') + 'Pasar a: ' + ETQ[ESTADOS[ESTADOS.indexOf(p.estado) + 1]] + '</button>' : '<button class="btn gris" id="reabrir">' + ic('undo') + 'Volver a "Listo"</button>') +
    '<button class="btn gris" id="editar">' + ic('edit') + 'Editar pedido</button>' +
    '<button class="btn rojo" id="borrar">' + ic('trash') + 'Borrar pedido</button>';
  const otra = () => detalle(id, ret);
  $('atras').onclick = ret;
  const wa = $('wa'); if (wa) wa.onclick = () => whatsapp(p);
  $('abono').onclick = () => pedirPago(p, otra);
  app.querySelectorAll('[data-q]').forEach(b => b.onclick = () => avisar('¿Quitar este pago de ' + plata(p.pagos[b.dataset.q].m) + '?', [
    { t: 'Sí, quitar', cls: 'rojo', fn: () => { p.pagos.splice(b.dataset.q, 1); guardar(); otra(); } }, { t: 'No', cls: 'gris' }]));
  const pagar = $('pagar'), est = $('estado'), reab = $('reabrir');
  if (pagar) pagar.onclick = () => avisar('¿Marcar como PAGADO por completo? Se anotará un pago de ' + plata(saldo(p)) + '.', [
    { t: 'Sí, ya pagó', fn: () => { p.pagos.push({ f: hoyISO(), m: saldo(p) }); guardar(); otra(); } }, { t: 'No', cls: 'gris' }]);
  if (est) est.onclick = () => { p.estado = ESTADOS[ESTADOS.indexOf(p.estado) + 1]; guardar(); otra(); };
  if (reab) reab.onclick = () => { p.estado = 'listo'; guardar(); otra(); };
  $('editar').onclick = () => formulario(id, ret);
  $('borrar').onclick = () => avisar('¿Seguro que quiere BORRAR el pedido de <b>' + esc(p.nombre) + '</b>? No se puede deshacer.', [
    { t: 'Sí, borrar', cls: 'rojo', fn: () => { pedidos = pedidos.filter(x => x.id !== id); guardar(); ret(); } }, { t: 'No, conservar', cls: 'gris' }]);
  const fb = $('foto'); if (fb) { fb.onclick = () => $('fin').click(); $('fin').onchange = e => agregarFoto(p, e.target.files[0], otra); }
  app.querySelectorAll('[data-fo]').forEach(b => b.onclick = () => verFoto(p, +b.dataset.fo, otra));
  window.scrollTo(0, 0);
}

/* ---------- Pagos ---------- */
function pedirPago(p, volver) {
  ventana(gato(1) + '<p>¿Cuánto pagó el cliente?</p><input id="mp" type="number" inputmode="decimal" min="0" placeholder="Monto en $"><p><small>Falta cobrar: ' + plata(saldo(p)) + '</small></p>', [
    { t: ic('check') + 'Guardar pago', fn: () => {
      const m = parseFloat($('mp').value);
      if (!(m > 0)) return pedirPago(p, volver);
      p.pagos.push({ f: hoyISO(), m }); guardar(); volver();
    } }, { t: 'Cancelar', cls: 'gris' }]);
  setTimeout(() => { const i = $('mp'); if (i) i.focus(); }, 50);
}

/* ---------- Fotos ---------- */
function agregarFoto(p, file, volver) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      p.fotos.push(c.toDataURL('image/jpeg', 0.7));
      if (!guardar()) p.fotos.pop();
      volver();
    };
    img.onerror = () => avisar('No se pudo abrir esa foto.', [{ t: 'Entendido' }]);
    img.src = r.result;
  };
  r.readAsDataURL(file);
}
function verFoto(p, i, volver) {
  ventana('<img class="grande" src="' + p.fotos[i] + '" alt="Foto del trabajo">', [
    { t: 'Cerrar' },
    { t: ic('trash') + 'Quitar esta foto', cls: 'rojo chico', fn: () => avisar('¿Quitar esta foto?', [
      { t: 'Sí, quitar', cls: 'rojo', fn: () => { p.fotos.splice(i, 1); guardar(); volver(); } }, { t: 'No', cls: 'gris' }]) }]);
}

/* ---------- WhatsApp ---------- */
function pedirPais(luego) {
  ventana(gato(1) + '<p>Para escribir por WhatsApp necesito el <b>código de su país</b>.</p><p><small>Ejemplos: México 52, Colombia 57, Perú 51, Argentina 54, Chile 56, Ecuador 593, Venezuela 58, Guatemala 502, EE. UU. 1</small></p><input id="pais" type="tel" inputmode="numeric" placeholder="Ej: 52" value="' + esc(localStorage.getItem('cfg_pais') || '52') + '">', [
    { t: ic('check') + 'Guardar', fn: () => {
      const v = $('pais').value.replace(/\D/g, '');
      if (!v) return pedirPais(luego);
      localStorage.setItem('cfg_pais', v); if (luego) luego();
    } }, { t: 'Cancelar', cls: 'gris' }]);
}
function whatsapp(p) {
  let n = (p.telefono || '').trim();
  const digs = n.replace(/\D/g, '');
  let num = digs;
  if (!n.startsWith('+') && digs.length < 11) {
    const pais = localStorage.getItem('cfg_pais') || '52';
    num = pais + digs.replace(/^0+/, '');
  }
  const nom = p.nombre.trim().split(' ')[0];
  let t = 'Hola ' + nom + ', ';
  t += p.estado === 'listo' ? 'su pedido (' + p.trabajo + ') ya está listo para recoger.' : p.estado === 'entregado' ? 'le escribo por su pedido (' + p.trabajo + ').' : 'le escribo por su pedido (' + p.trabajo + ')' + (p.entrega ? '. La entrega es el ' + fecha(p.entrega) : '') + '.';
  if (saldo(p)) t += ' Falta por pagar ' + plata(saldo(p)) + '.';
  t += ' ¡Gracias!';
  window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(t), '_blank');
}

/* ---------- Calendario ---------- */
function calendario() {
  enSub();
  const hoy = new Date();
  if (!calMes) calMes = { y: hoy.getFullYear(), m: hoy.getMonth() };
  if (!calSel) calSel = hoyISO();
  barra.innerHTML = '<button id="atras">' + ic('back') + 'Volver</button><h1>Calendario</h1>';
  const { y, m } = calMes;
  const ini = (new Date(y, m, 1).getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate();
  const porDia = {};
  pedidos.forEach(p => { if (p.entrega) (porDia[p.entrega] = porDia[p.entrega] || []).push(p); });
  let celdas = '';
  for (let i = 0; i < ini; i++) celdas += '<div></div>';
  for (let d = 1; d <= nd; d++) {
    const iso = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    const ps = porDia[iso] || [];
    const dots = ps.slice(0, 3).map(p => { const dd = dias(iso); return '<i class="' + (!activo(p) ? 'g' : dd < 0 ? 'r' : dd === 0 ? 'o' : 'v') + '"></i>'; }).join('');
    celdas += '<button class="dia' + (iso === hoyISO() ? ' hoy' : '') + (iso === calSel ? ' sel' : '') + '" data-d="' + iso + '" aria-label="' + fecha(iso) + (ps.length ? ', ' + ps.length + ' entrega(s)' : '') + '">' + d + '<span class="pts">' + dots + '</span></button>';
  }
  const sel = (porDia[calSel] || []).sort(ordenar);
  app.innerHTML =
    '<div class="navmes"><button id="mprev" aria-label="Mes anterior">' + ic('left') + '</button><b>' + new Date(y, m, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' }) + '</b><button id="mnext" aria-label="Mes siguiente">' + ic('right') + '</button></div>' +
    '<div class="cal"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>' + celdas + '</div>' +
    '<p class="leyenda"><i class="r"></i> Atrasado <i class="o"></i> Hoy <i class="v"></i> Próximo <i class="g"></i> Entregado</p>' +
    '<h2 class="dtit">' + cap(fecha(calSel)) + '</h2>' +
    (sel.length ? sel.map(tarjeta).join('') : '<div class="vacio">No hay entregas este día.</div>') +
    '<div class="fijo"><button class="btn" id="nuevo">' + ic('plus') + 'Nuevo pedido</button></div>';
  $('atras').onclick = lista;
  $('nuevo').onclick = () => formulario(null, calendario);
  $('mprev').onclick = () => { calMes = { y: m === 0 ? y - 1 : y, m: (m + 11) % 12 }; calendario(); };
  $('mnext').onclick = () => { calMes = { y: m === 11 ? y + 1 : y, m: (m + 1) % 12 }; calendario(); };
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { calSel = b.dataset.d; calendario(); });
  enlazar(calendario);
  window.scrollTo(0, 0);
}

/* ---------- Resumen del mes ---------- */
function resumen() {
  enSub();
  const hoy = new Date();
  if (!resMes) resMes = { y: hoy.getFullYear(), m: hoy.getMonth() };
  const { y, m } = resMes, ym = y + '-' + String(m + 1).padStart(2, '0');
  barra.innerHTML = '<button id="atras">' + ic('back') + 'Volver</button><h1>Resumen</h1>';
  const cobrado = pedidos.reduce((s, p) => s + p.pagos.filter(x => (x.f || '').startsWith(ym)).reduce((a, x) => a + (Number(x.m) || 0), 0), 0);
  const entregados = pedidos.filter(p => p.estado === 'entregado' && (p.entrega || '').startsWith(ym)).length;
  const nuevos = pedidos.filter(p => (p.pedido || '').startsWith(ym)).length;
  const porEntregar = pedidos.filter(p => activo(p) && (p.entrega || '').startsWith(ym)).length;
  const deben = pedidos.reduce((s, p) => s + saldo(p), 0);
  app.innerHTML =
    '<div class="navmes"><button id="mprev" aria-label="Mes anterior">' + ic('left') + '</button><b>' + new Date(y, m, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' }) + '</b><button id="mnext" aria-label="Mes siguiente">' + ic('right') + '</button></div>' +
    '<div class="bloque">' +
    '<div class="fila"><span>Dinero cobrado este mes</span><b class="saldo pagado">' + plata(cobrado) + '</b></div>' +
    '<div class="fila"><span>Trabajos entregados</span><b>' + entregados + '</b></div>' +
    '<div class="fila"><span>Pedidos nuevos (encargados)</span><b>' + nuevos + '</b></div>' +
    '<div class="fila"><span>Aún por entregar este mes</span><b>' + porEntregar + '</b></div>' +
    '<div class="fila"><span>Me deben en total</span><b class="saldo">' + plata(deben) + '</b></div></div>' +
    '<p><small>"Dinero cobrado" suma los pagos y adelantos anotados en ese mes.</small></p>';
  $('atras').onclick = lista;
  $('mprev').onclick = () => { resMes = { y: m === 0 ? y - 1 : y, m: (m + 11) % 12 }; resumen(); };
  $('mnext').onclick = () => { resMes = { y: m === 11 ? y + 1 : y, m: (m + 1) % 12 }; resumen(); };
  window.scrollTo(0, 0);
}

/* ---------- Respaldo ---------- */
function exportar() {
  const blob = new Blob([JSON.stringify(pedidos, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'respaldo-pedidos-' + hoyISO() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
}
function importar(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!Array.isArray(d)) throw 0;
      avisar('Se encontraron ' + d.length + ' pedidos. Esto REEMPLAZA los pedidos actuales. ¿Continuar?', [
        { t: 'Sí, recuperar', fn: () => { pedidos = d.map(migrar); guardar(); lista(); } }, { t: 'No', cls: 'gris' }]);
    } catch (x) { avisar('Ese archivo no sirve como copia de respaldo.', [{ t: 'Entendido' }]); }
  };
  r.readAsText(f);
}

lista();
saludoDelDia();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
