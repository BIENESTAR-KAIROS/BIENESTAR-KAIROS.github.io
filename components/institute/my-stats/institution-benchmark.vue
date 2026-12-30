<script setup lang="ts">
import { statisticNumber as number } from '~/utils/translations/statistics-publication'

const props = defineProps<{
  own: number
  unit?: string
  mean?: number
  state: 'idle' | 'loading' | 'ready' | 'error'
  busy: boolean
  demo: boolean
}>()
defineEmits<{ compare: [] }>()

// Subtract the displayed means to avoid showing a gap between identical numbers.
const difference = computed(() => {
  if (props.mean === undefined) return ''
  const cents = (v: number) =>
    Math.sign(v) * Math.round((Math.abs(v) + Number.EPSILON) * 100)
  const delta = cents(props.own) - cents(props.mean)
  return (delta > 0 ? '+' : '') + number(delta / 100)
})
</script>
<template>
  <section class="box benchmark" aria-label="Comparación con la plataforma">
    <header>
      <div>
        <h3>Promedio de la plataforma</h3>
        <p>
          Incluye a tu institución. Cada puntaje válido tiene el mismo peso.
        </p>
      </div>
      <button
        type="button"
        :disabled="busy || state === 'loading'"
        @click="$emit('compare')"
      >
        {{
          state === 'loading'
            ? 'Comparando…'
            : state === 'ready'
              ? 'Actualizar comparación'
              : state === 'error'
                ? 'Reintentar'
                : 'Comparar con la plataforma'
        }}
      </button>
    </header>
    <div role="status" aria-atomic="true">
      <p v-if="state === 'loading'">
        Consultando el promedio {{ demo ? 'demo' : 'oficial del período' }}…
      </p>
      <p v-else-if="state === 'error'">
        No se pudo consultar el promedio. Vuelve a intentarlo en unos momentos.
      </p>
      <template v-else-if="state === 'ready'">
        <p v-if="mean === undefined">
          Promedio no disponible. Por privacidad, se necesitan al menos tres
          instituciones con este resultado en la misma revisión
          {{ demo ? 'demo' : 'y el mismo período oficial' }}.
        </p>
        <dl v-else>
          <div>
            <dt>Tu institución</dt>
            <dd>
              {{ number(own) }} <small>{{ unit }}</small>
            </dd>
          </div>
          <div>
            <dt>Plataforma · {{ demo ? 'Demo' : 'Oficial' }}</dt>
            <dd>
              {{ number(mean) }} <small>{{ unit }}</small>
            </dd>
          </div>
          <div>
            <dt>Diferencia con la plataforma</dt>
            <dd>
              {{ difference }}
              <small>{{ unit === '%' ? 'puntos porcentuales' : unit }}</small>
            </dd>
          </div>
        </dl>
      </template>
    </div>
  </section>
</template>
<style scoped>
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
header > div {
  flex: 1 1 290px;
}
.benchmark header button {
  color: var(--ink);
  background: white;
  border: 2px solid var(--line);
  border-radius: 999px;
  font-size: 14px;
}
[role='status'] > * {
  margin-top: 14px;
}
dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: 14px;
  padding: 16px;
  border-radius: 14px;
  background: var(--tint);
}
</style>
