import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rolldownOptions: { input: ['index.html', 'bay.html', 'world.html', 'tests/safari.html', 'docs/guide/play.html'] },
  },
})
