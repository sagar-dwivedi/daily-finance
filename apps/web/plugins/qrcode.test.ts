import { expect, test } from 'bun:test'

import { bestUrl, showQrCode } from './qrcode'

/** Runs the plugin against a fake server and returns what it logged. */
function logged(network: string[]): string {
  const lines: string[] = []
  const server = {
    printUrls: () => undefined,
    resolvedUrls: { network },
    config: { logger: { info: (message: string) => lines.push(message) } },
  }
  showQrCode(server)
  server.printUrls()
  return lines.join('\n')
}

test('prints the network address and a QR code under it', () => {
  const out = logged(['http://192.168.0.5:4173/'])
  expect(out).toContain('Visit page on mobile')
  expect(out).toContain('http://192.168.0.5:4173/')
  expect(out).toMatch(/[█▀▄]/)
})

test('prints nothing extra when the server is not on the network', () => {
  expect(logged([])).toBe('')
})

test('prefers the home Wi-Fi address over Docker or VPN ones', () => {
  expect(
    bestUrl([
      'http://172.17.0.1:4173/',
      'http://100.64.0.2:4173/',
      'http://192.168.0.5:4173/',
    ]),
  ).toBe('http://192.168.0.5:4173/')
  expect(bestUrl([])).toBeUndefined()
})

test('says how to make the address work offline', () => {
  expect(logged(['http://192.168.0.5:4173/'])).toContain(
    'Insecure origins treated as secure',
  )
})
