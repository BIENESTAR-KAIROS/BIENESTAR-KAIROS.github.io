<script setup lang="ts">
import CourseEditor from '~/components/courses/CourseEditor.vue'
definePageMeta({ layout: 'institute', key: (route) => route.path })
</script>
<template><CourseEditor :id="String($route.params.id)" /></template>
