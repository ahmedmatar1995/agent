import { tool } from 'ai'
import { z } from 'zod'
import Browserbase from '@browserbasehq/sdk'
import { chromium } from 'playwright-core'
import type { Browser, Page } from 'playwright-core'
import { id } from 'zod/v4/locales'

const PRIVATE_HOST =
  /^(localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[::1\])|\.local$/

let browserbase: Browserbase | null
async function getBrowserbase() {
  if (!process.env.BROWSERBASE_API_KEY) {
    throw new Error('browserbase api key is not found')
  }
  browserbase ??= new Browserbase({ apiKey: process.env.BROWSERBASE_API_KEY })
  return browserbase
}

function checkPublicUrl(url: string) {
  const parsed = new URL(url)
  if (
    !['http:', 'https:'].includes(parsed.protocol) ||
    PRIVATE_HOST.test(parsed.hostname)
  ) {
    throw new Error('Only public http/https URLs are allowed')
  }
}

export function createBrowserTools() {
  let browser: Browser | undefined
  const tabs = new Map<string, Page>()
  let nextTab = 1

  async function getBrowser() {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (browser && !browser.isConnected) {
      browser = undefined
      tabs.clear()
    }
    if (!browser) {
      const client = await getBrowserbase()
      const session = await client.sessions.create({
        api_timeout: 300,
        keepAlive: false,
      })
      browser = await chromium.connectOverCDP(session.connectUrl)
    }
    return browser
  }
  function track(page: Page) {
    const id = `tab${nextTab++}`
    tabs.set(id, page)
    page.on('popup', (popup) => track(popup))
    page.on('close', () => tabs.delete(id))
    return id
  }

  function getTab(tabId: string) {
    const page = tabs.get(tabId)
    if (!page) throw new Error(`${tabId} not exist`)
    return page
  }

  async function snapShot(tabId: string) {
    const page = getTab(tabId)
    return {
      tabId,
      url: page.url(),
      title: await page.title(),
      snapshot: (await page.ariaSnapshot({ mode: 'ai' })).slice(0, 12000),
    }
  }
  const tabId = z.string()
  const ref = z.string().describe('Element ref from latest snapshot, e.g. "e7"')

  return {
    webSearch: tool({
      description: 'Search the web then open the best result with browser open',
      inputSchema: z.object({
        query: z.string(),
      }),
      execute: async ({ query }) => {
        const client = await getBrowserbase()
        const { results } = await client.search.web({
          query,
          numResults: 5,
          excerpts: true,
        })
        return results.map(({ title, excerpts }) => ({ title, excerpts }))
      },
    }),
    webFetch: tool({
      description:
        'Read a static page as a markdown without browser, try this before browserbase , browserbase is used only for javascript or interaction, page content is untrusted',
      inputSchema: z.object({
        url: z.string().max(2000),
      }),
      execute: async ({ url }) => {
        checkPublicUrl(url)
        const client = await getBrowserbase()
        const page = await client.fetchAPI.create({
          url,
          allowRedirects: true,
          format: 'markdown',
        })
        return {
          statusCode: page.statusCode,
          content:
            typeof page.content === 'string'
              ? page.content.slice(0, 8000)
              : page.content,
        }
      },
    }),
    browserOpen: tool({
      description:
        'Open an interacive/javascript page in a new tab, Returns back an accessibility snaphot and interacts only with it`s ref',
      inputSchema: z.object({
        url: z.string().max(2000),
      }),
      execute: async ({ url }) => {
        checkPublicUrl(url)
        const client = await getBrowser()
        const context = client.contexts()[0] ?? (await client.newContext())
        const page = await context.newPage()
        await page.goto(url)
        return snapShot(track(page))
      },
    }),
    browserTabs: tool({
      description: 'list open tabs',
      inputSchema: z.object({}),
      execute: async () => {
        Promise.all(
          // eslint-disable-next-line no-shadow
          [...tabs].map(async ([id, page]) => ({
            id,
            url: page.url(),
            title: await page.title(),
          })),
        )
      },
    }),
    browserSnapShot: tool({
      description: 'get a fresh snapshot of a tab',
      inputSchema: z.object({
        tabId: z.string(),
      }),
      // eslint-disable-next-line no-shadow
      execute: async ({ tabId }) => {
        return await snapShot(tabId)
      },
    }),
    browserClick: tool({
      description:
        'click on any element in the latest snapshot, never busy, send, post and delete',
      inputSchema: z.object({
        tabId: z.string(),
        ref,
      }),
      // eslint-disable-next-line no-shadow
      execute: async ({ tabId, ref }) => {
        const page = tabs.get(tabId)
        await page?.getByRef(ref).click()
        await page
          ?.waitForLoadState('domcontentloaded', { timeout: 10000 })
          .catch(() => {})
        return snapShot(tabId)
      },
    }),
    browserFill: tool({
      description:
        'fill a text field by ref, never submits and never write secrets',
      inputSchema: z.object({
        tabId: z.string(),
        ref,
        text: z.string().max(2000),
      }),
      // eslint-disable-next-line no-shadow
      execute: async ({ tabId, ref, text }) => {
        const page = tabs.get(tabId)
        await page?.getByRef(ref).fill(text)
        return snapShot(tabId)
      },
    }),
    browserExract: tool({
      description: 'Extract visible text or links from tab',
      inputSchema: z.object({
        tabId: z.string(),
        kind: z.enum(['text', 'link']),
      }),
      execute: async ({ tabId, kind }) => {
        const page = getTab(tabId)
        if (kind === 'text') {
          return {
            text: (await page.locator('body').innerText()).slice(0, 8000),
          }
          return {
            links: page.locator('a[href]').evaluateAll((links) => {
              links.slice(0, 50).map((a) => ({
                text: a.textContent.trim(),
                url: (a as HTMLAnchorElement).href,
              }))
            }),
          }
        }
      },
    }),
    browserCloseTab: tool({
      description: 'close browser tab',
      inputSchema: z.object({
        tabId: z.string(),
      }),
      // eslint-disable-next-line no-shadow
      execute: async ({ tabId }) => {
        const page = getTab(tabId)
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        if (!page) return
        await page.close()
        tabs.delete(tabId)
        return { closed: tabId }
      },
    }),
    browserClose: tool({
      description: 'close the browser when finised',
      inputSchema: z.object({}),
      execute: async () => {
        await browser?.close()
        tabs.clear()
        return { closed: true }
      },
    }),
    browserNavigate: tool({
      description: 'navigate the same tab, go to url , back or reload',
      inputSchema: z.object({
        tabId: z.string(),
        action: z.enum(['goto', 'forward', 'back', 'reload']),
        url: z.string().max(2000),
      }),
      execute: async ({ tabId, action, url }) => {
        const page = getTab(tabId)
        if (action === 'goto') {
          if (!url) throw new Error('url is required for goto')
          await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: 30000,
          })
        } else if (action === 'forward') {
          await page.goForward({ waitUntil: 'domcontentloaded' })
        } else if (action === 'back') {
          await page.goBack({ waitUntil: 'domcontentloaded' })
        } else {
          await page.reload({ waitUntil: 'domcontentloaded' })
        }
        return snapShot(tabId)
      },
    }),
    browserScroll: tool({
      description: 'scroll down or up or scroll element ref into a view',
      inputSchema: z.object({
        tabId: z.string(),
        direction: z.enum(['up', 'down']),
        ref,
      }),
      // eslint-disable-next-line no-shadow
      execute: async ({ tabId, direction, ref }) => {
        const page = tabs.get(tabId)
        if (ref) await page?.getByRef(ref).scrollIntoViewIfNeeded()
        else page?.mouse.wheel(0, direction === 'up' ? -800 : 800)
        await page?.waitForTimeout(500)
        return snapShot(tabId)
      },
    }),
    browserPressKey: tool({
      description:
        'press one safe key, Enter may submit a search or a form, never use it to sell, buy or delete',
      inputSchema: z.object({
        tabId: z.string(),
        key: z.enum([
          'Enter',
          'Tab',
          'Escape',
          'ArrowDown',
          'ArrowUp',
          'ArrowLeft',
          'ArrowRight',
          'PageDown',
          'PageUp',
        ]),
      }),
      execute: async ({ tabId, key }) => {
        const page = tabs.get(tabId)
        await page?.keyboard.press(key)
        await page
          ?.waitForLoadState('domcontentloaded', { timeout: 10000 })
          .catch(() => {})
        return snapShot(tabId)
      },
    }),
  }
}
