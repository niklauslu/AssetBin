<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <section class="p-8">
    <h1 class="mb-1 text-xl font-semibold text-zinc-100">素材详情</h1>
    <p class="mb-8 text-sm text-zinc-500">预览、来源与许可、入出点裁剪</p>
    <div class="mt-16 flex flex-col items-center gap-3 text-center">
      <div class="text-4xl">🗂️</div>
      <div class="text-zinc-300">详情页阶段 1 实现</div>
      <p class="text-sm text-zinc-500">当前素材 id：{{ route.params.id }}</p>
    </div>
  </section>
</template>
