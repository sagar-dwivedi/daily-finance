import tailwindcss from '@tailwindcss/vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact()],
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: {
            // Stable vendor chunks: a deploy that only touches app code
            // leaves these cached in the browser.
            codeSplitting: {
              groups: [
                {
                  name: 'react',
                  test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                },
                {
                  name: 'tanstack',
                  test: /node_modules[\\/](@tanstack|seroval|seroval-plugins|cookie-es)[\\/]/,
                },
                { name: 'ui-sdk', test: /node_modules[\\/]@ui-sdk[\\/]/ },
              ],
            },
          },
        },
      },
    },
  },
})

export default config
