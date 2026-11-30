# Frontend Librería

Interfaz web para la gestión de inventario, ventas y compras de una librería. Desarrollada con Vue 3, Vite, Pinia y Vue Router.

## Requisitos

- Node.js 18+
- npm
- Backend API Librería en ejecución

## Instalación

1. Clonar el repositorio y entrar al directorio:

```bash
git clone [https://github.com/Lorena20678/SISTEMA-PAPELERIA-FRONTEND.git](https://github.com/Lorena20678/SISTEMA-PAPELERIA-FRONTEND.git) frontend-libreria
cd frontend-libreria
```

2. Instalar dependencias:

```bash
npm install
```

3. Configurar el proxy del backend en `vite.config.js`:

```javascript
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "[http://127.0.0.1:8000](http://127.0.0.1:8000)", // URL del backend Laravel
        changeOrigin: true,
      },
    },
  },
});
```

Si usas Laravel Herd u otro dominio local, ajusta el `target` según corresponda (ej.: `http://api-libreria.test`).

4. Iniciar el servidor de desarrollo:

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

## Compilar para producción

```bash
npm run build
```

Los archivos compilados se generan en la carpeta `dist/`.

## Credenciales de ingreso

- **Email:** `admin@libreria.com`
- **Password:** `admin123`

Estas credenciales se crean automáticamente al ejecutar los seeders del backend.

## Estructura del proyecto

```text
src/
  components/     - Componentes reutilizables (Sidebar, Modal)
  router/         - Configuración de rutas
  services/       - Cliente Axios para la API
  stores/         - Estado global con Pinia (auth)
  views/          - Vistas del sistema
    Login.vue
    Dashboard.vue    - Layout con sidebar
    Home.vue         - Panel principal con resúmenes
    Categorias.vue   - CRUD categorías
    Productos.vue    - CRUD productos
    Clientes.vue     - CRUD clientes
    Proveedores.vue  - CRUD proveedores
    Ventas.vue       - Registro y listado de ventas
    Compras.vue      - Registro y listado de compras
```

## Funcionalidades

- Autenticación con token Bearer (Laravel Sanctum)
- Dashboard con resumen de inventario, ventas del día, productos más vendidos, alertas de stock y últimas ventas
- CRUD completo: Categorías, Productos, Clientes, Proveedores
- Registro de Ventas con búsqueda de productos, carrito acumulador, precio editable y selección de cliente/método de pago
- Registro de Compras a proveedores con el mismo patrón de carrito
- Detalle expandible en ventas y compras para ver los productos de cada transacción
- Anulación de ventas y compras
- Diseño responsive con sidebar fijo

## Versiones

- **v1.0.0** (30/11/2026): Versión inicial limpia del frontend en Vue 3 y Vite conectado a la API del sistema de librería.
