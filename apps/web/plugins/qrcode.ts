import { renderUnicodeCompact } from 'uqr'
import type { Plugin } from 'vite'

/** The parts of a Vite dev or preview server this plugin uses. */
type Server = {
  printUrls: () => void
  resolvedUrls: { network: string[] } | null
  config: { logger: { info: (message: string) => void } }
}

/**
 * Prints a QR code under the server's Network address, so a phone on the same
 * Wi-Fi can scan it. The server has to listen on the network (`host`), or
 * there is no address to show.
 */
export function showQrCode(server: Server) {
  const printUrls = server.printUrls.bind(server)
  server.printUrls = () => {
    printUrls()
    const url = server.resolvedUrls?.network[0]
    if (!url) return
    const code = renderUnicodeCompact(url)
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n')
    server.config.logger.info(`\n  Visit page on mobile:\n  ${url}\n${code}\n`)
  }
}

export function qrcode(): Plugin {
  return {
    name: 'daily-finance:qrcode',
    configureServer: showQrCode,
    configurePreviewServer: showQrCode,
  }
}
