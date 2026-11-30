<template>
  <div class="home">
    <div class="page-header">
      <div>
        <h1>Dashboard Librería</h1>
        <p class="text-muted">Bienvenido, {{ authStore.userName }}</p>
      </div>
      <div class="ventas-hoy">
        <span class="vh-label">Ventas hoy</span>
        <span class="vh-valor" v-if="ventasHoy !== null">S/ {{ formatCurrency(ventasHoy) }}</span>
        <span class="vh-valor" v-else>—</span>
      </div>
    </div>

    <div class="error-msg" v-if="error">{{ error }}</div>

    <!-- STATS SUPERIORES -->
    <div class="stats-grid">
      <div class="stat-card stat-productos">
        <span class="stat-value">{{ stats.productos }}</span>
        <span class="stat-label">Libros y Productos</span>
      </div>
      <div class="stat-card stat-clientes">
        <span class="stat-value">{{ stats.clientes }}</span>
        <span class="stat-label">Clientes</span>
      </div>
      <div class="stat-card stat-proveedores">
        <span class="stat-value">{{ stats.proveedores }}</span>
        <span class="stat-label">Proveedores / Editoriales</span>
      </div>
      <div class="stat-card stat-ventas">
        <span class="stat-value">S/ {{ formatCurrency(totalVentas) }}</span>
        <span class="stat-label">Total Ventas</span>
      </div>
    </div>

    <!-- GRÁFICO DE BARRAS DE VENTAS (ÚLTIMOS 7 DÍAS) -->
    <div class="card chart-card">
      <div class="card-title-row">
        <h2>Ingresos por Ventas (Últimos 7 Días)</h2>
        <span class="chart-tag">En Soles (S/)</span>
      </div>
      <div class="bar-chart" v-if="!cargando">
        <div v-for="dia in ventasPorDia" :key="dia.fecha" class="bar-col">
          <span class="bar-amount">S/ {{ dia.monto.toFixed(0) }}</span>
          <div class="bar-track">
            <div class="bar-fill" :style="{ height: dia.porcentaje + '%' }"></div>
          </div>
          <span class="bar-date">{{ dia.etiqueta }}</span>
        </div>
      </div>
      <div v-else class="empty-state">Cargando gráfico...</div>
    </div>

    <!-- GRID DE TARJETAS INFERIORES (2x2) -->
    <div class="dashboard-grid">
      <div class="card">
        <h2>Productos Más Vendidos</h2>
        <div v-if="cargando" class="empty-state">Cargando...</div>
        <div v-else-if="topProductos.length === 0" class="empty-state">Aún no hay ventas registradas</div>
        <div class="table-container" v-else>
          <table class="table">
            <thead>
              <tr>
                <th>Producto / Libro</th>
                <th class="num">Cant.</th>
                <th class="num">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, i) in topProductos" :key="item.id || i">
                <td><strong>{{ item.nombre }}</strong></td>
                <td class="num">{{ item.cantidad }}</td>
                <td class="num text-accent">S/ {{ formatCurrency(item.total) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>Alertas de Stock (≤ 5)</h2>
        <div v-if="cargando" class="empty-state">Cargando...</div>
        <div v-else-if="bajoStock.length === 0" class="empty-state">No hay productos con stock bajo</div>
        <div v-else class="stock-list">
          <div v-for="item in bajoStock" :key="item.id_producto" class="stock-item">
            <div class="stock-left">
              <span class="stock-name">{{ item.nombre }}</span>
              <span class="stock-sku" v-if="item.sku">ISBN/SKU: {{ item.sku }}</span>
            </div>
            <div class="stock-right">
              <span class="stock-badge">{{ item.stock_actual }} und.</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <h2>Últimas Ventas</h2>
        <div v-if="cargando" class="empty-state">Cargando...</div>
        <div v-else-if="ultimasVentas.length === 0" class="empty-state">Aún no hay ventas</div>
        <div class="table-container" v-else>
          <table class="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Cliente</th>
                <th class="num">Total</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="v in ultimasVentas" :key="v.id_venta">
                <td>{{ v.id_venta }}</td>
                <td>{{ v.cliente?.nombre || '—' }}</td>
                <td class="num text-accent">S/ {{ formatCurrency(v.total) }}</td>
                <td>{{ formatFecha(v.fecha) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>Resumen de Inventario</h2>
        <div v-if="cargando" class="empty-state">Cargando...</div>
        <div v-else class="resumen-grid">
          <div class="resumen-item">
            <span class="resumen-label">Valor total inventario</span>
            <span class="resumen-value text-accent">S/ {{ formatCurrency(resumen.valor_total || 0) }}</span>
          </div>
          <div class="resumen-item">
            <span class="resumen-label">Costo total compra</span>
            <span class="resumen-value">S/ {{ formatCurrency(resumen.costo_total || 0) }}</span>
          </div>
          <div class="resumen-item">
            <span class="resumen-label">Productos distintos</span>
            <span class="resumen-value">{{ resumen.total_productos || 0 }}</span>
          </div>
          <div class="resumen-item">
            <span class="resumen-label">Unidades en stock</span>
            <span class="resumen-value">{{ resumen.stock_total || 0 }}</span>
          </div>
          <div class="resumen-item">
            <span class="resumen-label">Productos con stock bajo</span>
            <span class="resumen-value text-danger">{{ bajoStock.length }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import api from '../services/api'

const authStore = useAuthStore()

const stats = ref({ productos: 0, clientes: 0, proveedores: 0, categorias: 0 })
const bajoStock = ref([])
const resumen = ref({})
const topProductos = ref([])
const totalVentas = ref(0)
const ventasHoy = ref(null)
const ultimasVentas = ref([])
const ventasActivas = ref([])
const cargando = ref(true)
const error = ref('')

function formatCurrency(n) {
  return Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatFecha(f) {
  if (!f) return '—'
  return new Date(f).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function extraer(r) {
  const d = r?.data
  return Array.isArray(d) ? d : (d?.data || [])
}

function hoy() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const ventasPorDia = computed(() => {
  const dias = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const etiqueta = d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' })
    const monto = ventasActivas.value
      .filter(v => (v.fecha || v.created_at || '').startsWith(iso))
      .reduce((s, v) => s + Number(v.total || 0), 0)
    dias.push({ fecha: iso, etiqueta, monto })
  }
  const max = Math.max(...dias.map(d => d.monto), 1)
  return dias.map(d => ({ ...d, porcentaje: Math.max((d.monto / max) * 100, d.monto > 0 ? 12 : 4) }))
})

async function loadDashboard() {
  error.value = ''
  try {
    const [productosRes, clientesRes, proveedoresRes, categoriasRes, ventasRes] = await Promise.all([
      api.productos().get({ all: true }),
      api.clientes().get({ all: true }),
      api.proveedores().get({ all: true }),
      api.categorias().get({ all: true }),
      api.ventas.get({ include_details: true }),
    ])

    const productos = extraer(productosRes)
    const clientes = extraer(clientesRes)
    const proveedores = extraer(proveedoresRes)
    const categorias = extraer(categoriasRes)
    const ventas = extraer(ventasRes)

    stats.value = {
      productos: productos.length,
      clientes: clientes.length,
      proveedores: proveedores.length,
      categorias: categorias.length,
    }

    ventasActivas.value = ventas.filter(v => v.estado !== 'ANULADA')

    const hoyStr = hoy()
    let total = 0
    let hoyTotal = 0
    const aggr = {}
    const prodMap = {}

    productos.forEach(p => {
      const pid = p.id_producto || p.id
      prodMap[pid] = p.nombre
    })

    function nombreProd(d) {
      return d.producto?.nombre || d.nombre_producto || d.nombre || prodMap[d.id_producto || d.producto_id] || '—'
    }

    ventasActivas.value.forEach(v => {
      const monto = Number(v.total || 0)
      total += monto
      const f = (v.fecha || v.created_at || '').substring(0, 10)
      if (f === hoyStr) hoyTotal += monto

      const detalles = v.detalles || v.detalle || v.productos || v.items || []
      detalles.forEach(d => {
        const cant = Number(d.cantidad || d.cant || 1)
        const subtotal = Number(d.subtotal || d.total || (cant * Number(d.precio_unitario || d.precio || d.precio_venta || 0)))
        const pid = d.id_producto || d.producto_id
        if (!pid) return
        if (!aggr[pid]) aggr[pid] = { id: pid, nombre: nombreProd(d), cantidad: 0, total: 0 }
        aggr[pid].cantidad += cant
        aggr[pid].total += subtotal
      })
    })

    totalVentas.value = total
    ventasHoy.value = hoyTotal
    topProductos.value = Object.values(aggr).sort((a, b) => b.cantidad - a.cantidad).slice(0, 5)
    ultimasVentas.value = [...ventasActivas.value].sort((a, b) => new Date(b.fecha || b.created_at) - new Date(a.fecha || a.created_at)).slice(0, 5)

    try {
      const bajoRes = await api.inventario.bajoStock()
      const data = bajoRes?.data
      bajoStock.value = Array.isArray(data) ? data : (data?.data || data?.productos || [])
    } catch {
      bajoStock.value = productos.filter(p => Number(p.stock_actual || 0) <= 5)
    }

    try {
      const resumenRes = await api.inventario.resumen()
      const raw = resumenRes?.data || {}
      const inv = raw.resumen_inventario || {}
      const tra = raw.resumen_transacciones || {}
      resumen.value = {
        valor_total: inv.valor_inventario_venta || 0,
        costo_total: inv.valor_inventario_compra || 0,
        total_productos: inv.total_productos_activos || inv.total_productos_catalogo || productos.length,
        stock_total: inv.stock_fisico_total || productos.reduce((s, p) => s + Number(p.stock_actual || 0), 0),
        bajo_stock: bajoStock.value.length,
        total_ventas: tra.ventas_completadas_acumuladas || totalVentas.value,
      }
    } catch {
      const valor = productos.reduce((s, p) => s + Number(p.precio_venta || 0) * Number(p.stock_actual || 0), 0)
      const costo = productos.reduce((s, p) => s + Number(p.precio_compra || 0) * Number(p.stock_actual || 0), 0)
      const stock = productos.reduce((s, p) => s + Number(p.stock_actual || 0), 0)
      resumen.value = { valor_total: valor, costo_total: costo, total_productos: productos.length, stock_total: stock, bajo_stock: bajoStock.value.length, total_ventas: totalVentas.value }
    }
  } catch (e) {
    error.value = 'Error al cargar dashboard: ' + (e.response?.data?.message || e.message)
    console.error(e)
  }
  cargando.value = false
}

onMounted(loadDashboard)
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 24px;
  color: #0f172a;
  margin: 0;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.text-muted {
  color: #64748b;
  margin: 4px 0 0;
  font-size: 14px;
}

.ventas-hoy {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-left: 4px solid #0f172a;
  border-radius: 10px;
  padding: 12px 20px;
  text-align: right;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.vh-label {
  display: block;
  font-size: 11px;
  color: #64748b;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.vh-valor {
  display: block;
  font-size: 22px;
  font-weight: 800;
  color: #0f172a;
  margin-top: 2px;
  font-variant-numeric: tabular-nums;
}

.error-msg {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 16px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 18px;
  margin-bottom: 24px;
}

.stat-card {
  background: #ffffff;
  border-radius: 10px;
  padding: 20px 22px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  border: 1px solid #e2e8f0;
  border-left: 4px solid #475569;
}

.stat-productos { border-left-color: #0f172a; }
.stat-clientes { border-left-color: #334155; }
.stat-proveedores { border-left-color: #64748b; }
.stat-ventas { border-left-color: #2563eb; }

.stat-value {
  display: block;
  font-size: 24px;
  font-weight: 700;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}

.stat-label {
  display: block;
  font-size: 13px;
  color: #64748b;
  margin-top: 4px;
  font-weight: 500;
}

.chart-card {
  margin-bottom: 24px;
}

.card-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-title-row h2 {
  margin: 0;
}

.chart-tag {
  font-size: 12px;
  color: #475569;
  font-weight: 600;
  background: #f8fafc;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
}

.bar-chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 180px;
  padding-top: 20px;
  gap: 12px;
  border-bottom: 1px solid #e2e8f0;
}

.bar-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  justify-content: flex-end;
}

.bar-amount {
  font-size: 11px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 6px;
  font-variant-numeric: tabular-nums;
}

.bar-track {
  width: 42px;
  height: 120px;
  background: #f1f5f9;
  border-radius: 6px 6px 0 0;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}

.bar-fill {
  width: 100%;
  background: linear-gradient(180deg, #1e293b 0%, #334155 100%);
  border-radius: 6px 6px 0 0;
  transition: height 0.45s ease;
}

.bar-date {
  font-size: 12px;
  color: #64748b;
  margin-top: 8px;
  font-weight: 600;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
}

@media (max-width: 1100px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

.card {
  background: #ffffff;
  border-radius: 10px;
  padding: 24px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  border: 1px solid #e2e8f0;
  overflow: hidden;
}

.card h2 {
  font-size: 13.5px;
  color: #334155;
  margin: 0 0 16px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.empty-state {
  color: #64748b;
  font-size: 14px;
  text-align: center;
  padding: 32px 0;
}

.stock-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stock-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.stock-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stock-name {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.stock-sku {
  font-size: 11px;
  color: #64748b;
}

.stock-right {
  flex-shrink: 0;
}

.stock-badge {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.resumen-grid {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.resumen-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid #f1f5f9;
}

.resumen-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.resumen-label {
  font-size: 14px;
  color: #475569;
}

.resumen-value {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}

.table-container {
  width: 100%;
  overflow-x: auto;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.table th {
  text-align: left;
  padding: 10px 12px;
  font-weight: 700;
  color: #475569;
  border-bottom: 1.5px solid #cbd5e1;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background-color: #f8fafc;
}

.table td {
  padding: 10px 12px;
  border-bottom: 1px solid #f1f5f9;
  color: #0f172a;
  white-space: nowrap;
}

.table tbody tr:hover {
  background: #f8fafc;
}

.table .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.text-accent {
  color: #0f172a;
  font-weight: 700;
}

.text-danger {
  color: #991b1b;
  font-weight: 700;
}
</style>