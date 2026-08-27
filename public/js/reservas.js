// Archivo: public/js/reservas.js

document.addEventListener('DOMContentLoaded', iniciarMisReservas);

async function iniciarMisReservas() {
    // Obtenemos el ID de estudiante de la URL (Ej: mis_reservas.html?id=OC12345678)
    const urlParams = new URLSearchParams(window.location.search);
    const idEstudiante = urlParams.get('id');

    if (!idEstudiante) {
        alert("ID de estudiante no proporcionado. Regresando al inicio.");
        window.location.href = 'index.html';
        return;
    }

    await cargarTablas(idEstudiante);
}

async function cargarTablas(idEstudiante) {
    try {
        const respuesta = await fetch(`/api/reservas/estudiante/${idEstudiante}`);
        if (!respuesta.ok) throw new Error('Error al obtener reservas');
        
        const reservas = await respuesta.json();
        
        const tbodyPendientes = document.getElementById('tbody-pendientes');
        const tbodyActivas = document.getElementById('tbody-activas');
        
        tbodyPendientes.innerHTML = '';
        tbodyActivas.innerHTML = '';

        reservas.forEach(reserva => {
            const fila = document.createElement('tr');
            
            if (reserva.estado === 'PENDIENTE') {
                fila.innerHTML = `
                    <td>${reserva.id_reserva}</td>
                    <td>${reserva.nombre_libro}</td>
                    <td>${reserva.id_estudiante}</td>
                    <td>PENDIENTE</td>
                    <td>PENDIENTE</td>
                    <td><button class="btn-cancelar" onclick="cancelarReserva('${reserva.id_reserva}', '${idEstudiante}')">Cancelar</button></td>
                `;
                tbodyPendientes.appendChild(fila);
            } else if (reserva.estado === 'ACTIVA') {
                fila.innerHTML = `
                    <td>${reserva.id_reserva}</td>
                    <td>${reserva.nombre_libro}</td>
                    <td>${reserva.id_estudiante}</td>
                    <td>${formatearFecha(reserva.fecha_reserva)}</td>
                    <td>${formatearFecha(reserva.fecha_devolucion)}</td>
                `;
                tbodyActivas.appendChild(fila);
            }
        });

    } catch (error) {
        console.error("Error:", error);
    }
}

async function cancelarReserva(idReserva, idEstudiante) {
    // RF-14: Confirmación mediante modal (usamos el nativo de JS por eficiencia)
    const confirmar = confirm(`¿Está seguro de cancelar la reserva ${idReserva}?`);
    if (!confirmar) return;

    try {
        const respuesta = await fetch(`/api/reservas/${idReserva}/cancelar`, { method: 'PUT' });
        if (respuesta.ok) {
            alert("Reserva cancelada exitosamente.");
            await cargarTablas(idEstudiante); // Recargar las tablas para que desaparezca
        } else {
            const data = await respuesta.json();
            alert(data.error);
        }
    } catch (error) {
        alert("Error de conexión al intentar cancelar.");
    }
}

// Función auxiliar
function formatearFecha(fechaString) {
    if (!fechaString) return 'PENDIENTE';
    // Se soluciona el problema de desfase horario usando UTC
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString('es-ES', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
}