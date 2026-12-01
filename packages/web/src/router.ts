import { createRouter, createWebHistory } from 'vue-router'
import AssetDetailView from './views/AssetDetailView.vue'
import LibraryView from './views/LibraryView.vue'
import SettingsView from './views/SettingsView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'library', component: LibraryView },
    { path: '/settings', name: 'settings', component: SettingsView },
    { path: '/assets/:id', name: 'asset-detail', component: AssetDetailView },
  ],
})
