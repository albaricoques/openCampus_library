// Archivo: public/js/main.js

// Estado global de la aplicación (Arreglo que almacena los libros originales)
let librosBase = [];

// Paginación: cantidad de libros a mostrar por página y página actual
const LIBROS_POR_PAGINA = 8;
let paginaActual = 1;

// Evento que espera a que todo el HTML esté cargado para ejecutar el código
document.addEventListener('DOMContentLoaded', iniciarApp);

async function iniciarApp() {
    await obtenerLibros();
    configurarEventosFiltros();
}

// ==========================================
// 1. CONEXIÓN CON EL BACKEND (FETCH)
// ==========================================
async function obtenerLibros() {
    try {
        const respuesta = await fetch('/api/libros');
        if (!respuesta.ok) throw new Error('Error de conexión con el servidor');
        
        librosBase = await respuesta.json(); // Guardamos los datos en la variable global

        // Por defecto, igual que en el diseño, solo el primer libro aparece
        // expandido y el resto colapsado.
        idsColapsados = new Set(librosBase.slice(1).map(l => l.id_libro));

        renderizarLibros(librosBase);        // Mostramos todos los libros inicialmente
    } catch (error) {
        console.error('Error al cargar libros:', error);
        document.getElementById('books-list').innerHTML = `<p style="padding: 20px; color: var(--notification-error);">Error al cargar el catálogo de libros.</p>`;
    }
}

// ==========================================
// 2. RENDERIZADO DINÁMICO EN EL DOM
// ==========================================

// Recuerda qué tarjetas están colapsadas (por id de libro). Se inicializa
// en obtenerLibros() para que solo la primera tarjeta aparezca expandida,
// igual que en el diseño.
let idsColapsados = new Set();

function renderizarLibros(librosMostrar) {
    const contenedor = document.getElementById('books-list');
    contenedor.innerHTML = ''; // Limpiamos el contenedor

    if (librosMostrar.length === 0) {
        contenedor.innerHTML = '<p style="padding: 20px;">No se encontraron libros con estos filtros.</p>';
        renderizarPaginacion(0);
        return;
    }

    // Aplicamos paginación sobre el arreglo ya filtrado/ordenado
    const totalPaginas = Math.max(1, Math.ceil(librosMostrar.length / LIBROS_POR_PAGINA));
    if (paginaActual > totalPaginas) paginaActual = totalPaginas;
    const inicio = (paginaActual - 1) * LIBROS_POR_PAGINA;
    const librosPagina = librosMostrar.slice(inicio, inicio + LIBROS_POR_PAGINA);

    // Usamos métodos de arreglos modernos (.map y .join) para generar el HTML eficientemente
    const htmlLibros = librosPagina.map((libro) => {
        const colapsado = idsColapsados.has(libro.id_libro);
        return `
        <article class="book-card ${colapsado ? 'collapsed' : ''}">
            <div class="book-icon-container">
                <img src="images/libro.png" alt="">
            </div>
            <div class="book-details">
                <h3>${libro.titulo}</h3>
                <p class="book-sinopsis">${libro.sinopsis}</p>
            </div>
            <div class="book-meta">
                <p>Disponible (${libro.stock})</p>
                <p>Fecha de publicación: <br>${formatearFecha(libro.fecha_publicacion)}</p>
                <p>Número de páginas: <br>${libro.numero_paginas}</p>
            </div>
            <div class="book-meta">
                <p>&nbsp;</p>
                <p>Categoría: <br>${libro.categoria}</p>
                <p>ID del libro: <br>${libro.id_libro_visual}</p>
            </div>
            <div class="book-actions">
                <button class="btn-reservar" onclick="iniciarReserva(${libro.id_libro})">Reservar</button>
                <span class="icon-arrow" onclick="toggleTarjetaLibro(${libro.id_libro})">
                    <img src="images/angulo-hacia-abajo.png" alt="">
                </span>
            </div>
        </article>
    `;
    }).join('');

    contenedor.innerHTML = htmlLibros;
    renderizarPaginacion(totalPaginas);
}

// Alterna el estado expandido/colapsado de una tarjeta individual
function toggleTarjetaLibro(idLibro) {
    if (idsColapsados.has(idLibro)) {
        idsColapsados.delete(idLibro);
    } else {
        idsColapsados.add(idLibro);
    }
    aplicarFiltros();
}

// ==========================================
// 2.1 PAGINACIÓN
// ==========================================
function renderizarPaginacion(totalPaginas) {
    // Buscamos (o creamos) el contenedor de paginación justo debajo de la lista de libros
    let contenedorPaginacion = document.getElementById('books-pagination');
    if (!contenedorPaginacion) {
        contenedorPaginacion = document.createElement('div');
        contenedorPaginacion.id = 'books-pagination';
        contenedorPaginacion.className = 'pagination';
        document.getElementById('books-list').insertAdjacentElement('afterend', contenedorPaginacion);
    }

    if (totalPaginas <= 1) {
        // Con una sola página igual mostramos el "1" estático, como en el diseño
        contenedorPaginacion.innerHTML = `<span class="pagination-page active">1</span>`;
        return;
    }

    let html = `<button class="pagination-arrow prev" ${paginaActual === 1 ? 'disabled' : ''} onclick="cambiarPagina(${paginaActual - 1})">
        <img src="images/angulo-hacia-abajo.png" alt="Anterior">
    </button>`;

    for (let i = 1; i <= totalPaginas; i++) {
        html += `<button class="pagination-page ${i === paginaActual ? 'active' : ''}" onclick="cambiarPagina(${i})">${i}</button>`;
    }

    html += `<button class="pagination-arrow next" ${paginaActual === totalPaginas ? 'disabled' : ''} onclick="cambiarPagina(${paginaActual + 1})">
        <img src="images/angulo-hacia-abajo.png" alt="Siguiente">
    </button>`;

    contenedorPaginacion.innerHTML = html;
}

function cambiarPagina(nuevaPagina) {
    paginaActual = nuevaPagina;
    aplicarFiltros();
}

// Función auxiliar para mostrar la fecha de manera más legible
function formatearFecha(fechaString) {
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

// ==========================================
// 3. LÓGICA DE FILTRADO Y ORDENAMIENTO
// ==========================================
function configurarEventosFiltros() {
    // Cada vez que el usuario cambia un filtro u orden, volvemos a la página 1
    const volverAPaginaUnoYFiltrar = () => { paginaActual = 1; aplicarFiltros(); };

    // Inputs de texto
    document.getElementById('search-title').addEventListener('input', volverAPaginaUnoYFiltrar);
    document.getElementById('search-id').addEventListener('input', volverAPaginaUnoYFiltrar);

    // Botones de categoría
    const botonesCategoria = document.querySelectorAll('.category-btn');
    botonesCategoria.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Manejo de clase 'active' visual
            botonesCategoria.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            volverAPaginaUnoYFiltrar();
        });
    });

    // Radios de ordenamiento
    const radios = document.querySelectorAll('input[type="radio"]');
    radios.forEach(radio => radio.addEventListener('change', volverAPaginaUnoYFiltrar));
}

// Función centralizada: Evalúa TODOS los filtros a la vez (se reutiliza también
// al cambiar de página o expandir/colapsar una tarjeta, sin resetear la página)
function aplicarFiltros() {
    let librosFiltrados = [...librosBase]; // Creamos una copia del arreglo original

    // 1. Filtro por Título
    const textoTitulo = document.getElementById('search-title').value.toLowerCase();
    if (textoTitulo) {
        librosFiltrados = librosFiltrados.filter(libro => libro.titulo.toLowerCase().includes(textoTitulo));
    }

    // 2. Filtro por ID
    const textoId = document.getElementById('search-id').value.toLowerCase();
    if (textoId) {
        librosFiltrados = librosFiltrados.filter(libro => libro.id_libro_visual.toLowerCase().includes(textoId));
    }

    // 3. Filtro por Categoría
    const categoriaActiva = document.querySelector('.category-btn.active').textContent;
    if (categoriaActiva !== 'Todos') {
        librosFiltrados = librosFiltrados.filter(libro => libro.categoria === categoriaActiva);
    }

    // 4. Lógica de Ordenamiento (Corregida)
    const metodoOrden = document.querySelector('input[name="sort-order"]:checked')?.value;

    if (metodoOrden === 'menor') librosFiltrados.sort((a, b) => a.numero_paginas - b.numero_paginas);
    else if (metodoOrden === 'mayor') librosFiltrados.sort((a, b) => b.numero_paginas - a.numero_paginas);
    else if (metodoOrden === 'antiguo') librosFiltrados.sort((a, b) => new Date(a.fecha_publicacion) - new Date(b.fecha_publicacion));
    else if (metodoOrden === 'reciente') librosFiltrados.sort((a, b) => new Date(b.fecha_publicacion) - new Date(a.fecha_publicacion));
    else if (metodoOrden === 'menos') librosFiltrados.sort((a, b) => a.stock - b.stock);
    else if (metodoOrden === 'mas') librosFiltrados.sort((a, b) => b.stock - a.stock);
    else if (metodoOrden === 'asc') librosFiltrados.sort((a, b) => a.titulo.localeCompare(b.titulo));
    else if (metodoOrden === 'desc') librosFiltrados.sort((a, b) => b.titulo.localeCompare(a.titulo));

    // Finalmente, renderizamos los resultados
    renderizarLibros(librosFiltrados);
}

// ==========================================
// 4. LÓGICA DEL MODAL Y RESERVAS
// ==========================================
let libroSeleccionado = null; // Guardará el ID del libro que queremos reservar

function iniciarReserva(idLibro) {
    libroSeleccionado = idLibro;
    
    // Reseteamos el modal a su estado inicial
    document.getElementById('modal-state-input').classList.remove('hidden');
    document.getElementById('modal-state-success').classList.add('hidden');
    document.getElementById('input-estudiante-id').value = '';
    document.getElementById('modal-feedback').textContent = '';
    document.getElementById('modal-feedback').className = 'feedback-msg';
    
    // Mostramos el modal
    document.getElementById('modal-reserva').classList.remove('hidden');
}

// Botón de cerrar modal
document.getElementById('btn-cerrar-modal').addEventListener('click', () => {
    document.getElementById('modal-reserva').classList.add('hidden');
    libroSeleccionado = null;
});

// Botón Enviar del modal
document.getElementById('btn-enviar-reserva').addEventListener('click', async () => {
    const idEstudiante = document.getElementById('input-estudiante-id').value.trim();
    const feedbackMsg = document.getElementById('modal-feedback');
    const btnEnviar = document.getElementById('btn-enviar-reserva');

    // Validación rápida frontend para evitar peticiones innecesarias
    if (!idEstudiante || !/^OC\d{8}$/.test(idEstudiante)) {
        feedbackMsg.textContent = 'El ID debe tener el formato OC12345678.';
        feedbackMsg.className = 'feedback-msg msg-error';
        return;
    }

    try {
        btnEnviar.textContent = 'Procesando...'; // Feedback visual de carga
        btnEnviar.disabled = true;

        const respuesta = await fetch('/api/reservas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id_libro: libroSeleccionado,
                id_estudiante: idEstudiante
            })
        });

        const data = await respuesta.json();

        if (!respuesta.ok) {
            // Si el middleware o el controlador rechazan, mostramos el error en rojo
            feedbackMsg.textContent = data.error;
            feedbackMsg.className = 'feedback-msg msg-error';
        } else {
            // Éxito: Ocultamos el input y mostramos el mensaje de éxito (RF-11)
            document.getElementById('modal-state-input').classList.add('hidden');
            document.getElementById('modal-state-success').classList.remove('hidden');
            document.getElementById('link-mis-reservas').href = `mis_reservas.html?id=${idEstudiante}`;
            
            // Actualizamos la lista de libros de fondo para reflejar el stock restado
            await obtenerLibros(); 
        }
    } catch (error) {
        feedbackMsg.textContent = 'Error de conexión con el servidor.';
        feedbackMsg.className = 'feedback-msg msg-error';
    } finally {
        btnEnviar.textContent = 'Enviar';
        btnEnviar.disabled = false;
    }
});

// ==========================================
// 5. LÓGICA DE LOGIN DE ADMINISTRADOR
// ==========================================

// Abrir el modal desde el Header
document.getElementById('btn-login-admin').addEventListener('click', () => {
    document.getElementById('modal-login-admin').classList.remove('hidden');
    document.getElementById('input-admin-id').value = '';
    document.getElementById('input-admin-pass').value = '';
    document.getElementById('login-feedback').textContent = '';
});

// Cerrar el modal
document.getElementById('btn-cerrar-login').addEventListener('click', () => {
    document.getElementById('modal-login-admin').classList.add('hidden');
});

// Enviar credenciales al backend
document.getElementById('btn-enviar-login').addEventListener('click', async () => {
    const idAdmin = document.getElementById('input-admin-id').value.trim();
    const contrasenia = document.getElementById('input-admin-pass').value.trim();
    const feedbackMsg = document.getElementById('login-feedback');
    const btnEnviar = document.getElementById('btn-enviar-login');

    // Validación rápida local para el formato AD
    if (!idAdmin || !/^AD\d{8}$/.test(idAdmin) || !contrasenia) {
        feedbackMsg.textContent = 'Ingrese un ID válido (AD12345678) y su contraseña.';
        feedbackMsg.className = 'feedback-msg msg-error';
        return;
    }

    try {
        btnEnviar.textContent = 'Verificando...';
        btnEnviar.disabled = true;

        const respuesta = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_admin: idAdmin, contrasenia })
        });

        const data = await respuesta.json();

        if (!respuesta.ok) {
            feedbackMsg.textContent = data.error;
            feedbackMsg.className = 'feedback-msg msg-error';
        } else {
            // Guardamos un token de sesión básico en el navegador
            sessionStorage.setItem('adminLogueado', 'true');
            sessionStorage.setItem('adminId', data.id_admin);
            
            // Redirigimos al panel de administrador (Lo crearemos en la siguiente etapa)
            window.location.href = 'admin.html';
        }
    } catch (error) {
        feedbackMsg.textContent = 'Error al conectar con el servidor.';
        feedbackMsg.className = 'feedback-msg msg-error';
    } finally {
        btnEnviar.textContent = 'Ingresar';
        btnEnviar.disabled = false;
    }
});

// ==========================================
// 6. ACCESO DIRECTO A MIS RESERVAS (HEADER)
// ==========================================

// Abrir el modal desde el botón del Header
document.getElementById('btn-mis-reservas').addEventListener('click', () => {
    document.getElementById('modal-acceso-reservas').classList.remove('hidden');
    document.getElementById('input-acceso-id').value = '';
    document.getElementById('acceso-feedback').textContent = '';
});

// Cerrar el modal
document.getElementById('btn-cerrar-acceso').addEventListener('click', () => {
    document.getElementById('modal-acceso-reservas').classList.add('hidden');
});

// Validar y enviar
document.getElementById('btn-enviar-acceso').addEventListener('click', () => {
    const idEstudiante = document.getElementById('input-acceso-id').value.trim();
    const feedbackMsg = document.getElementById('acceso-feedback');

    // Validación rápida del formato exigido (OC + 8 números)
    if (!idEstudiante || !/^OC\d{8}$/.test(idEstudiante)) {
        feedbackMsg.textContent = 'El ID debe tener el formato OC12345678.';
        feedbackMsg.className = 'feedback-msg msg-error';
        return;
    }

    // Si el ID tiene el formato válido, redirigimos directamente a la vista personal
    window.location.href = `mis_reservas.html?id=${idEstudiante}`;
});