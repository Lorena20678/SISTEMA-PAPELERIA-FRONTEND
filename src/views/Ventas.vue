<template>
  <div class="page">
    <div class="page-header no-print">
      <h1>Ventas de Librería</h1>
      <div class="header-actions" v-if="!showForm">
        <button class="btn btn-outline" @click="exportarCSV" :disabled="!ventasFiltradas.length">
          Exportar Excel (CSV)
        </button>
        <button class="btn btn-primary" @click="showForm = true">+ Nueva Venta</button>
      </div>
    </div>

    <div v-if="error" class="alert alert-error no-print">{{ error }}</div>

    <!-- FORMULARIO NUEVA VENTA -->
    <div v-if="showForm" class="venta-form no-print">
      <div class="card">
        <h2>Registrar Nueva Venta</h2>
        <div class="form-grid">
          <div class="form-group">
            <label>Cliente</label>
            <select v-model="venta.id_cliente">
              <option value="">Público General (Sin cliente)</option>
              <option v-for="c in clientes" :key="c.id_cliente" :value="c.id_cliente">{{ c.nombre }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>Método de pago</label>
            <select v-model="venta.id_metodo_pago">
              <option value="" disabled>Seleccionar</option>
              <option v-for="m in metodosPago" :key="m.id_metodo_pago" :value="m.id_metodo_pago">{{ m.nombre }}</option>
            </select>
          </div>
        </div>

        <div class="buscador-producto">
          <label class="buscador-label">Buscar y agregar al carrito</label>
          <input v-model="busquedaProd" placeholder="Buscar libro o producto por nombre o código..." class="search-input" />
          <div class="resultados" v-if="busquedaProd && resultados.length">
            <div v-for="p in resultados" :key="p.id_producto" class="resultado-item" @click="agregarProducto(p)">
              <span class="rp-nombre"><strong>{{ p.nombre }}</strong></span>
              <span class="rp-precio">S/ {{ formatPrecio(p.precio_venta) }}</span>
              <span class="rp-stock" :class="{ low: (p.stock_actual || 0) <= 5 }">Stock: {{ p.stock_actual }}</span>
            </div>
          </div>
        </div>

        <div class="carrito-box">
          <div class="carrito-header">
            <h3>Carrito de Venta</h3>
            <span class="carrito-badge">{{ carrito.reduce((s, i) => s + i.cantidad, 0) }} ítem(s)</span>
          </div>

          <table class="table" v-if="carrito.length">
            <thead>
              <tr>
                <th class="col-prod">Producto / Libro</th>
                <th class="num col-precio">Precio</th>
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
                  <input type="number" v-model.number="item.cantidad" min="1" :max="item.stock_max" class="input-cant" @input="recalcular" />
                </td>
                <td class="num col-subtotal">S/ {{ formatPrecio(item.subtotal) }}</td>
                <td class="col-accion">
                  <button class="btn-sm btn-delete" @click="quitarProducto(idx)">&times;</button>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2" class="total-label">TOTAL A PAGAR</td>
                <td class="num total-cant">{{ carrito.reduce((s, i) => s + i.cantidad, 0) }}</td>
                <td class="num total-valor">S/ {{ formatPrecio(total) }}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>

          <div v-else class="carrito-vacio">
            El carrito está vacío. Busca un libro o producto arriba para agregarlo.
          </div>
        </div>

        <div class="form-actions">
          <button class="btn btn-secondary" @click="cancelarVenta">Cancelar</button>
          <button class="btn btn-primary" @click="confirmarVenta" :disabled="cargando || !carrito.length">
            {{ cargando ? 'Registrando...' : 'Confirmar Venta' }}
          </button>
        </div>
      </div>
    </div>

    <!-- LISTADO Y FILTROS DE VENTAS -->
    <div class="card no-print" v-else>
      <div class="filtros-bar">
        <input v-model="filtroTexto" placeholder="Buscar por # venta o cliente..." class="filtro-input" />
        <div class="filtro-fechas">
          <label>Desde:</label>
          <input type="date" v-model="fechaDesde" class="filtro-date" />
          <label>Hasta:</label>
          <input type="date" v-model="fechaHasta" class="filtro-date" />
          <button v-if="filtroTexto || fechaDesde || fechaHasta" class="btn-sm btn-secondary" @click="limpiarFiltros">Limpiar</button>
        </div>
      </div>

      <table class="table" v-if="ventasFiltradas.length">
        <thead>
          <tr>
            <th class="col-id">#</th>
            <th class="col-cliente">Cliente</th>
            <th class="num col-total">Total</th>
            <th class="col-fecha">Fecha</th>
            <th class="col-estado">Estado</th>
            <th class="col-detalle">Comprobante</th>
            <th class="col-accion">Acción</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="v in ventasFiltradas" :key="v.id_venta">
            <tr>
              <td class="col-id">{{ v.id_venta }}</td>
              <td class="col-cliente"><strong>{{ v.cliente?.nombre || 'Público General' }}</strong></td>
              <td class="num col-total">S/ {{ formatPrecio(v.total) }}</td>
              <td class="col-fecha">{{ formatFecha(v.fecha) }}</td>
              <td class="col-estado">
                <span class="badge" :class="v.estado === 'ANULADA' ? 'badge-danger' : 'badge-success'">
                  {{ v.estado === 'ANULADA' ? 'Anulado' : 'Activo' }}
                </span>
              </td>
              <td class="col-detalle">
                <button class="btn-sm btn-outline" @click="abrirTicket(v)">Ticket</button>
                <button class="btn-sm btn-secondary" style="margin-left: 6px;" @click="toggleDetalle(v.id_venta)">
                  {{ detalleId === v.id_venta ? 'Ocultar' : 'Detalle' }}
                </button>
              </td>
              <td class="col-accion">
                <button v-if="v.estado !== 'ANULADA'" class="btn-sm btn-delete" @click="anularVenta(v.id_venta)">Anular</button>
              </td>
            </tr>
            <tr v-if="detalleId === v.id_venta" class="detalle-row">
              <td colspan="7" class="detalle-cell">
                <div class="detalle-header">
                  <strong>Cliente:</strong> {{ v.cliente?.nombre || 'Público General' }} &nbsp;·&nbsp;
                  <strong>Método pago:</strong> {{ v.metodo_pago?.nombre || '—' }}
                </div>
                <table class="table table-detalle">
                  <thead>
                    <tr>
                      <th class="dp-prod">Producto / Libro</th>
                      <th class="num dp-cant">Cantidad</th>
                      <th class="num dp-precio">Precio</th>
                      <th class="num dp-subtotal">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="d in (v.detalles || v.detalle || [])" :key="d.id_venta_detalle || d.id">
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
      <div v-else class="empty-state">No se encontraron ventas con esos filtros</div>
    </div>

    <!-- MODAL DE TICKET / COMPROBANTE IMPRIMIBLE -->
    <div v-if="ticketVenta" class="modal-overlay" @click.self="ticketVenta = null">
      <div class="ticket-modal">
        <div id="area-impresion" class="ticket-paper">
          <div class="ticket-head">
            <h2>LIBRERÍA CENTRAL</h2>
            <p>RUC: 20601234567</p>
            <p>Jr. Real 450 - Huancayo</p>
            <div class="ticket-divider">----------------------------------------</div>
            <p><strong>BOLETA DE VENTA ELECTRÓNICA</strong></p>
            <p>N° B001-{{ String(ticketVenta.id_venta || '0001').padStart(6, '0') }}</p>
            <p>Fecha: {{ formatFecha(ticketVenta.fecha || new Date()) }}</p>
            <p>Cliente: {{ ticketVenta.cliente?.nombre || 'Público General' }}</p>
            <p>Pago: {{ ticketVenta.metodo_pago?.nombre || 'Efectivo' }}</p>
          </div>

          <div class="ticket-divider">----------------------------------------</div>
          <table class="ticket-table">
            <thead>
              <tr>
                <th align="left">Cant. Descripción</th>
                <th align="right">Importe</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(d, idx) in (ticketVenta.detalles || ticketVenta.detalle || [])" :key="idx">
                <td>{{ d.cantidad }} x {{ d.producto?.nombre || d.nombre || d.producto_nombre }}</td>
                <td align="right">S/ {{ formatPrecio(d.subtotal ?? (d.cantidad * (d.precio_unitario || d.precio || d.precio_venta))) }}</td>
              </tr>
            </tbody>
          </table>
          <div class="ticket-divider">----------------------------------------</div>

          <div class="ticket-totales">
            <div class="t-row">
              <span>OP. GRAVADA:</span>
              <span>S/ {{ formatPrecio(ticketVenta.total / 1.18) }}</span>
            </div>
            <div class="t-row">
              <span>IGV (18%):</span>
              <span>S/ {{ formatPrecio(ticketVenta.total - (ticketVenta.total / 1.18)) }}</span>
            </div>
            <div class="t-row t-grand">
              <span>TOTAL A PAGAR:</span>
              <span>S/ {{ formatPrecio(ticketVenta.total) }}</span>
            </div>
          </div>

          <div class="ticket-foot">
            <p>¡Gracias por su compra!</p>
            <p>Conserve su comprobante</p>
          </div>
        </div>

        <div class="ticket-actions no-print">
          <button class="btn btn-secondary" @click="ticketVenta = null">Cerrar</button>
          <button class="btn btn-primary" @click="imprimirTicket">Imprimir Ticket</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../services/api'

const items = ref([])
const clientes = ref([])
const metodosPago = ref([])
const productos = ref([])
const error = ref('')
const cargando = ref(false)
const showForm = ref(false)
const busquedaProd = ref('')
const carrito = ref([])
const total = ref(0)
const venta = ref({ id_cliente: '', id_metodo_pago: '' })
const detalleId = ref(null)

// Filtros y Ticket
const filtroTexto = ref('')
const fechaDesde = ref('')
const fechaHasta = ref('')
const ticketVenta = ref(null)

function formatPrecio(n) { return Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
function formatFecha(f) {
  if (!f) return '—'
  return new Date(f).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const ventasFiltradas = computed(() => {
  return items.value.filter(v => {
    const q = filtroTexto.value.toLowerCase().trim()
    const matchTexto = !q ||
      String(v.id_venta).includes(q) ||
      (v.cliente?.nombre || 'público general').toLowerCase().includes(q)

    const fechaVenta = (v.fecha || v.created_at || '').slice(0, 10)
    const matchDesde = !fechaDesde.value || (fechaVenta && fechaVenta >= fechaDesde.value)
    const matchHasta = !fechaHasta.value || (fechaVenta && fechaVenta <= fechaHasta.value)

    return matchTexto && matchDesde && matchHasta
  })
})

function limpiarFiltros() {
  filtroTexto.value = ''
  fechaDesde.value = ''
  fechaHasta.value = ''
}

function exportarCSV() {
  const cabeceras = ['ID Venta', 'Cliente', 'Metodo Pago', 'Total (S/)', 'Fecha', 'Estado']
  const filas = ventasFiltradas.value.map(v => [
    v.id_venta,
    `"${(v.cliente?.nombre || 'Publico General').replace(/"/g, '""')}"`,
    `"${(v.metodo_pago?.nombre || '—').replace(/"/g, '""')}"`,
    Number(v.total || 0).toFixed(2),
    formatFecha(v.fecha),
    v.estado || 'ACTIVO'
  ])

  const contenido = '\uFEFF' + [cabeceras.join(';'), ...filas.map(f => f.join(';'))].join('\n')
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', `Reporte_Ventas_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function abrirTicket(v) {
  ticketVenta.value = v
}

function imprimirTicket() {
  window.print()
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
    existente.cantidad = Math.min(existente.cantidad + 1, existente.stock_max)
  } else {
    carrito.value.push({
      id_producto: p.id_producto,
      nombre: p.nombre,
      precio: Number(p.precio_venta || 0),
      cantidad: 1,
      stock_max: p.stock_actual || 999,
      subtotal: Number(p.precio_venta || 0),
    })
  }
  recalcular()
  busquedaProd.value = ''
}

function quitarProducto(idx) { carrito.value.splice(idx, 1); recalcular() }

function recalcular() {
  let t = 0
  carrito.value.forEach(item => {
    item.subtotal = item.precio * item.cantidad
    t += item.subtotal
  })
  total.value = t
}

function toggleDetalle(id) {
  detalleId.value = detalleId.value === id ? null : id
}

async function cargar() {
  error.value = ''
  try {
    const [ventasRes, clientesRes, metodosRes, prodRes] = await Promise.all([
      api.ventas.get({ include_details: true }),
      api.clientes().get({ all: true }),
      api.metodosPago().get(),
      api.productos().get({ all: true }),
    ])
    const vData = ventasRes.data
    items.value = (vData.data || vData)
      .sort((a, b) => new Date(b.fecha || b.created_at) - new Date(a.fecha || a.created_at))
    const cData = clientesRes.data
    clientes.value = Array.isArray(cData) ? cData : (cData.data || [])
    const mData = metodosRes.data
    metodosPago.value = Array.isArray(mData) ? mData : (mData.data || [])
    const pData = prodRes.data
    productos.value = Array.isArray(pData) ? pData : (pData.data || [])
  } catch (e) {
    error.value = 'Error al cargar: ' + (e.response?.data?.message || e.message)
  }
}

function cancelarVenta() {
  showForm.value = false; carrito.value = []; total.value = 0
  venta.value = { id_cliente: '', id_metodo_pago: '' }
}

async function confirmarVenta() {
  if (!carrito.value.length) return
  cargando.value = true; error.value = ''
  const snapshotCarrito = JSON.parse(JSON.stringify(carrito.value))
  const snapshotTotal = total.value
  const clienteObj = clientes.value.find(c => c.id_cliente === venta.value.id_cliente)
  const metodoObj = metodosPago.value.find(m => m.id_metodo_pago === venta.value.id_metodo_pago)

  const payload = {
    id_cliente: venta.value.id_cliente || null,
    id_metodo_pago: venta.value.id_metodo_pago || null,
    detalles: carrito.value.map(i => ({ id_producto: i.id_producto, producto_id: i.id_producto, cantidad: i.cantidad, precio: i.precio })),
  }

  try {
    const res = await api.ventas.registrar(payload)
    const nuevaVentaId = res.data?.id_venta || res.data?.data?.id_venta || (items.value[0]?.id_venta ? items.value[0].id_venta + 1 : 1)
    cancelarVenta()
    await cargar()

    // Mostrar ticket automáticamente al finalizar venta
    ticketVenta.value = {
      id_venta: nuevaVentaId,
      fecha: new Date().toISOString(),
      cliente: clienteObj || { nombre: 'Público General' },
      metodo_pago: metodoObj || { nombre: 'Efectivo' },
      total: snapshotTotal,
      detalles: snapshotCarrito
    }
  } catch (e) {
    const msj = e.response?.data?.message || e.message
    const errs = e.response?.data?.errors ? JSON.stringify(e.response.data.errors) : ''
    error.value = 'Error: ' + msj + (errs ? ' | ' + errs : '')
  }
  cargando.value = false
}

async function anularVenta(id) {
  if (confirm('¿Anular esta venta?')) {
    try { await api.ventas.anular(id); await cargar() }
    catch (e) { error.value = 'Error al anular: ' + (e.response?.data?.message || e.message) }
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

.header-actions {
  display: flex;
  gap: 10px;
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

/* Filtros */
.filtros-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid #e2e8f0;
}

.filtro-input {
  flex: 1;
  min-width: 220px;
  padding: 9px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  color: #0f172a;
  background: #ffffff;
  outline: none;
  transition: border-color 0.18s, box-shadow 0.18s;
}

.filtro-input:focus {
  border-color: #1e293b;
  box-shadow: 0 0 0 3px rgba(30, 41, 59, 0.12);
}

.filtro-fechas {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  color: #334155;
  font-weight: 600;
}

.filtro-date {
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 13px;
  color: #0f172a;
  background: #f8fafc;
  outline: none;
}

.filtro-date:focus {
  background: #ffffff;
  border-color: #1e293b;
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
  color: #0f172a;
  background: #f8fafc;
  outline: none;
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
  margin-bottom: 20px;
}

.buscador-label {
  display: block;
  font-size: 13.5px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 6px;
}

.search-input {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 14px;
  color: #0f172a;
  background: #ffffff;
  outline: none;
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
  border-bottom: none;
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
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}

.rp-stock {
  font-size: 12px;
  color: #64748b;
}

.rp-stock.low {
  color: #991b1b;
  font-weight: 600;
}

.carrito-box {
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  overflow: hidden;
  background: #ffffff;
}

.carrito-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 18px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.carrito-header h3 {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: #0f172a;
}

.carrito-badge {
  background: #e2e8f0;
  color: #1e293b;
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.carrito-vacio {
  padding: 32px 18px;
  text-align: center;
  color: #64748b;
  font-size: 14px;
}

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
.col-precio, .col-subtotal { min-width: 110px; text-align: right; }
.col-cant { min-width: 100px; text-align: right; }
.col-accion { min-width: 70px; text-align: right; }
.col-id { width: 50px; }
.col-cliente { min-width: 120px; }
.col-total { min-width: 100px; font-weight: 600; }
.col-fecha { min-width: 130px; }
.col-estado { min-width: 80px; }
.col-detalle { min-width: 130px; text-align: center; }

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

.total-label, .total-cant {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.total-cant {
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

.btn-outline {
  background: #ffffff;
  color: #1e293b;
  border-color: #cbd5e1;
}

.btn-outline:hover:not(:disabled) {
  background: #f1f5f9;
  border-color: #94a3b8;
}

.btn-outline:disabled {
  opacity: 0.55;
  cursor: not-allowed;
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
  color: #475569;
  border-bottom: 1px solid #cbd5e1;
}

.table-detalle td {
  padding: 8px 14px;
  font-size: 13px;
  border-bottom: 1px solid #f1f5f9;
}

/* === MODAL DE TICKET === */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999;
  padding: 16px;
}

.ticket-modal {
  background: #ffffff;
  border-radius: 12px;
  padding: 20px;
  max-width: 380px;
  width: 100%;
  border: 1px solid #cbd5e1;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.22);
}

.ticket-paper {
  font-family: 'Courier New', Courier, monospace;
  color: #0f172a;
  font-size: 12px;
  line-height: 1.4;
  padding: 12px;
  background: #f8fafc;
  border: 1px dashed #94a3b8;
}

.ticket-head { text-align: center; }
.ticket-head h2 { margin: 0 0 4px; font-size: 16px; font-weight: 800; }
.ticket-head p { margin: 2px 0; }
.ticket-divider { margin: 8px 0; text-align: center; overflow: hidden; white-space: nowrap; }
.ticket-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.ticket-table th { border-bottom: 1px dashed #94a3b8; padding-bottom: 4px; }
.ticket-table td { padding: 4px 0; vertical-align: top; }
.ticket-totales { margin-top: 6px; }
.t-row { display: flex; justify-content: space-between; margin: 3px 0; }
.t-grand { font-weight: 800; font-size: 14px; border-top: 1px dashed #94a3b8; padding-top: 6px; margin-top: 6px; }
.ticket-foot { text-align: center; margin-top: 14px; font-size: 11px; }
.ticket-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px; }

@media print {
  body * { visibility: hidden; }
  #area-impresion, #area-impresion * { visibility: visible; }
  #area-impresion { position: fixed; left: 0; top: 0; width: 80mm; border: none; background: #fff; }
}
</style>