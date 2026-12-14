<script setup lang="ts">
import MediaView from './MediaView.vue'
import { mediaId } from './course-media'
import { httpsUrl } from './course-content'
const props = defineProps<{ url?: string; endpoint?: string }>()
const failed = ref(false)
watch(
  () => props.url,
  () => {
    failed.value = false
  },
)
</script>
<template>
  <div class="course-cover" aria-hidden="true">
    <MediaView
      v-if="mediaId(url) && !failed"
      cover
      :endpoint="endpoint"
      kind="image"
      alt=""
      :url="url"
      @failed="failed = true"
    />
    <img
      v-else-if="httpsUrl(url) && !failed"
      :src="httpsUrl(url)"
      alt=""
      loading="lazy"
      referrerpolicy="no-referrer"
      @error="failed = true"
    />
    <template v-else
      ><v-icon icon="mdi-book-open-page-variant-outline" size="50" /><span
        >KAIROS</span
      ></template
    >
  </div>
</template>
<style scoped>
.course-cover {
  background:
    radial-gradient(
      circle at 95% 120%,
      #ffffff26 0 30%,
      transparent 30% 40%,
      #ffffff14 40% 55%,
      transparent 55%
    ),
    linear-gradient(130deg, var(--course-ink), var(--course-accent));
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  height: clamp(145px, 16vw, 210px);
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 16px;
  letter-spacing: 0.14em;
  font-weight: 700;
}
img {
  height: 100%;
  width: 100%;
  object-fit: cover;
}
</style>
