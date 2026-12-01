<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

const nav = [
  { to: '/', label: '库', icon: '▦' },
  { to: '/settings', label: '设置', icon: '⚙' },
]
</script>

<template>
  <div class="flex h-screen bg-zinc-950 text-zinc-200">
    <aside class="flex w-48 shrink-0 flex-col gap-1 border-r border-zinc-800 p-4">
      <div class="mb-6 px-2">
        <div class="text-base font-semibold text-zinc-100">AIClipLib</div>
        <div class="mt-0.5 text-xs text-zinc-500">AI 剪辑素材库</div>
      </div>
      <RouterLink
        v-for="item in nav"
        :key="item.to"
        :to="item.to"
        class="rounded-lg px-3 py-2 text-sm transition-colors"
        :class="
          route.path === item.to
            ? 'bg-zinc-800 text-zinc-100'
            : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
        "
      >
        <span class="mr-2 text-zinc-500">{{ item.icon }}</span>{{ item.label }}
      </RouterLink>
      <div class="mt-auto px-3 text-[11px] leading-5 text-zinc-600">
        只读预览界面<br />
        收集与整理在命令行
      </div>
    </aside>
    <main class="min-w-0 flex-1 overflow-y-auto">
      <RouterView />
    </main>
  </div>
</template>
