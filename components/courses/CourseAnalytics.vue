<script setup lang="ts">
import type {
  CourseContent,
  CourseAssignmentReport,
} from '~/interfaces/courses/course.interface'
import { percent } from './course-content'
const props = defineProps<{
  content: CourseContent
  report: CourseAssignmentReport
}>()
const inProgress = computed(() => props.report.started - props.report.completed)
const segments = computed(() => [
  {
    label: 'Pendientes',
    n: props.report.assigned - props.report.started,
    color: '#d8cde6',
  },
  { label: 'En curso', n: inProgress.value, color: '#80649f' },
  { label: 'Completados', n: props.report.completed, color: '#3c2f52' },
])
const modules = computed(() => {
  let index = 0,
    remaining = props.report.started
  return props.content.modules.map((m) => {
    for (let i = 0; i < m.lessons.length; i++) {
      remaining -= props.report.pending[index++] ?? 0
    }
    return { title: m.title, n: remaining }
  })
})
const pauses = computed(() => {
  const names = props.content.modules.flatMap((m) =>
    m.lessons.map((l) => l.title),
  )
  return Object.entries(props.report.pending)
    .map(([k, n]) => ({
      name: names[Number(k)]
        ? 'Lección ' + (Number(k) + 1) + ' · ' + names[Number(k)]
        : 'Cierre del curso',
      n,
    }))
    .sort((a, b) => b.n - a.n)
})
const days = computed(() =>
  Object.entries(props.report.timeline).sort(([a], [b]) => a.localeCompare(b)),
)
</script>
<template>
  <div class="metrics">
    <div
      v-for="(value, key) in {
        'Personas asignadas': report.assigned,
        'En curso': inProgress,
        Completados: report.completed,
        Finalización: percent(report.completed, report.assigned) + ' %',
      }"
      :key="key"
      class="course-panel"
    >
      <span>{{ key }}</span
      ><strong>{{ value }}</strong>
    </div>
  </div>
  <section class="course-panel">
    <h2>Estado del curso</h2>
    <div class="segments" aria-hidden="true">
      <div
        v-for="s in segments"
        :key="s.label"
        :style="{ flex: s.n, background: s.color }"
      />
    </div>
    <div class="legend">
      <span v-for="s in segments" :key="s.label"
        ><i :style="{ background: s.color }" />{{ s.label }} ·
        <strong>{{ s.n }}</strong></span
      >
    </div>
  </section>
  <div class="charts">
    <section class="course-panel">
      <h2>Avance por módulo</h2>
      <p>Personas que recorrieron todas las lecciones del módulo.</p>
      <div v-for="(m, i) in modules" :key="i" class="bar">
        {{ i + 1 }}. {{ m.title }} ·
        <strong>{{ m.n }} de {{ report.assigned }}</strong
        ><v-progress-linear
          rounded
          height="9"
          :aria-label="m.title"
          :model-value="percent(m.n, report.assigned)"
        />
      </div>
    </section>
    <section class="course-panel">
      <h2>Finalizaciones por día</h2>
      <p>Hora de Ciudad de México</p>
      <p v-if="!days.length">Todavía nadie ha completado el curso.</p>
      <div v-for="[day, n] in days" :key="day" class="bar">
        {{
          day === 'unknown'
            ? 'Sin fecha registrada'
            : day.split('-').reverse().join('/')
        }}
        · <strong>{{ n }}</strong>
        <v-progress-linear
          rounded
          height="9"
          :aria-label="day"
          :model-value="percent(n, report.completed)"
        />
      </div>
    </section>
    <section class="course-panel">
      <h2>Dónde se quedaron</h2>
      <p>Próximo paso de quienes siguen en curso.</p>
      <p v-if="!pauses.length">No hay personas en curso.</p>
      <div v-for="(item, i) in pauses" :key="i" class="bar">
        {{ item.name }} · <strong>{{ item.n }}</strong
        ><v-progress-linear
          rounded
          height="9"
          :aria-label="item.name"
          :model-value="percent(item.n, inProgress)"
        />
      </div>
    </section>
    <section v-if="content.exam" class="course-panel">
      <h2>Evaluación de conocimientos</h2>
      <p v-if="!report.graded">Aún no hay intentos registrados.</p>
      <template v-else
        ><strong class="grade"
          >{{
            percent(
              report.correct,
              content.exam.questions.length * report.graded,
            )
          }}
          %</strong
        >
        <p>
          Promedio del último intento de {{ report.graded }}
          {{ report.graded === 1 ? 'persona' : 'personas' }}. Se aprueba con
          {{ content.exam.minimumPercent }} %.
        </p></template
      >
    </section>
  </div>
</template>
<style scoped>
.metrics,
.charts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.metrics strong,
.grade {
  font-size: 1.85rem;
  display: block;
  color: var(--course-accent);
}
.charts {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.metrics .course-panel,
.charts .course-panel {
  margin: 0;
}
.segments {
  height: 16px;
  border-radius: 20px;
  overflow: hidden;
  display: flex;
  margin: 14px 0;
}
.legend {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}
.legend i {
  display: inline-block;
  border-radius: 50%;
  width: 12px;
  height: 12px;
  margin-right: 6px;
}
.bar {
  margin-block: 14px;
}
.bar .v-progress-linear {
  margin-top: 6px;
}
@media (max-width: 900px) {
  .metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .charts {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
