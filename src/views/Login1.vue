<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-header">
        <h1>Librería</h1>
        <p>Ingresa al sistema de gestión</p>
      </div>

      <div v-if="errorMessage" class="alert alert-error">
        {{ errorMessage }}
      </div>

      <form class="login-form" @submit.prevent="handleLogin">
        <div class="form-group">
          <label for="email">Correo electrónico</label>
          <input 
            id="email"
            type="email" 
            v-model="email" 
            placeholder="escriba su correo..."
            required
          />
        </div>

        <div class="form-group">
          <label for="password">Contraseña</label>
          <input 
            id="password"
            type="password" 
            v-model="password" 
            placeholder="escriba su contraseña..."
            required
          />
        </div>

        <button type="submit" class="btn btn-primary">
          Ingresar
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const email = ref('')
const password = ref('')
const errorMessage = ref('')

function handleLogin() {
  errorMessage.value = ''

  const userEmail = email.value.trim()
  const userPassword = password.value.trim()

  if (!userEmail || !userPassword) {
    errorMessage.value = 'Por favor, complete todos los campos.'
    return
  }

  // Validación exacta de credenciales
  if (userEmail !== 'admin@libreria.com' || userPassword !== 'admin123') {
    errorMessage.value = 'Acceso denegado: Credenciales incorrectas o usuario no registrado.'
    return
  }

  // Guardar estado de autenticación
  localStorage.setItem('isAuthenticated', 'true')
  localStorage.setItem('user', JSON.stringify({ email: userEmail, role: 'admin' }))

  // Redirección directa y respaldo con router
  try {
    router.push('/')
  } catch (e) {
    window.location.href = '/'
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #c4a79f;
  padding: 20px;
}

.login-card {
  background: #ffffff;
  padding: 40px;
  border-radius: 16px;
  border: 1px solid #e5d8cf;
  box-shadow: 0 20px 40px rgba(45, 39, 36, 0.08);
  width: 100%;
  max-width: 420px;
}

.login-header {
  text-align: center;
  margin-bottom: 28px;
}

.login-header h1 {
  font-size: 26px;
  color: #524741;
  font-weight: 700;
  margin-bottom: 8px;
}

.login-header p {
  color: #8e837c;
  font-size: 14px;
}

.alert {
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 20px;
  text-align: center;
  font-weight: 600;
}

.alert-error {
  background: #fdf2f0;
  color: #c0392b;
  border: 1px solid #f8d7da;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #524741;
  margin-bottom: 6px;
}

.form-group input {
  width: 100%;
  padding: 12px 14px;
  border: 1.5px solid #e5d8cf;
  border-radius: 10px;
  font-size: 14px;
  outline: none;
  color: #423833;
}

.btn {
  width: 100%;
  padding: 12px 20px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary {
  background: #C87968;
  color: #ffffff;
}

.btn-primary:hover {
  background: #b56756;
}
</style>