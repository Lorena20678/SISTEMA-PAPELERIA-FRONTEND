<template>
  <div class="page">
    <div class="page-header">
      <h1>Compras de Librería</h1>
      <button class="btn btn-primary" @click="showForm = true" v-if="!showForm">+ Nueva Compra</button>
    </div>

    <div v-if="error" class="alert alert-error">{{ error }}</div>

    <div v-if="showForm" class="compra-form">
      <div class="card">
        <h2>Registrar Compra de Stock</h2>
        <div class="form-grid">
          <div class="form-group">
            <label>Proveedor / Editorial</label>
            <select v-model="compra.id_proveedor">
              <option value="" disabled>Seleccionar</option>
              <option v-for="p in proveedores" :key="p.id_proveedor" :value="p.id_proveedor">{{ p.razon_social }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>Método de pago</label>
            <select v-model="compra.id_metodo_pago">
              <option value="" disabled>Seleccionar</option>
              <option v-for="m in metodosPago" :key="m.id_metodo_pago" :value="m.id_metodo_pago">{{ m.nombre }}</option>
            </select>
          </div>
        </div>

        <div class="buscador-producto">
          <input v-model="busquedaProd" placeholder="Buscar libro o producto por nombre o código..." class="search-input" />
          <div class="resultados" v-if="busquedaProd && resultados.length">
            <div v-for="p in resultados" :key="p.id_producto" class="resultado-item" @click="agregarProducto(p)">
              <span class="rp-nombre"><strong>{{ p.nombre }}</strong></span>
              <span class="rp-precio">S/ {{ formatPrecio(p.precio_venta) }}</span>
            </div>
          </div>
        </div>

        <table class="table" v-if="carrito.length">
          <thead>
            <tr>
              <th class="col-prod">Producto / Libro</th>
              <th class="num col-precio">Precio Compra</th>
              <th class="num col-cant">Cantidad</th>
              <th class="num col-subtotal">Subtotal</th>
              <th class="col-accion"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in carrito" :key="item.id_producto">
              <td class="col-prod">{{ item.nombre }}</td>
              <td class="num col-precio">
                <input type="number" v-model.number="item.precio" min="0" step="0.01" class="input-precio" @input="recalcular" />
              </td>
              <td class="num col-cant">
                <input type="number" v-model.number="item.cantidad" min="1" class="input-cant" @input="recalcular" />
              </td>
              <td class="num col-subtotal">S/ {{ formatPrecio(item.subtotal) }}</td>
              <td class="col-accion">
                <button class="btn-sm btn-delete" @click="quitarProducto(idx)">&times;</button>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" class="total-label">TOTAL</td>
              <td class="num total-cant">{{ carrito.reduce((s, i) => s + i.cantidad, 0) }}</td>
              <td class="num total-valor">S/ {{ formatPrecio(total) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>

        <div class="form-actions" v-if="carrito.length">
          <button class="btn btn-secondary" @click="cancelarCompra">Cancelar</button>
          <button class="btn btn-primary" @click="confirmarCompra" :disabled="cargando">
            {{ cargando ? 'Registrando...' : 'Confirmar Compra' }}
          </button>
        </div>
        <div class="form-actions" v-else>
          <button class="btn btn-secondary" @click="cancelarCompra">Cancelar</button>
        </div>
      </div>
    </div>

    <div class="card" v-else>
      <table class="table" v-if="items.length">
        <thead>
          <tr>
            <th class="col-id">#</th>
            <th class="col-proveedor">Proveedor / Editorial</th>
            <th class="num col-total">Total</th>
            <th class="col-fecha">Fecha</th>
            <th class="col-estado">Estado</th>
            <th class="col-detalle"></th>
            <th class="col-accion">Acción</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="c in items" :key="c.id_compra">
            <tr>
              <td class="col-id">{{ c.id_compra }}</td>
              <td class="col-proveedor"><strong>{{ c.proveedor?.razon_social || c.proveedor?.nombre || '—' }}</strong></td>
              <td class="num col-total">S/ {{ formatPrecio(c.total) }}</td>
              <td class="col-fecha">{{ formatFecha(c.fecha) }}</td>
              <td class="col-estado"><span class="badge" :class="c.estado === 'ANULADA' ? 'badge-danger' : 'badge-success'">{{ c.estado === 'ANULADA' ? 'Anulado' : 'Activo' }}</span></td>
              <td class="col-detalle">
                <button class="btn-sm btn-outline" @click="toggleDetalle(c.id_compra)">
                  {{ detalleId === c.id_compra ? 'Ocultar' : 'Detalle' }}
                </button>
              </td>
              <td class="col-accion">
                <button v-if="c.estado !== 'ANULADA'" class="btn-sm btn-delete" @click="anularCompra(c.id_compra)">Anular</button>
              </td>
            </tr>
            <tr v-if="detalleId === c.id_compra" class="detalle-row">
              <td colspan="7" class="detalle-cell">
                <div class="detalle-header">
                  <strong>Proveedor:</strong> {{ c.proveedor?.razon_social || c.proveedor?.nombre || '—' }}
                  &nbsp;·&nbsp;
                  <strong>Método pago:</strong> {{ c.metodo_pago?.nombre || '—' }}
                </div>
                <table class="table table-detalle">
                  <thead>
                    <tr>
                      <th class="dp-prod">Producto / Libro</th>
                      <th class="num dp-cant">Cantidad</th>
                      <th class="num dp-precio">Precio Unitario</th>
                      <th class="num dp-subtotal">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="d in (c.detalles || c.detalle || [])" :key="d.id_compra_detalle || d.id">
                      <td class="dp-prod">{{ d.producto?.nombre || d.producto_nombre || d.nombre_producto || '—' }}</td>
                      <td class="num dp-cant">{{ d.cantidad }}</td>
                      <td class="num dp-precio">S/ {{ formatPrecio(d.precio_unitario || d.precio || d.precio_venta) }}</td>
                      <td class="num dp-subtotal">S/ {{ formatPrecio(d.subtotal ?? (d.cantidad * (d.precio_unitario || d.precio || d.precio_venta))) }}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
      <div v-else class="empty-state">No hay compras registradas en la librería</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../services/api'

const items = ref([])
const proveedores = ref([])
const metodosPago = ref([])
const productos = ref([])
const error = ref('')
const cargando = ref(false)
const showForm = ref(false)
const busquedaProd = ref('')
const carrito = ref([])
const total = ref(0)
const compra = ref({ id_proveedor: '', id_metodo_pago: '' })
const detalleId = ref(null)

function formatPrecio(n) { return Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 }) }
function formatFecha(f) {
  if (!f) return '—'
  return new Date(f).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const resultados = computed(() => {
  if (!busquedaProd.value) return []
  const q = busquedaProd.value.toLowerCase()
  return productos.value.filter(p =>
    p.nombre.toLowerCase().includes(q) ||
    (p.sku || '').toLowerCase().includes(q)
  ).slice(0, 15)
})

function agregarProducto(p) {
  const existente = carrito.value.find(x => x.id_producto === p.id_producto)
  if (existente) {
    existente.cantidad++
  } else {
    carrito.value.push({
      id_producto: p.id_producto,
      nombre: p.nombre,
      precio: Number(p.precio_compra || p.precio_venta || 0),
      cantidad: 1,
      subtotal: Number(p.precio_compra || p.precio_venta || 0),
    })
  }
  recalcular()
  busquedaProd.value = ''
}

function quitarProducto(idx) { carrito.value.splice(idx, 1); recalcular() }

function recalcular() {
  let t = 0
  carrito.value.forEach(i => { i.subtotal = i.precio * i.cantidad; t += i.subtotal })
  total.value = t
}

function toggleDetalle(id) {
  detalleId.value = detalleId.value === id ? null : id
}

async function cargar() {
  error.value = ''
  try {
    const [comprasRes, provRes, metodosRes, prodRes] = await Promise.all([
      api.compras.get({ include_details: true }),
      api.proveedores().get({ all: true }),
      api.metodosPago().get(),
      api.productos().get({ all: true }),
    ])
    const cData = comprasRes.data
    items.value = (cData.data || cData)
      .sort((a, b) => new Date(b.fecha || b.created_at) - new Date(a.fecha || a.created_at))
    const pData = provRes.data
    proveedores.value = Array.isArray(pData) ? pData : (pData.data || [])
    const mData = metodosRes.data
    metodosPago.value = Array.isArray(mData) ? mData : (mData.data || [])
    const prData = prodRes.data
    productos.value = Array.isArray(prData) ? prData : (prData.data || [])
  } catch (e) {
    error.value = 'Error: ' + (e.response?.data?.message || e.message)
    console.error(e)
  }
}

function cancelarCompra() {
  showForm.value = false; carrito.value = []; total.value = 0
  compra.value = { id_proveedor: '', id_metodo_pago: '' }
}

async function confirmarCompra() {
  if (!carrito.value.length) return
  cargando.value = true; error.value = ''
  const payload = {
    proveedor_id: compra.value.id_proveedor || null,
    metodo_pago_id: compra.value.id_metodo_pago || null,
    detalles: carrito.value.map(i => ({ id_producto: i.id_producto, producto_id: i.id_producto, cantidad: i.cantidad, precio_unitario: i.precio })),
  }
  console.log('Registrando compra:', JSON.stringify(payload, null, 2))
  try {
    await api.compras.registrar(payload)
    cancelarCompra(); await cargar()
  } catch (e) {
    const msj = e.response?.data?.message || e.message
    const errs = e.response?.data?.errors ? JSON.stringify(e.response.data.errors) : ''
    error.value = 'Error: ' + msj + (errs ? ' | ' + errs : '')
  }
  cargando.value = false
}

async function anularCompra(id) {
  if (confirm('¿Anular esta compra?')) {
    try { await api.compras.anular(id); await cargar() }
    catch (e) { error.value = 'Error: ' + (e.response?.data?.message || e.message) }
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
  padding: 24px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  border: 1px solid #e2e8f0;
  margin-bottom: 24px;
}

.card h2 {
  font-size: 17px;
  color: #0f172a;
  margin: 0 0 18px;
  font-weight: 700;
}

.alert {
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 16px;
}

.alert-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 13.5px;
  font-weight: 600;
  color: #334155;
}

.form-group select,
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

.form-group select:focus,
.form-group input:focus {
  background: #ffffff;
  border-color: #1e293b;
  box-shadow: 0 0 0 3px rgba(30, 41, 59, 0.12);
}

.buscador-producto {
  position: relative;
  margin-bottom: 18px;
}

.search-input {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  color: #0f172a;
  background: #ffffff;
  transition: border-color 0.18s, box-shadow 0.18s;
}

.search-input:focus {
  border-color: #1e293b;
  box-shadow: 0 0 0 3px rgba(30, 41, 59, 0.12);
}

.resultados {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  max-height: 240px;
  overflow-y: auto;
  z-index: 10;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.12);
  margin-top: 4px;
}

.resultado-item {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 10px 14px;
  cursor: pointer;
  border-bottom: 1px solid #f1f5f9;
}

.resultado-item:last-child {
  border: none;
}

.resultado-item:hover {
  background: #f8fafc;
}

.rp-nombre {
  flex: 1;
  font-size: 14px;
  color: #0f172a;
}

.rp-precio {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
  font-variant-numeric: tabular-nums;
}

/* === Tabla del carrito y listado === */
.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.table th {
  text-align: left;
  padding: 13px 16px;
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
  padding: 13px 16px;
  border-bottom: 1px solid #f1f5f9;
  color: #0f172a;
  white-space: nowrap;
}

.table tbody tr:hover {
  background: #f8fafc;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.col-prod { min-width: 160px; }
.col-precio { min-width: 110px; text-align: right; }
.col-cant { min-width: 100px; text-align: right; }
.col-subtotal { min-width: 110px; text-align: right; }
.col-accion { min-width: 70px; text-align: right; }

.col-id { min-width: 50px; width: 50px; }
.col-proveedor { min-width: 120px; }
.col-total { min-width: 100px; font-weight: 600; }
.col-fecha { min-width: 130px; }
.col-estado { min-width: 80px; }
.col-detalle { min-width: 80px; text-align: center; }

.input-precio {
  width: 100px;
  padding: 6px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  text-align: right;
  font-size: 14px;
  color: #0f172a;
  background: #f8fafc;
  outline: none;
  font-variant-numeric: tabular-nums;
}

.input-precio:focus {
  background: #ffffff;
  border-color: #1e293b;
}

.input-cant {
  width: 70px;
  padding: 6px 8px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  text-align: center;
  font-size: 14px;
  color: #0f172a;
  background: #f8fafc;
  outline: none;
  font-variant-numeric: tabular-nums;
}

.input-cant:focus {
  background: #ffffff;
  border-color: #1e293b;
}

tfoot td {
  border-bottom: none;
  border-top: 1.5px solid #cbd5e1;
  padding-top: 16px;
  background-color: #f8fafc;
}

.total-label {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.total-cant {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.total-valor {
  font-size: 19px;
  font-weight: 800;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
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

.btn-sm {
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s;
}

.btn-outline {
  background: #ffffff;
  color: #1e293b;
  border-color: #cbd5e1;
}

.btn-outline:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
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

.badge {
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.badge-success {
  background: #f0fdf4;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.badge-danger {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

/* === Fila expandible de detalle === */
.detalle-row .detalle-cell {
  padding: 0 16px 16px;
  background: #f8fafc;
}

.detalle-header {
  padding: 12px 4px 10px;
  font-size: 13px;
  color: #334155;
}

.table-detalle {
  margin: 0;
  background: #ffffff;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}

.table-detalle th {
  padding: 10px 14px;
  font-size: 11px;
  background: #f1f5f9;
  white-space: nowrap;
  color: #475569;
  border-bottom: 1px solid #cbd5e1;
}

.table-detalle td {
  padding: 8px 14px;
  font-size: 13px;
  border-bottom: 1px solid #f1f5f9;
  white-space: nowrap;
}

.dp-prod { min-width: 160px; }
.dp-cant { min-width: 80px; text-align: right; }
.dp-precio { min-width: 100px; text-align: right; }
.dp-subtotal { min-width: 110px; text-align: right; }
</style>