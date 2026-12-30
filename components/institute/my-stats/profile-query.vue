<script setup lang="ts">
import { usePublicationStats } from './use-publication-stats'
import { useDemoStats } from './use-demo-stats'
import { formatPeriodInstant } from '~/utils/helpers/statistics-period-time'
import ProfileRanking from './profile-ranking.vue'

// The parent remounts this scope when the origin or institution changes.
// Never start both readers or automatically fix an official publication.
const props = defineProps<{ demo: boolean; adminInstitution?: string }>()
const official = props.demo
  ? null
  : reactive(usePublicationStats(props.adminInstitution))
const synthetic = props.demo
  ? reactive(useDemoStats(props.adminInstitution))
  : null
const reader = official ?? synthetic!
const date = (instant: string) =>
  formatPeriodInstant(instant, 'America/Mexico_City')
const report = computed(() => official?.result?.report ?? synthetic?.report)
</script>
<template>
  <section
    class="box filters"
    aria-label="Seleccionar informe"
    :aria-busy="reader.loading || reader.consulting"
  >
    <p v-if="reader.loading" role="status">
      Verificando permisos y cuestionarios…
    </p>
    <template v-else>
      <p v-if="reader.loadError" role="alert">{{ reader.loadError }}</p>
      <p v-else-if="!reader.catalog.length" role="status">
        Esta institución aún no tiene cuestionarios compatibles publicados.
      </p>
      <p v-else-if="official && !official.closedPeriods.length" role="status">
        No hay períodos cerrados. Revisa los períodos de análisis en Mis
        configuraciones o consulta la demo.
      </p>
      <form v-else @submit.prevent="reader.consult">
        <div class="fields">
          <label
            >Cuestionario<select
              v-model="reader.questionnaireId"
              :disabled="reader.consulting"
            >
              <option
                v-for="item in reader.catalog"
                :key="item.id"
                :value="item.id"
              >
                {{ item.title }}{{ item.active ? '' : ' · Inactivo' }}
              </option>
            </select></label
          >
          <template v-if="official">
            <label
              >Período cerrado<select
                v-model="official.periodKey"
                :disabled="reader.consulting"
              >
                <option
                  v-for="p in official.closedPeriods"
                  :key="p.from"
                  :value="p.from"
                >
                  {{ date(p.from) }} → {{ date(p.until) }}
                </option>
              </select></label
            >
            <label
              >Revisión<select
                v-model="official.revisionMode"
                :disabled="reader.consulting"
              >
                <option value="current">
                  Actual ({{ official.selected?.revision }})
                </option>
                <option value="previous">Anterior</option>
              </select></label
            >
            <label v-if="official.revisionMode === 'previous'"
              >Número entre 0 y {{ official.selected?.revision }}
              <input
                v-model="official.previousRevision"
                required
                inputmode="numeric"
                maxlength="16"
                :disabled="reader.consulting"
                :aria-invalid="!official.revisionValid"
              />
            </label>
          </template>
        </div>
        <p v-if="official">
          <span v-if="official.selectedPeriod" class="interval">
            Desde {{ date(official.selectedPeriod.from) }} hasta
            {{ date(official.selectedPeriod.until) }}.
          </span>
          Hora de Ciudad de México, fin excluido.
          <strong
            >La primera consulta con datos suficientes fija el informe.</strong
          >
          Las respuestas tardías no lo modifican.
        </p>
        <div class="actions">
          <button
            type="submit"
            class="primary"
            :disabled="
              official
                ? !official.canConsult
                : reader.consulting || !reader.selected
            "
          >
            {{
              reader.consulting
                ? 'Consultando…'
                : demo
                  ? 'Consultar demo'
                  : 'Consultar informe oficial'
            }}
          </button>
          <span v-if="reader.consulting" role="status"
            >Verificando resultados…</span
          >
          <button v-else type="button" class="reload" @click="reader.load">
            Actualizar opciones
          </button>
        </div>
      </form>
      <button
        v-if="
          reader.loadError ||
          !reader.catalog.length ||
          (official && !official.closedPeriods.length)
        "
        type="button"
        class="reload"
        @click="reader.load"
      >
        Actualizar opciones
      </button>
      <p v-if="reader.queryError" role="alert">{{ reader.queryError }}</p>
      <p v-if="official?.result?.status === 'suppressed'" role="status">
        Informe protegido. No se muestran resultados ni conteos para evitar
        identificar grupos pequeños.
      </p>
      <p
        v-if="
          synthetic?.status &&
          !reader.queryError &&
          !synthetic.status.hasActiveGeneration
        "
        role="status"
      >
        Todavía no hay una generación activa para este cuestionario. Revisa la
        configuración demo con el equipo KAIROS.
      </p>
      <p
        v-if="
          synthetic?.status &&
          report &&
          ['queued', 'running', 'prepared'].includes(synthetic.status.jobState)
        "
        role="status"
      >
        Se prepara una nueva demo. Se muestra la última generación completa
        activa.
      </p>
    </template>
  </section>
  <ProfileRanking
    v-if="report && reader.selected"
    :report="report"
    :labels="reader.labels"
    :title="reader.selected.title"
    :admin-institution="adminInstitution"
  />
</template>
<style scoped>
.filters,
form {
  display: grid;
  gap: 14px;
  grid-template-columns: minmax(0, 1fr);
}
.fields {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
}
.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.interval {
  display: none;
}
@container (max-width: 900px) {
  .interval {
    display: block;
  }
}
.filters .reload {
  justify-self: start;
  padding: 0;
  text-decoration: underline;
  text-underline-offset: 4px;
}
</style>
