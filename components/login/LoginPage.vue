<script setup lang="ts">
import AuthShell from '../global/AuthShell.vue'
import LoginForm from './LoginForm.vue'
</script>

<template>
  <AuthShell
    title="Tu bienestar es la razón de todo esto."
    description="KAIROS te acompaña a ti y al equipo de bienestar de tu institución, respetando la privacidad de cada persona."
  >
    <LoginForm />
  </AuthShell>
</template>
