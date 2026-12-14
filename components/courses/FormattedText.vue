<script setup lang="ts">
const props = defineProps<{ text: string }>()
// Only supported marks become elements. All participant-facing text is escaped by Vue.
const rows = computed(() =>
  props.text.split('\n').map((line) => ({
    tag: line.startsWith('## ') ? 'h4' : line.startsWith('- ') ? 'li' : 'p',
    parts: line
      .replace(/^(## |- )/, '')
      .split(/(\*\*[^*]+\*\*|_[^_]+_)/g)
      .map((s, i) => ({
        tag: i % 2 ? (s.startsWith('_') ? 'em' : 'strong') : 'span',
        text: i % 2 ? s.replace(/^(_|\*\*)|(_|\*\*)$/g, '') : s,
      })),
  })),
)
const groups = computed(() => {
  const result: { list: boolean; lines: typeof rows.value }[] = []
  for (const row of rows.value) {
    const last = result.at(-1)
    if (last?.list && row.tag === 'li') last.lines.push(row)
    else result.push({ list: row.tag === 'li', lines: [row] })
  }
  return result
})
</script>
<template>
  <component
    :is="group.list ? 'ul' : 'div'"
    v-for="(group, i) in groups"
    :key="i"
    class="formatted"
  >
    <component :is="line.tag" v-for="(line, j) in group.lines" :key="j"
      ><component :is="part.tag" v-for="(part, k) in line.parts" :key="k">{{
        part.text
      }}</component></component
    >
  </component>
</template>
<style scoped>
.formatted {
  white-space: pre-wrap;
  line-height: 1.65;
  min-height: 1em;
  overflow-wrap: anywhere;
}
ul.formatted {
  padding-left: 1.5em;
}
h4 {
  font-size: 1.15rem;
}
</style>
