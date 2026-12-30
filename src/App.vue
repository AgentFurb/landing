<script setup lang="ts">
import { ref, watch } from 'vue'

import Navbar from './components/NavbarSection.vue'
import Footer from './components/FooterSection.vue'
import HexagonBackground from './components/HexagonBackground.vue'

// Types
import type { Theme } from './main.ts'

// Theme state
// const theme = ref('dark')

// Projects
const projects = [
  {
    name: 'TheList.',
    url: 'https://www.thelist.ferdydev.com',
  },
  {
    name: 'NextUp.',
  },
  {
    name: 'Zero Section.',
  },
  {
    name: 'TheStore.',
  },
  {
    name: 'TheBoard.',
  },
]

// Theme initialization
const savedTheme = localStorage.getItem('theme')

const systemTheme: Theme = window.matchMedia('(prefers-color-scheme: dark)').matches
  ? 'dark'
  : 'light'

// Validate saved theme before using it
const initialTheme: Theme =
  savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : systemTheme

const theme = ref<Theme>(initialTheme)

// Apply and save theme
watch(
  theme,
  (newTheme) => {
    document.documentElement.dataset.theme = newTheme
    localStorage.setItem('theme', newTheme)
  },
  { immediate: true },
)

// Toggle theme
function toggleTheme(): void {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <div id="page" class="page">
    <!-- Interactive background -->
    <HexagonBackground />

    <!-- Background glows -->
    <div class="glow"></div>
    <div class="glow two"></div>

    <!-- Navigation -->
    <Navbar :theme="theme" @toggle-theme="toggleTheme" />

    <!-- Main content -->
    <main>
      <p class="eyebrow">COMING SOON</p>

      <h1>Ferdy <span>Hommeles.</span></h1>

      <h2>Full-Stack Developer</h2>

      <p class="description">Creating thoughtful digital experiences for everyone.</p>

      <!-- Projects -->
      <p class="projects-label">Explore my projects</p>

      <div class="projects">
        <template v-for="project in projects" :key="project.name">
          <!-- Active project -->
          <a v-if="project.url" class="project active" :href="project.url">
            <span>{{ project.name }}</span>

            <font-awesome-icon icon="arrow-up-right-from-square" aria-hidden="true" />
          </a>

          <!-- Upcoming projects -->
          <button
            v-else
            type="button"
            class="project inactive"
            aria-disabled="true"
            :aria-label="`${project.name}, coming soon`"
            title="Coming soon"
          >
            <font-awesome-icon icon="clock" aria-hidden="true" />

            <span>{{ project.name }}</span>
          </button>
        </template>
      </div>

      <p class="project-note">More projects are on the way.</p>
    </main>

    <!-- Footer -->
    <Footer />
  </div>
</template>
