<script setup lang="ts">
import SessionNotice from '~/components/global/SessionNotice.vue'
</script>

<template>
  <NuxtLayout>
    <NuxtRouteAnnouncer />
    <NuxtPage />
  </NuxtLayout>
  <SessionNotice />
</template>
