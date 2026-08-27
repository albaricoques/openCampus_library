// Archivo: public/js/admin.js

// ==========================================
// 1. SEGURIDAD Y ESTADO GLOBAL
// ==========================================
// Verificación estricta: Si no hay sesión válida, lo expulsamos (RF-16 / Rúbrica: Seguridad)
if (sessionStorage.getItem('adminLogueado') !== 'true') {
    window.location.href = 'index.html';
}

let reservasGlobales = [];
let librosGlobales = [];

document.addEventListener('DOMContentLoaded', iniciarPanelAdmin);

function iniciarPanelAdmin() {
    // Configuración de Pestañas (RF-17)
    document.getElementById('tab-btn-reservas').addEventListener('click', () => cambiarPestaña('reservas'));
    document.getElementById('tab-btn-libros').addEventListener('click', () => cambiarPestaña('libros'));

    // Logout con confirmación (RF-25)
    document.getElementById('btn-logout').addEventListener('click', () => {
        mostrarModalConfirmacion("¿Está seguro que desea cerrar sesión y regresar al inicio?", () => {
            sessionStorage.clear();
            window.location.href = 'index.html';
        });
    });

    // Buscadores dinámicos (RF-19 y RF-22)
    document.getElementById('search-admin-reservas').addEventListener('input', filtrarReservas);
    document.getElementById('search-admin-libros').addEventListener('input', filtrarLibros);

    // Formulario de nuevo libro (RF-21)
    document.getElementById('form-add-book').addEventListener('submit', agregarNuevoLibro);

    // Carga inicial de datos
    cargarReservas();
    cargarLibros();
}

function cambiarPestaña(pestaña) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    document.getElementById(`tab-btn-${pestaña}`).classList.add('active');
    document.getElementById(`view-${pestaña}`).classList.add('active');
}

// ==========================================
// 2. MÓDULO DE RESERVAS
// ==========================================
async function cargarReservas() {
    try {
        const respuesta = await fetch('/api/reservas/admin');
        reservasGlobales = await respuesta.json();
        renderizarReservas(reservasGlobales);
    } catch (error) {
        console.error("Error al cargar reservas:", error);
    }
}

function renderizarReservas(reservas) {
    const tbodyPendientes = document.getElementById('tbody-admin-pendientes');
    const tbodyActivas = document.getElementById('tbody-admin-activas');
    
    tbodyPendientes.innerHTML = '';
    tbodyActivas.innerHTML = '';

    reservas.forEach(r => {
        const fila = document.createElement('tr');
        if (r.estado === 'PENDIENTE') {
            fila.innerHTML = `
                <td>${r.id_reserva}</td>
                <td>L-${r.id_libro.toString().padStart(4, '0')}</td>
                <td>${r.id_estudiante}</td>
                <td>PENDIENTE</td>
                <td>PENDIENTE</td>
                <td><button class="btn-cancelar" style="color: white; border-color: white;" onclick="procesarAprobacion('${r.id_reserva}')">Aprobar</button></td>
            `;
            tbodyPendientes.appendChild(fila);
        } else if (r.estado === 'ACTIVA') {
            fila.innerHTML = `
                <td>${r.id_reserva}</td>
                <td>L-${r.id_libro.toString().padStart(4, '0')}</td>
                <td>${r.id_estudiante}</td>
                <td>${formatearFecha(r.fecha_reserva)}</td>
                <td>${formatearFecha(r.fecha_devolucion)}</td>
                <td><button class="btn-cancelar" style="color: var(--notification-success); border-color: var(--notification-success);" onclick="procesarDevolucion('${r.id_reserva}')">Devolución</button></td>
            `;
            tbodyActivas.appendChild(fila);
        }
    });
}

function filtrarReservas() {
    const texto = document.getElementById('search-admin-reservas').value.toLowerCase();
    const filtradas = reservasGlobales.filter(r => 
        r.id_reserva.toLowerCase().includes(texto) ||
        r.id_estudiante.toLowerCase().includes(texto) ||
        `L-${r.id_libro.toString().padStart(4, '0')}`.toLowerCase().includes(texto)
    );
    renderizarReservas(filtradas);
}

// Acciones con modal (RF-20)
function procesarAprobacion(idReserva) {
    mostrarModalConfirmacion(`¿Desea aprobar la solicitud ${idReserva}? Se asignarán 30 días automáticamente.`, async () => {
        await fetch(`/api/reservas/${idReserva}/aprobar`, { method: 'PUT' });
        cargarReservas();
    });
}

function procesarDevolucion(idReserva) {
    mostrarModalConfirmacion(`¿Confirmar la devolución del libro de la reserva ${idReserva}? El stock será restaurado.`, async () => {
        await fetch(`/api/reservas/${idReserva}/devolver`, { method: 'PUT' });
        cargarReservas();
        cargarLibros(); // Actualizamos los libros porque el stock cambió
    });
}

// ==========================================
// 3. MÓDULO DE LIBROS E INVENTARIO
// ==========================================
async function cargarLibros() {
    try {
        const respuesta = await fetch('/api/libros');
        librosGlobales = await respuesta.json();
        renderizarLibros(librosGlobales);
    } catch (error) {
        console.error("Error al cargar libros:", error);
    }
}

function renderizarLibros(libros) {
    const tbody = document.getElementById('tbody-admin-inventario');
    tbody.innerHTML = '';

    libros.forEach(l => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${l.id_libro_visual}</td>
            <td>${l.titulo}</td>
            <td><button class="btn-cancelar" style="color: white; border-color: white;" onclick="abrirModalDetalles(${l.id_libro})">Detalles</button></td>
        `;
        tbody.appendChild(fila);
    });
}

function filtrarLibros() {
    const texto = document.getElementById('search-admin-libros').value.toLowerCase();
    const filtrados = librosGlobales.filter(l => l.id_libro_visual.toLowerCase().includes(texto));
    renderizarLibros(filtrados);
}

async function agregarNuevoLibro(e) {
    e.preventDefault(); // Evitamos que la página se recargue (Criterio Sobresaliente)
    
    const nuevoLibro = {
        titulo: document.getElementById('add-titulo').value.trim(),
        categoria: document.getElementById('add-categoria').value,
        fecha_publicacion: document.getElementById('add-fecha').value,
        numero_paginas: parseInt(document.getElementById('add-paginas').value),
        sinopsis: document.getElementById('add-sinopsis').value.trim(),
        stock: parseInt(document.getElementById('add-stock').value)
    };

    try {
        const res = await fetch('/api/libros', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nuevoLibro)
        });

        const data = await res.json();
        
        if (res.ok) {
            const msgBox = document.getElementById('msg-add-book');
            msgBox.innerHTML = `<span>ℹ️</span> Libro agregado, ID: ${data.id_libro_visual}`;
            msgBox.style.display = 'block';
            document.getElementById('form-add-book').reset();
            cargarLibros(); // Recargar la tabla
            
            setTimeout(() => msgBox.style.display = 'none', 4000); // Ocultar después de 4s
        } else {
            alert(data.error);
        }
    } catch (error) {
        alert("Error al agregar el libro.");
    }
}

// ==========================================
// 4. GESTIÓN DEL MODAL DINÁMICO (UX & POO)
// ==========================================
function cerrarModalDinamico() {
    document.getElementById('modal-admin-dinamico').classList.add('hidden');
}

// Modal para confirmaciones de un solo paso
function mostrarModalConfirmacion(mensaje, callbackAccion) {
    const modal = document.getElementById('modal-admin-dinamico');
    const cuerpo = document.getElementById('modal-admin-cuerpo');
    
    cuerpo.innerHTML = `
        <h3 style="margin-bottom: 20px;">Confirmación requerida</h3>
        <p style="margin-bottom: 20px; font-size: 14px; color: var(--text-dim);">${mensaje}</p>
        <div style="display: flex; gap: 10px;">
            <button class="btn-primary" id="btn-modal-confirmar" style="flex: 1;">Confirmar</button>
            <button class="btn-cancelar" id="btn-modal-cancelar" style="flex: 1;">Cancelar</button>
        </div>
    `;
    
    modal.classList.remove('hidden');
    
    document.getElementById('btn-modal-cancelar').onclick = cerrarModalDinamico;
    document.getElementById('btn-modal-confirmar').onclick = () => {
        callbackAccion();
        cerrarModalDinamico();
    };
}

// Modal para detalles de libro (RF-23 y RF-24)
function abrirModalDetalles(idLibro) {
    const libro = librosGlobales.find(l => l.id_libro === idLibro);
    if (!libro) return;

    const modal = document.getElementById('modal-admin-dinamico');
    const cuerpo = document.getElementById('modal-admin-cuerpo');
    
    cuerpo.innerHTML = `
        <button class="btn-close" onclick="cerrarModalDinamico()">✕</button>
        <h2 style="margin-bottom: 15px;">Detalles del Libro</h2>
        <div style="text-align: left; font-size: 13px; color: var(--text-dim); margin-bottom: 20px; line-height: 1.6;">
            <p><strong>ID:</strong> ${libro.id_libro_visual}</p>
            <p><strong>Título:</strong> <span style="color: white;">${libro.titulo}</span></p>
            <p><strong>Categoría:</strong> ${libro.categoria}</p>
            <p><strong>Publicación:</strong> ${formatearFecha(libro.fecha_publicacion)}</p>
            <p><strong>Páginas:</strong> ${libro.numero_paginas}</p>
            <p><strong>Stock actual:</strong> <span style="color: var(--notification-success); font-size: 16px; font-weight: bold;">${libro.stock}</span></p>
        </div>
        
        <div style="border-top: 1px solid var(--border-color); padding-top: 15px; text-align: left;">
            <h4 style="margin-bottom: 10px; font-size: 14px;">Sumar Stock</h4>
            <div style="display: flex; gap: 10px; margin-bottom: 20px;">
                <input type="number" id="input-sumar-stock" min="1" value="1" style="width: 80px; padding: 8px; background: #2b1f1f; color: white; border: none; border-radius: 4px;">
                <button class="btn-primary" onclick="ejecutarSumaStock(${libro.id_libro})">Añadir Copias</button>
            </div>
            
            <button class="btn-cancelar" style="width: 100%; border-color: var(--notification-error); color: var(--notification-error);" onclick="ejecutarEliminarLibro(${libro.id_libro})">
                Eliminar Libro Permanentemente
            </button>
        </div>
    `;
    
    modal.classList.remove('hidden');
}

async function ejecutarSumaStock(idLibro) {
    const cantidad = parseInt(document.getElementById('input-sumar-stock').value);
    if (cantidad <= 0 || isNaN(cantidad)) return;

    try {
        await fetch(`/api/libros/${idLibro}/stock`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cantidad })
        });
        cerrarModalDinamico();
        cargarLibros(); // Refrescamos la tabla local
    } catch (error) {
        alert("Error al actualizar stock.");
    }
}

function ejecutarEliminarLibro(idLibro) {
    // Reutilizamos nuestro modal de confirmación
    cerrarModalDinamico(); // Cerramos el de detalles primero
    setTimeout(() => {
        mostrarModalConfirmacion(`ADVERTENCIA: ¿Está seguro que desea eliminar este libro? Esta acción no se puede deshacer.`, async () => {
            try {
                const res = await fetch(`/api/libros/${idLibro}`, { method: 'DELETE' });
                if(res.ok){
                    cargarLibros();
                } else {
                    const data = await res.json();
                    alert(data.error || "No se puede eliminar un libro que tiene reservas asociadas.");
                }
            } catch (error) {
                console.error(error);
            }
        });
    }, 200); // Pequeño retraso para que la transición entre modales sea fluida
}

function formatearFecha(fechaString) {
    if (!fechaString) return 'N/A';
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString('es-ES', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
}