import { renderUnicodeCompact } from 'uqr'
import type { Plugin } from 'vite'

/** The parts of a Vite dev or preview server this plugin uses. */
type Server = {
  printUrls: () => void
  resolvedUrls: { network: string[] } | null
  config: { logger: { info: (message: string) => void } }
}

/** Lower is better: home networks first, then other private ranges, then the rest. */
function rank(url: string): number {
  const host = new URL(url).hostname
  if (host.startsWith('192.168.')) return 0
  if (host.startsWith('10.')) return 1
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return 2
  return 3
}

/**
 * The address a phone is most likely to reach. A laptop can have several
 * (Wi-Fi, Docker, a VPN); the first Vite lists is not always the Wi-Fi one.
 */
export function bestUrl(urls: string[]): string | undefined {
  return urls.toSorted((a, b) => rank(a) - rank(b))[0]
}

/**
 * Prints a QR code under the server's Network address, so a phone on the same
 * Wi-Fi can scan it, and what to do to use the app offline from there. The
 * server has to listen on the network (`host`), or there is no address to show.
 */
export function showQrCode(server: Server) {
  const printUrls = server.printUrls.bind(server)
  server.printUrls = () => {
    printUrls()
    const url = bestUrl(server.resolvedUrls?.network ?? [])
    if (!url) return
    const code = renderUnicodeCompact(url)
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n')
    server.config.logger.info(
      `\n  Visit page on mobile:\n  ${url}\n${code}\n` +
        `  To use it offline there, add ${url.replace(/\/$/, '')} to\n` +
        `  brave://flags "Insecure origins treated as secure" (see apps/web/README.md)\n`,
    )
  }
}

export function qrcode(): Plugin {
  return {
    name: 'daily-finance:qrcode',
    configureServer: showQrCode,
    configurePreviewServer: showQrCode,
  }
}
