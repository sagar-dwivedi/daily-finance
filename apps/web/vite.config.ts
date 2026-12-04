import tailwindcss from '@tailwindcss/vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { qrcode } from './plugins/qrcode.ts'

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  // `vite preview` is for trying the production build on a phone: listen on the
  // network and print a QR code for the Network address.
  preview: { host: true },
  plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact(), qrcode()],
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
