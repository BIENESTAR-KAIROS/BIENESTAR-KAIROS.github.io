<script setup lang="ts">
import StudentPreviewBanner from '~/components/admin/institutions/StudentPreviewBanner.vue'
import { useAuthStore } from '~/store/auth'
import AppBarUser from '~/components/global/AppBarUser.vue'
import NavBarUser from '~/components/global/NavBarUser.vue'
import EntryStatisticsPrompt from '~/components/user/privacy/EntryStatisticsPrompt.vue'
import { useOptionalStatistics } from '~/store/optional-statistics'

const auth = useAuthStore()
const route = useRoute()
const statistics = useOptionalStatistics()
const canAsk = computed(
  () => route.path.startsWith('/user/') && statistics.eligible,
)
</script>
<template>
  <v-app>
    <v-main>
      <AppBarUser />
      <NavBarUser />
      <StudentPreviewBanner />
      <EntryStatisticsPrompt v-if="canAsk" :key="auth.expiresAt" />
      <NuxtPage
        :key="`${auth.institutionContextMode}:${auth.activeInstitute?._id ?? 'self'}`"
      />
    </v-main>
  </v-app>
</template>
