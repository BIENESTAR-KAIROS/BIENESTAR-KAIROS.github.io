<script setup lang="ts">
import CourseLibrary from '~/components/courses/CourseLibrary.vue'
definePageMeta({ layout: 'institute', key: (route) => route.path })
</script>
<template><CourseLibrary catalog /></template>
