<script setup lang="ts">
import CourseManagement from '~/components/courses/CourseManagement.vue'
definePageMeta({ layout: 'institute', key: (route) => route.path })
</script>
<template><CourseManagement /></template>
