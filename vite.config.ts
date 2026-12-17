import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rolldownOptions: { input: ['index.html', 'bay.html', 'tests/safari.html'] },
  },
})
