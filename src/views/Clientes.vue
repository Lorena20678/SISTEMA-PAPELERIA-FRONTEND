<template>
  <div class="page">
    <div class="page-header">
      <h1>Clientes de Librería</h1>
      <div class="header-actions">
        <input class="search-input" v-model="busqueda" placeholder="Buscar cliente o DNI..." />
        <button class="btn btn-primary" @click="abrirForm(null)">+ Nuevo</button>
      </div>
    </div>

    <div class="card">
      <div v-if="error" class="alert alert-error">{{ error }}</div>
      <table class="table" v-else-if="itemsFiltrados.length">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>DNI</th>
            <th>Email</th>
            <th>Teléfono</th>
            <th class="acciones">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in itemsFiltrados" :key="item.id_cliente">
            <td>{{ item.id_cliente }}</td>
            <td><strong>{{ item.nombre }}</strong></td>
            <td><span class="dni-badge">{{ item.dni || '—' }}</span></td>
            <td>{{ item.email || '—' }}</td>
            <td>{{ item.telefono || '—' }}</td>
            <td class="acciones">
              <button class="btn-sm btn-edit" @click="abrirForm(item)">Editar</button>
              <button class="btn-sm btn-delete" @click="confirmarEliminar(item)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else-if="!cargado" class="empty-state">Cargando clientes...</div>
      <div v-else class="empty-state">No hay clientes registrados en la librería</div>
    </div>

    <Modal :title="editando ? 'Editar Cliente' : 'Nuevo Cliente'" @close="cerrarForm" v-if="showForm" width="520px">
      <form @submit.prevent="guardar">
        <div v-if="formError" class="alert alert-error modal-alert">{{ formError }}</div>

        <div class="form-row">
          <div class="form-group">
            <label>Nombre del Cliente</label>
            <input v-model="form.nombre" required placeholder="Ej. Cliente de Prueba" />
          </div>
          <div class="form-group">
            <label>Documento (DNI)</label>
            <input
              v-model="form.dni"
              required
              maxlength="8"
              inputmode="numeric"
              placeholder="Ej. 71234567"
            />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Email</label>
            <input v-model="form.email" type="email" placeholder="correo@ejemplo.com" />
          </div>
          <div class="form-group">
            <label>Teléfono</label>
            <input v-model="form.telefono" placeholder="987654321" />
          </div>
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
import { ref, computed, onMounted } from 'vue'
import api from '../services/api'
import Modal from '../components/Modal.vue'

const items = ref([])
const busqueda = ref('')
const error = ref('')
const formError = ref('')
const showForm = ref(false)
const editando = ref(null)
const editandoId = ref(null)
const cargando = ref(false)
const cargado = ref(false)
const form = ref({ nombre: '', dni: '', email: '', telefono: '' })

const itemsFiltrados = computed(() => {
  if (!busqueda.value) return items.value
  const q = busqueda.value.toLowerCase()
  return items.value.filter(i =>
    (i.nombre || '').toLowerCase().includes(q) ||
    (i.dni || '').includes(q) ||
    (i.email || '').toLowerCase().includes(q) ||
    (i.telefono || '').includes(q)
  )
})

function validarDni(dni) {
  const limpio = String(dni || '').trim()
  if (!/^\d{8}$/.test(limpio)) {
    return 'El Documento (DNI) debe contener exactamente 8 dígitos numéricos.'
  }
  if (limpio === '00000000') {
    return 'Documento inválido: no se permite un DNI compuesto únicamente por ceros ("00000000").'
  }
  return ''
}

async function cargar() {
  error.value = ''
  try {
    const res = await api.clientes().get()
    const datos = Array.isArray(res.data) ? res.data : (res.data.data || res.data.clientes || [])
    items.value = datos
    cargado.value = true
  } catch (e) {
    error.value = 'Error: ' + (e.response?.data?.message || e.message)
    cargado.value = true
    console.error(e)
  }
}

function abrirForm(item) {
  formError.value = ''
  editando.value = item
  editandoId.value = item?.id_cliente || null
  form.value = {
    nombre: item?.nombre || '',
    dni: item?.dni || '',
    email: item?.email || '',
    telefono: item?.telefono || '',
  }
  showForm.value = true
}

function cerrarForm() {
  showForm.value = false
  formError.value = ''
  editando.value = null
  editandoId.value = null
  form.value = { nombre: '', dni: '', email: '', telefono: '' }
}

async function guardar() {
  formError.value = ''
  const errorDni = validarDni(form.value.dni)
  if (errorDni) {
    formError.value = errorDni
    return
  }

  cargando.value = true
  error.value = ''
  const payload = {
    ...form.value,
    dni: String(form.value.dni).trim()
  }

  try {
    if (editando.value && editandoId.value) {
      await api.clientes().put(editandoId.value, payload)
    } else if (!editando.value) {
      await api.clientes().post(payload)
    }
    cerrarForm()
    await cargar()
  } catch (e) {
    formError.value = 'Error al guardar: ' + (e.response?.data?.message || e.message)
  } finally {
    cargando.value = false
  }
}

function confirmarEliminar(item) {
  if (confirm(`¿Eliminar "${item.nombre}"?`)) {
    api.clientes().delete(item.id_cliente).then(cargar)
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
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  border: 1px solid #e2e8f0;
  overflow-x: auto;
}

.table {
  min-width: 700px;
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
  white-space: nowrap;
}

.table tbody tr:hover {
  background: #f8fafc;
}

.dni-badge {
  font-family: monospace;
  font-size: 12.5px;
  background: #f1f5f9;
  padding: 2px 7px;
  border-radius: 4px;
  color: #334155;
}

.acciones {
  text-align: right;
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

.modal-alert {
  margin: 0 0 16px 0;
  font-size: 13px;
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
  margin-bottom: 14px;
}

.form-group label {
  display: block;
  font-size: 13.5px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 6px;
}

.form-group input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  color: #0f172a;
  background: #f8fafc;
  transition: border-color 0.18s, box-shadow 0.18s, background-color 0.18s;
}

.form-group input:focus {
  background: #ffffff;
  border-color: #1e293b;
  box-shadow: 0 0 0 3px rgba(30, 41, 59, 0.12);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 24px;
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