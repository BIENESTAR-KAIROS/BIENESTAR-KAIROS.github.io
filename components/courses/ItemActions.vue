<script setup lang="ts" generic="T">
const props = defineProps<{
  items: T[]
  index: number
  label: string
  minimum?: number
  maximum?: number
  simple?: boolean
}>()
const emit = defineEmits<{
  changed: [from: number, to: number | null]
  removed: [value: T]
}>()
function move(offset: number) {
  const { items, index } = props
  const [item] = items.splice(index, 1)
  items.splice(index + offset, 0, item)
  emit('changed', index, index + offset)
}
function copy() {
  const { items, index } = props
  items.splice(index + 1, 0, structuredClone(toRaw(items[index])))
}
function remove() {
  const { items, index, label } = props
  if (
    !window.confirm(
      '¿Eliminar «' + label + '»? Esta acción no se puede deshacer.',
    )
  )
    return
  const [value] = items.splice(index, 1)
  emit('changed', index, null)
  emit('removed', value)
}
</script>
<template>
  <v-menu>
    <template #activator="{ props: bindings }"
      ><v-btn
        v-bind="bindings"
        icon="mdi-dots-vertical"
        variant="text"
        size="small"
        :aria-label="'Acciones de ' + label"
    /></template>
    <v-list density="compact">
      <v-list-item
        prepend-icon="mdi-arrow-up"
        title="Subir"
        :disabled="index === 0"
        @click="move(-1)"
      />
      <v-list-item
        prepend-icon="mdi-arrow-down"
        title="Bajar"
        :disabled="index === items.length - 1"
        @click="move(1)"
      />
      <v-list-item
        v-if="!simple"
        prepend-icon="mdi-content-copy"
        title="Duplicar"
        :disabled="items.length >= (maximum ?? 100)"
        @click="copy"
      />
      <v-list-item
        prepend-icon="mdi-trash-can-outline"
        title="Eliminar"
        :disabled="items.length <= (minimum ?? 0)"
        @click="remove"
      />
    </v-list>
  </v-menu>
</template>
