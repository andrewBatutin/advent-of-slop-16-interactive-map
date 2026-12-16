import { defineConfig } from 'vite';

export default defineConfig({
  // Relative links, so the build works under https://<you>.github.io/<repository>/ whatever the repository is called.
  base: './',
  // Cache the renderer and geometry library independently of atlas changes.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js$/, priority: 2 },
            { name: 'three-webgl', test: /three\.module\.js$/, priority: 1 },
          ],
        },
      },
    },
  },
});
