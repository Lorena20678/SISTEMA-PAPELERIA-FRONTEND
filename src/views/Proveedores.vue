<template>
  <div class="page">
    <div class="page-header">
      <h1>Proveedores de Librería</h1>
      <div class="header-actions">
        <input class="search-input" v-model="busqueda" placeholder="Buscar proveedor, RUC o editorial..." />
        <button class="btn btn-primary" @click="abrirForm(null)">+ Nuevo</button>
      </div>
    </div>

    <div class="card">
      <div v-if="error" class="alert alert-error">{{ error }}</div>
      <table class="table" v-else-if="itemsFiltrados.length">
        <thead>
          <tr>
            <th>ID</th>
            <th>Razón Social / Editorial</th>
            <th>RUC</th>
            <th>Contacto</th>
            <th>Teléfono</th>
            <th>Email</th>
            <th class="acciones">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in itemsFiltrados"
            :key="item.id_proveedor"
            class="clickable-row"
            @click="verDetalle(item)"
          >
            <td>{{ item.id_proveedor }}</td>
            <td><strong>{{ item.razon_social }}</strong></td>
            <td><span class="ruc-badge">{{ item.ruc || '—' }}</span></td>
            <td>{{ item.contacto_nombre || '—' }}</td>
            <td>{{ item.contacto_telefono || '—' }}</td>
            <td>{{ item.contacto_email || '—' }}</td>
            <td class="acciones" @click.stop>
              <button class="btn-sm btn-edit" @click="abrirForm(item)">Editar</button>
              <button class="btn-sm btn-delete" @click="confirmarEliminar(item)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else-if="!cargado" class="empty-state">Cargando proveedores...</div>
      <div v-else class="empty-state">No hay proveedores o editoriales registrados</div>
    </div>

    <Modal
      v-if="proveedorDetalle"
      :title="`Detalle: ${proveedorDetalle.razon_social}`"
      @close="cerrarDetalle"
      width="640px"
    >
      <div class="detail-meta">
        <div><strong>RUC:</strong> <span class="ruc-badge">{{ proveedorDetalle.ruc || '—' }}</span></div>
        <div><strong>Contacto:</strong> {{ proveedorDetalle.contacto_nombre || '—' }}</div>
        <div><strong>Teléfono:</strong> {{ proveedorDetalle.contacto_telefono || '—' }}</div>
        <div><strong>Email:</strong> {{ proveedorDetalle.contacto_email || '—' }}</div>
        <div class="detail-full"><strong>Dirección:</strong> {{ proveedorDetalle.direccion || '—' }}</div>
      </div>

      <h3 class="detail-subtitle">Catálogo suministrado / Registros asociados</h3>

      <div v-if="cargandoDetalle" class="detail-empty">Cargando registros asociados...</div>
      <div v-else-if="errorDetalle" class="alert alert-error modal-alert">{{ errorDetalle }}</div>
      <table class="table detail-table" v-else-if="productosProveedor.length">
        <thead>
          <tr>
            <th>Producto / Libro</th>
            <th>ISBN / SKU</th>
            <th>Stock</th>
            <th>P. Venta</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(prod, idx) in productosProveedor" :key="prod.id_producto || prod.id || idx">
            <td><strong>{{ prod.nombre || prod.titulo || prod.descripcion || '—' }}</strong></td>
            <td><span class="ruc-badge">{{ prod.sku || prod.isbn || prod.codigo || '—' }}</span></td>
            <td>{{ prod.stock ?? prod.stock_actual ?? '—' }}</td>
            <td>{{ prod.precio_venta != null ? `S/ ${Number(prod.precio_venta).toFixed(2)}` : '—' }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else class="detail-empty">
        No hay productos o libros asociados a este proveedor en el catálogo.
      </div>

      <div class="form-actions">
        <button type="button" class="btn btn-secondary" @click="cerrarDetalle">Cerrar</button>
      </div>
    </Modal>

    <Modal :title="editando ? 'Editar Proveedor' : 'Nuevo Proveedor'" @close="cerrarForm" v-if="showForm" width="520px">
      <form @submit.prevent="guardar" novalidate>
        <div v-if="formError" class="alert alert-error modal-alert">{{ formError }}</div>

        <div class="form-row">
          <div class="form-group">
            <label>Razón Social / Editorial</label>
            <input v-model="form.razon_social" required placeholder="Ej. Distribuidora Editorial Lima" />
          </div>
          <div class="form-group">
            <label>RUC</label>
            <input
              v-model="form.ruc"
              required
              maxlength="11"
              inputmode="numeric"
              placeholder="Ej. 20548796321"
            />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Contacto</label>
            <input v-model="form.contacto_nombre" placeholder="Nombre de contacto" />
          </div>
          <div class="form-group">
            <label>Teléfono</label>
            <input v-model="form.contacto_telefono" placeholder="+51 999 999 999" />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Email</label>
            <input
              v-model="form.contacto_email"
              type="text"
              inputmode="email"
              placeholder="ventas@editorial.com"
            />
          </div>
          <div class="form-group">
            <label>Dirección</label>
            <input v-model="form.direccion" placeholder="Dirección fiscal" />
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

const proveedorDetalle = ref(null)
const productosProveedor = ref([])
const cargandoDetalle = ref(false)
const errorDetalle = ref('')

const form = ref({
  razon_social: '',
  ruc: '',
  contacto_nombre: '',
  contacto_telefono: '',
  contacto_email: '',
  direccion: ''
})

const itemsFiltrados = computed(() => {
  if (!busqueda.value) return items.value
  const q = busqueda.value.toLowerCase()
  return items.value.filter(i =>
    (i.razon_social || '').toLowerCase().includes(q) ||
    (i.ruc || '').includes(q) ||
    (i.contacto_nombre || '').toLowerCase().includes(q) ||
    (i.contacto_telefono || '').includes(q)
  )
})

function validarRuc(ruc) {
  const limpio = String(ruc || '').trim()
  if (!/^\d{11}$/.test(limpio)) {
    return 'El RUC debe contener exactamente 11 dígitos numéricos.'
  }
  const prefijo = limpio.slice(0, 2)
  if (!['10', '20'].includes(prefijo)) {
    return `RUC inválido: el prefijo "${prefijo}" no está permitido. Debe iniciar con 10 (Persona Natural) o 20 (Empresa/Editorial).`
  }
  return ''
}

function validarEmail(email) {
  const limpio = String(email || '').trim()
  if (!limpio) {
    return ''
  }
  if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(limpio)) {
    return 'Formato de correo electrónico inválido: debe tener estructura usuario@dominio.ext (ej. ventas@editorial.com).'
  }
  return ''
}

async function cargar() {
  error.value = ''
  try {
    const res = await api.proveedores().get()
    const datos = Array.isArray(res.data) ? res.data : (res.data.data || res.data.proveedores || [])
    items.value = datos
    cargado.value = true
  } catch (e) {
    error.value = 'Error al cargar: ' + (e.response?.data?.message || e.message)
    cargado.value = true
    console.error(e)
  }
}

async function verDetalle(item) {
  proveedorDetalle.value = item
  productosProveedor.value = []
  errorDetalle.value = ''
  cargandoDetalle.value = true

  try {
    const res = await api.productos().get()
    const lista = Array.isArray(res.data) ? res.data : (res.data.data || res.data.productos || [])
    const targetId = item.id_proveedor ?? item.id
    const targetNombre = String(item.razon_social || '').trim().toLowerCase()

    productosProveedor.value = lista.filter(p => {
      const prodProvId = p.id_proveedor ?? p.proveedor_id ?? p.idProveedor
      if (targetId != null && prodProvId != null && String(prodProvId) === String(targetId)) {
        return true
      }
      const provTexto = String(
        p.proveedor_nombre || p.razon_social || p.editorial || p.marca || p.proveedor?.razon_social || ''
      ).trim().toLowerCase()
      return Boolean(targetNombre && provTexto && provTexto === targetNombre)
    })
  } catch (e) {
    errorDetalle.value = 'No se pudieron cargar los registros asociados: ' + (e.response?.data?.message || e.message)
  } finally {
    cargandoDetalle.value = false
  }
}

function cerrarDetalle() {
  proveedorDetalle.value = null
  productosProveedor.value = []
  errorDetalle.value = ''
}

function abrirForm(item) {
  formError.value = ''
  editando.value = item
  editandoId.value = item?.id_proveedor || null
  form.value = {
    razon_social: item?.razon_social || '',
    ruc: item?.ruc || '',
    contacto_nombre: item?.contacto_nombre || '',
    contacto_telefono: item?.contacto_telefono || '',
    contacto_email: item?.contacto_email || '',
    direccion: item?.direccion || '',
  }
  showForm.value = true
}

function cerrarForm() {
  showForm.value = false
  formError.value = ''
  editando.value = null
  editandoId.value = null
  form.value = {
    razon_social: '',
    ruc: '',
    contacto_nombre: '',
    contacto_telefono: '',
    contacto_email: '',
    direccion: ''
  }
}

async function guardar() {
  formError.value = ''
  if (!String(form.value.razon_social || '').trim()) {
    formError.value = 'La Razón Social / Editorial es obligatoria.'
    return
  }

  const errorRuc = validarRuc(form.value.ruc)
  if (errorRuc) {
    formError.value = errorRuc
    return
  }

  const errorEmail = validarEmail(form.value.contacto_email)
  if (errorEmail) {
    formError.value = errorEmail
    return
  }

  cargando.value = true
  error.value = ''
  const payload = {
    ...form.value,
    razon_social: String(form.value.razon_social).trim(),
    ruc: String(form.value.ruc).trim(),
    contacto_email: String(form.value.contacto_email || '').trim()
  }

  try {
    if (editando.value && editandoId.value) {
      await api.proveedores().put(editandoId.value, payload)
    } else if (!editando.value) {
      await api.proveedores().post(payload)
    }
    cerrarForm()
    await cargar()
  } catch (e) {
    formError.value = 'Error: ' + (e.response?.data?.message || e.message)
  } finally {
    cargando.value = false
  }
}

function confirmarEliminar(item) {
  if (confirm(`¿Eliminar "${item.razon_social}"?`)) {
    api.proveedores().delete(item.id_proveedor).then(cargar)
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
  min-width: 800px;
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

.clickable-row {
  cursor: pointer;
}

.table tbody tr:hover {
  background: #f8fafc;
}

.ruc-badge {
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

.detail-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 16px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 14px;
  font-size: 13.5px;
  color: #0f172a;
  margin-bottom: 18px;
}

.detail-full {
  grid-column: 1 / -1;
}

.detail-subtitle {
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
  margin: 0 0 10px 0;
}

.detail-table {
  min-width: 100%;
}

.detail-empty {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  color: #64748b;
  font-size: 13.5px;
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