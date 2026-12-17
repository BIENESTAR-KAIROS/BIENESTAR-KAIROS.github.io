<script setup lang="ts">
import SessionNotice from '~/components/global/SessionNotice.vue'
</script>

<template>
  <NuxtPwaManifest />
  <NuxtLayout>
    <NuxtRouteAnnouncer />
    <NuxtPage />
  </NuxtLayout>
  <SessionNotice />
</template>
