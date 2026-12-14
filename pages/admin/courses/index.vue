<script setup lang="ts">
import CourseLibrary from '~/components/courses/CourseLibrary.vue'
definePageMeta({ layout: 'admin', key: (route) => route.path })
</script>
<template><CourseLibrary global /></template>
