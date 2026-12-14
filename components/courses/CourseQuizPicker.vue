<script setup lang="ts">
import type { CourseQuizOption } from '~/interfaces/courses/course.interface'
const props = withDefaults(
  defineProps<{
    options: CourseQuizOption[]
    requiredIds?: string[]
    assigning?: boolean
    readonly?: boolean
  }>(),
  { requiredIds: () => [] },
)
const selected = defineModel<string[]>({ default: () => [] })
const available = computed(() =>
  props.options.filter((q) => !props.requiredIds.includes(q.id)),
)
const titles = computed(
  () => new Map(props.options.map((q) => [q.id, q.title])),
)
const missing = computed(() =>
  selected.value.filter((id) => !titles.value.has(id)),
)
const total = computed(() => props.requiredIds.length + selected.value.length)
</script>
<template>
  <section class="quiz-picker">
    <h3>Cuestionarios vinculados</h3>
    <p v-if="total" class="my-2" role="status">
      {{
        total === 1
          ? '1 entrega obligatoria'
          : total + ' entregas obligatorias'
      }}. Se verifica la entrega sin usar las respuestas para calcular una
      calificación.
    </p>
    <ul v-if="requiredIds.length">
      <li v-for="(id, i) in requiredIds" :key="id">
        <v-icon size="small" icon="mdi-lock-outline" />
        {{ titles.get(id) ?? 'Cuestionario ' + (i + 1) + ' · No disponible' }}
      </li>
    </ul>
    <p v-if="requiredIds.some((id) => !titles.has(id))" role="alert">
      Activa los cuestionarios que faltan en tu institución o prepara una
      versión propia antes de asignar.
    </p>
    <template v-if="!readonly">
      <p v-if="assigning && requiredIds.length">
        Los requisitos publicados se mantienen en esta asignación.
      </p>
      <v-autocomplete
        class="mt-4"
        :model-value="selected.filter((id) => titles.has(id))"
        :label="
          assigning
            ? 'Agregar cuestionarios a esta asignación'
            : 'Vincular cuestionarios del catálogo'
        "
        :items="available"
        item-title="title"
        item-value="id"
        multiple
        chips
        closable-chips
        clear-on-select
        hide-selected
        clearable
        no-data-text="No hay más cuestionarios disponibles"
        @update:model-value="
          (values) => (selected = [...missing, ...(values ?? [])])
        "
      />
      <div v-for="(id, i) in missing" :key="id" class="course-actions">
        <p role="alert">Cuestionario {{ i + 1 }} no disponible</p>
        <v-btn
          variant="outlined"
          @click="selected = selected.filter((value) => value !== id)"
          >Quitar vínculo</v-btn
        >
      </div>
    </template>
  </section>
</template>
<style scoped>
.quiz-picker {
  border-top: 1px solid #ddd5e7;
  padding-top: 18px;
  margin-block: 22px;
  overflow-wrap: anywhere;
}
ul {
  list-style: none;
  padding: 0;
  margin-block: 14px;
}
li {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-block: 8px;
}
.quiz-picker :deep(.v-chip) {
  height: auto;
  min-height: 30px;
  white-space: normal;
  max-width: 100%;
  padding-block: 6px;
}
.quiz-picker :deep(.v-autocomplete__selection) {
  max-width: 100%;
}
</style>
