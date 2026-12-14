<script setup lang="ts">
import CourseEditor from '~/components/courses/CourseEditor.vue'
definePageMeta({ layout: 'admin', key: (route) => route.path })
</script>
<template><CourseEditor :id="String($route.params.id)" global /></template>
