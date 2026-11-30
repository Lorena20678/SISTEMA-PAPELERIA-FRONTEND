<template>
  <div class="page">
    <div class="page-header">
      <h1>Categorías de Librería</h1>
      <div class="header-actions">
        <input class="search-input" v-model="busqueda" placeholder="Buscar categoría..." />
        <button class="btn btn-primary" @click="abrirForm(null)">+ Nueva</button>
      </div>
    </div>

    <div class="card">
      <div v-if="mensajeExito" class="alert alert-success">{{ mensajeExito }}</div>
      <div v-if="error" class="alert alert-error">{{ error }}</div>

      <template v-if="itemsFiltrados.length">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Descripción</th>
                <th class="acciones">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in itemsPaginados" :key="item.id_categoria || item.id">
                <td>{{ item.id_categoria || item.id }}</td>
                <td><strong>{{ item.nombre }}</strong></td>
                <td class="desc-cell">{{ item.descripcion || '—' }}</td>
                <td class="acciones">
                  <button class="btn-sm btn-edit" @click="abrirForm(item)">Editar</button>
                  <button class="btn-sm btn-delete" @click="confirmarEliminar(item)">Eliminar</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Paginación tipo libro -->
        <div class="pagination-bar">
          <span class="pagination-info">
            Mostrando {{ rangoInicio }}–{{ rangoFin }} de {{ itemsFiltrados.length }} categorías (Página {{ paginaActual }} de {{ totalPaginas }})
          </span>
          <div class="pagination-controls">
            <button
              class="page-btn"
              :disabled="paginaActual === 1"
              @click="paginaActual--"
            >
              « Anterior
            </button>
            <button
              v-for="pag in totalPaginas"
              :key="pag"
              class="page-btn"
              :class="{ active: pag === paginaActual }"
              @click="paginaActual = pag"
            >
              {{ pag }}
            </button>
            <button
              class="page-btn"
              :disabled="paginaActual === totalPaginas"
              @click="paginaActual++"
            >
              Siguiente »
            </button>
          </div>
        </div>
      </template>

      <div v-else-if="!cargado" class="empty-state">Cargando categorías...</div>
      <div v-else class="empty-state">No hay categorías registradas en la librería</div>
    </div>

    <Modal :title="editando ? 'Editar Categoría' : 'Nueva Categoría'" @close="cerrarForm" v-if="showForm">
      <form @submit.prevent="guardar">
        <div class="form-group">
          <label>Nombre de la Categoría</label>
          <input
            v-model="form.nombre"
            required
            autofocus
            placeholder="Ej. Literatura Infantil"
          />
        </div>
        <div class="form-group">
          <label>Descripción</label>
          <textarea
            v-model="form.descripcion"
            rows="3"
            placeholder="Ej. Libros ilustrados, cuentos y fábulas para niños"
          ></textarea>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" @click="cerrarForm">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="cargando">
            {{ cargando ? 'Guardando...' : 'Guardar' }}
          </button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import api from '../services/api'
import Modal from '../components/Modal.vue'

const items = ref([])
const busqueda = ref('')
const error = ref('')
const mensajeExito = ref('')
const showForm = ref(false)
const editando = ref(null)
const editandoId = ref(null)
const cargando = ref(false)
const cargado = ref(false)

const paginaActual = ref(1)
const porPagina = 10

const form = ref({
  nombre: '',
  descripcion: ''
})

const itemsFiltrados = computed(() => {
  if (!busqueda.value) return items.value
  const q = busqueda.value.toLowerCase()
  return items.value.filter(i =>
    (i.nombre || '').toLowerCase().includes(q) ||
    (i.descripcion || '').toLowerCase().includes(q)
  )
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(itemsFiltrados.value.length / porPagina)))

const itemsPaginados = computed(() => {
  const inicio = (paginaActual.value - 1) * porPagina
  return itemsFiltrados.value.slice(inicio, inicio + porPagina)
})

const rangoInicio = computed(() => {
  if (!itemsFiltrados.value.length) return 0
  return (paginaActual.value - 1) * porPagina + 1
})

const rangoFin = computed(() => {
  return Math.min(paginaActual.value * porPagina, itemsFiltrados.value.length)
})

watch(busqueda, () => {
  paginaActual.value = 1
})

watch(totalPaginas, (nuevoTotal) => {
  if (paginaActual.value > nuevoTotal) {
    paginaActual.value = nuevoTotal
  }
})

async function cargar() {
  error.value = ''
  try {
    const res = await api.categorias().get()
    console.log('Categorias API:', res.data)
    const datos = Array.isArray(res.data) ? res.data : (res.data.data || res.data.categorias || [])
    items.value = datos
    cargado.value = true
  } catch (e) {
    error.value = 'Error: ' + (e.response?.data?.message || e.message)
    cargado.value = true
    console.error(e)
  }
}

function abrirForm(item) {
  error.value = ''
  editando.value = item
  editandoId.value = item?.id_categoria || item?.id || null
  form.value = {
    nombre: item?.nombre || '',
    descripcion: item?.descripcion || ''
  }
  showForm.value = true
}

function cerrarForm() {
  showForm.value = false
  editando.value = null
  editandoId.value = null
  form.value = {
    nombre: '',
    descripcion: ''
  }
}

async function guardar() {
  cargando.value = true
  error.value = ''
  mensajeExito.value = ''

  const nombreLimpio = (form.value.nombre || '').trim()
  const descripcionLimpia = (form.value.descripcion || '').trim()

  if (!nombreLimpio || nombreLimpio.length < 3) {
    error.value = 'El nombre de la categoría debe tener al menos 3 caracteres.'
    cargando.value = false
    return
  }

  const existeDuplicado = items.value.some(c => {
    const cid = c.id_categoria || c.id
    return (
      (c.nombre || '').trim().toLowerCase() === nombreLimpio.toLowerCase() &&
      cid !== editandoId.value
    )
  })

  if (existeDuplicado) {
    error.value = `La categoría "${nombreLimpio}" ya existe.`
    cargando.value = false
    return
  }

  const payload = {
    nombre: nombreLimpio,
    descripcion: descripcionLimpia || null
  }

  try {
    const esEdicion = Boolean(editando.value && editandoId.value)
    if (esEdicion) {
      await api.categorias().put(editandoId.value, payload)
    } else {
      await api.categorias().post(payload)
    }
    cerrarForm()
    await cargar()
    mensajeExito.value = esEdicion
      ? 'Categoría actualizada correctamente.'
      : 'Categoría registrada correctamente.'
  } catch (e) {
    const erroresBackend = e.response?.data?.errors
    error.value = erroresBackend
      ? Object.values(erroresBackend).flat().join(' | ')
      : ('Error: ' + (e.response?.data?.message || e.message))
  }
  cargando.value = false
}

async function confirmarEliminar(item) {
  const id = item.id_categoria || item.id
  if (!confirm(`¿Eliminar "${item.nombre}"?`)) return
  error.value = ''
  mensajeExito.value = ''
  try {
    const res = await api.categorias().delete(id)
    console.log('DELETE respuesta:', res)
    await cargar()
    mensajeExito.value = 'Categoría eliminada correctamente.'
  } catch (e) {
    console.log('DELETE error:', e, e.response?.status, e.response?.data)
    const status = e.response?.status
    const msgBackend = e.response?.data?.message || e.response?.data?.error
    if (msgBackend) {
      error.value = msgBackend
    } else if (status === 409 || status === 422 || status === 400 || status === 500) {
      error.value = `No se puede eliminar la categoría "${item.nombre}" porque tiene productos asociados.`
    } else {
      error.value = `No se pudo eliminar "${item.nombre}" (${e.message || 'sin respuesta del servidor'}).`
    }
  }
}

onMounted(cargar)
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 24px;
  color: #0f172a;
  font-weight: 700;
  margin: 0;
  letter-spacing: -0.02em;
}

.card {
  background: #ffffff;
  border-radius: 10px;
  padding: 0;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  border: 1px solid #e2e8f0;
  overflow: hidden;
}

.table-wrapper {
  overflow-x: auto;
  width: 100%;
}

.table {
  min-width: 600px;
  border-collapse: collapse;
  font-size: 14px;
  width: 100%;
}

.table th {
  text-align: left;
  padding: 13px 18px;
  font-weight: 700;
  color: #475569;
  border-bottom: 1.5px solid #cbd5e1;
  font-size: 11.5px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  white-space: nowrap;
  background-color: #f8fafc;
}

.table td {
  padding: 13px 18px;
  border-bottom: 1px solid #f1f5f9;
  color: #0f172a;
}

.desc-cell {
  color: #475569;
  max-width: 360px;
}

.table tbody tr:hover {
  background: #f8fafc;
}

.acciones {
  text-align: right;
  white-space: nowrap;
}

.btn-sm {
  padding: 6px 13px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  margin-left: 6px;
  transition: all 0.18s;
}

.btn-edit {
  background: #f1f5f9;
  color: #1e293b;
  border-color: #cbd5e1;
}

.btn-edit:hover {
  background: #1e293b;
  border-color: #1e293b;
  color: #ffffff;
}

.btn-delete {
  background: #fef2f2;
  color: #991b1b;
  border-color: #fecaca;
}

.btn-delete:hover {
  background: #b91c1c;
  border-color: #b91c1c;
  color: #ffffff;
}

.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  flex-wrap: wrap;
  gap: 10px;
}

.pagination-info {
  font-size: 13px;
  color: #475569;
}

.pagination-controls {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.page-btn {
  padding: 6px 11px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #1e293b;
  border-radius: 6px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.page-btn:hover:not(:disabled):not(.active) {
  background: #f1f5f9;
}

.page-btn.active {
  background: #0f172a;
  color: #ffffff;
  border-color: #0f172a;
}

.page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.empty-state {
  color: #64748b;
  text-align: center;
  padding: 48px;
  font-size: 14px;
}

.alert {
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  margin: 16px;
}

.alert-success {
  background: #f0fdf4;
  color: #166534;
  border: 1px solid #bbf7d0;
  font-weight: 600;
}

.alert-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.search-input {
  padding: 10px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  width: 260px;
  background: #ffffff;
  color: #0f172a;
  transition: border-color 0.18s, box-shadow 0.18s;
}

.search-input:focus {
  border-color: #1e293b;
  box-shadow: 0 0 0 3px rgba(30, 41, 59, 0.12);
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  font-size: 13.5px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 6px;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  color: #0f172a;
  background: #f8fafc;
  font-family: inherit;
  transition: border-color 0.18s, box-shadow 0.18s, background-color 0.18s;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  background: #ffffff;
  border-color: #1e293b;
  box-shadow: 0 0 0 3px rgba(30, 41, 59, 0.12);
}

.form-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 20px;
}

.btn {
  padding: 10px 18px;
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s;
}

.btn-primary {
  background: #0f172a;
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: #1e293b;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: #f1f5f9;
  color: #334155;
  border-color: #cbd5e1;
}

.btn-secondary:hover {
  background: #e2e8f0;
}
</style>