<template>
  <div class="page">
    <div class="page-header">
      <h1>Productos de Librería</h1>
      <div class="header-actions">
        <input
          class="search-input"
          v-model="busqueda"
          placeholder="Buscar libro, SKU o marca..."
        />
        <button class="btn btn-primary" @click="abrirForm(null)">+ Nuevo</button>
      </div>
    </div>

    <div class="card">
      <div v-if="error" class="alert alert-error">{{ error }}</div>

      <template v-else-if="itemsFiltrados.length">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Marca / Editorial</th>
                <th>SKU / ISBN</th>
                <th>Color / Tam.</th>
                <th class="num">Stock</th>
                <th class="num">Mín.</th>
                <th class="num">P. Compra</th>
                <th class="num">P. Venta</th>
                <th class="acciones sticky-col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in itemsPaginados" :key="item.id_producto">
                <td>{{ item.id_producto }}</td>
                <td><strong>{{ item.nombre }}</strong></td>
                <td>{{ catNombre(item) }}</td>
                <td>{{ item.marca || '—' }}</td>
                <td><span class="sku-badge">{{ item.sku || '—' }}</span></td>
                <td>{{ [item.color, item.tamaño].filter(Boolean).join(' / ') || '—' }}</td>
                <td class="num" :class="{ 'stock-bajo': item.stock_actual <= (item.stock_minimo ?? 0) }">
                  {{ item.stock_actual }}
                </td>
                <td class="num">{{ item.stock_minimo ?? '—' }}</td>
                <td class="num">S/ {{ formatPrecio(item.precio_compra) }}</td>
                <td class="num">S/ {{ formatPrecio(item.precio_venta) }}</td>
                <td class="acciones sticky-col">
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
            Mostrando {{ rangoInicio }}–{{ rangoFin }} de {{ itemsFiltrados.length }} productos (Página {{ paginaActual }} de {{ totalPaginas }})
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

      <div v-else-if="!cargado" class="empty-state">Cargando catálogo...</div>
      <div v-else class="empty-state">No hay productos registrados</div>
    </div>

    <Modal :title="editando ? 'Editar Producto' : 'Nuevo Producto'" @close="cerrarForm" v-if="showForm" width="580px">
      <form @submit.prevent="guardar">
        <div class="form-group">
          <label>Nombre del Producto / Libro</label>
          <input v-model="form.nombre" required placeholder="Ej. Cien Años de Soledad" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Categoría</label>
            <select v-model="form.categoria_id" required>
              <option value="" disabled>Seleccionar</option>
              <option v-for="c in categorias" :key="c.id_categoria || c.id" :value="c.id_categoria || c.id">{{ c.nombre }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>Marca / Editorial</label>
            <input v-model="form.marca" placeholder="Opcional" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Color</label>
            <input v-model="form.color" placeholder="Opcional" />
          </div>
          <div class="form-group">
            <label>Tamaño / Edición</label>
            <input v-model="form.tamaño" placeholder="Opcional" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Stock</label>
            <input v-model.number="form.stock_actual" type="number" min="0" required />
          </div>
          <div class="form-group">
            <label>Stock Mínimo</label>
            <input v-model.number="form.stock_minimo" type="number" min="0" placeholder="0" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Precio Compra (S/)</label>
            <input v-model.number="form.precio_compra" type="number" step="0.01" min="0" />
          </div>
          <div class="form-group">
            <label>Precio Venta (S/)</label>
            <input v-model.number="form.precio_venta" type="number" step="0.01" min="0" required />
          </div>
        </div>
        <div class="form-group">
          <label>SKU / ISBN / Código</label>
          <input v-model="form.sku" required placeholder="Ej. 978-8408264316" />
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
const categorias = ref([])
const busqueda = ref('')
const error = ref('')
const showForm = ref(false)
const editando = ref(null)
const editandoId = ref(null)
const cargando = ref(false)
const cargado = ref(false)

const paginaActual = ref(1)
const porPagina = 10

const form = ref({
  nombre: '',
  categoria_id: '',
  marca: '',
  color: '',
  tamaño: '',
  stock_actual: 0,
  stock_minimo: 0,
  precio_compra: 0,
  precio_venta: 0,
  sku: ''
})

const itemsFiltrados = computed(() => {
  if (!busqueda.value) return items.value
  const q = busqueda.value.toLowerCase()
  return items.value.filter(i =>
    (i.nombre || '').toLowerCase().includes(q) ||
    (i.sku || '').toLowerCase().includes(q) ||
    (i.marca || '').toLowerCase().includes(q)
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
    const [prodRes, catRes] = await Promise.all([
      api.productos().get().then(r => r.data),
      api.categorias().get().then(r => r.data),
    ])
    items.value = Array.isArray(prodRes) ? prodRes : (prodRes.data || prodRes.productos || [])
    categorias.value = Array.isArray(catRes) ? catRes : (catRes.data || catRes.categorias || [])
    cargado.value = true
  } catch (e) {
    error.value = 'Error: ' + (e.response?.data?.message || e.message)
    cargado.value = true
    console.error(e)
  }
}

function catNombre(item) {
  const catId = item.categoria_id ?? item.categoria?.id_categoria ?? item.categoria?.id
  if (catId != null) {
    const c = categorias.value.find(x => (x.id_categoria ?? x.id) === catId)
    if (c) return c.nombre
  }
  if (item.categoria) return item.categoria.nombre || '—'
  return '—'
}

function formatPrecio(n) {
  return Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })
}

function abrirForm(item) {
  error.value = ''
  editando.value = item
  editandoId.value = item?.id_producto || null
  form.value = {
    nombre: item?.nombre || '',
    categoria_id: item?.categoria_id ?? item?.categoria?.id_categoria ?? item?.categoria?.id ?? '',
    marca: item?.marca || '',
    color: item?.color || '',
    tamaño: item?.tamaño || '',
    stock_actual: Number(item?.stock_actual ?? 0),
    stock_minimo: Number(item?.stock_minimo ?? 0),
    precio_compra: Number(item?.precio_compra ?? 0),
    precio_venta: Number(item?.precio_venta ?? 0),
    sku: item?.sku || '',
  }
  showForm.value = true
}

function cerrarForm() {
  showForm.value = false
  editando.value = null
  editandoId.value = null
  form.value = {
    nombre: '',
    categoria_id: '',
    marca: '',
    color: '',
    tamaño: '',
    stock_actual: 0,
    stock_minimo: 0,
    precio_compra: 0,
    precio_venta: 0,
    sku: ''
  }
}

async function guardar() {
  error.value = ''
  cargando.value = true

  const payload = {
    ...form.value,
    stock_actual: Number(form.value.stock_actual ?? 0),
    stock_minimo: Number(form.value.stock_minimo ?? 0),
    precio_compra: Number(form.value.precio_compra ?? 0),
    precio_venta: Number(form.value.precio_venta ?? 0),
  }

  try {
    if (editando.value && editandoId.value) {
      await api.productos().put(editandoId.value, payload)
    } else if (!editando.value) {
      await api.productos().post(payload)
    }
    cerrarForm()
    await cargar()
  } catch (e) {
    const erroresBackend = e.response?.data?.errors
    const detalle = erroresBackend
      ? Object.values(erroresBackend).flat().join(' | ')
      : (e.response?.data?.message || e.message)
    error.value = 'Error al guardar: ' + detalle
    cerrarForm()
  } finally {
    cargando.value = false
  }
}

async function confirmarEliminar(item) {
  if (!confirm(`¿Eliminar "${item.nombre}"?`)) return
  error.value = ''
  try {
    await api.productos().delete(item.id_producto)
    await cargar()
  } catch (e) {
    error.value = 'Error al eliminar: ' + (e.response?.data?.message || e.message)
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
  overflow: hidden;
}

.table-wrapper {
  overflow-x: auto;
  width: 100%;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.table th {
  text-align: left;
  padding: 12px 12px;
  font-weight: 700;
  color: #475569;
  border-bottom: 1.5px solid #cbd5e1;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  white-space: nowrap;
  background-color: #f8fafc;
}

.table td {
  padding: 11px 12px;
  border-bottom: 1px solid #f1f5f9;
  color: #0f172a;
  white-space: nowrap;
  background-color: #ffffff;
}

.table tbody tr:hover td {
  background: #f8fafc;
}

.sticky-col {
  position: sticky;
  right: 0;
  z-index: 2;
  box-shadow: -4px 0 8px rgba(15, 23, 42, 0.04);
}

.table th.sticky-col {
  background-color: #f8fafc;
}

.sku-badge {
  font-family: monospace;
  font-size: 12px;
  background: #f1f5f9;
  padding: 2px 6px;
  border-radius: 4px;
  color: #334155;
}

.stock-bajo {
  color: #dc2626;
  font-weight: 700;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.acciones {
  text-align: right;
  white-space: nowrap;
}

.btn-sm {
  padding: 6px 11px;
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
  padding: 14px 16px;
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

.form-group input,
.form-group select {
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

.form-group input:focus,
.form-group select:focus {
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