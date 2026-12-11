import { ConvexHttpClient } from 'convex/browser'

let client: ConvexHttpClient | undefined

// Lazy singleton: deferred so importing this module (e.g. by the Trigger.dev
// indexer / Docker build, which has no env vars) never reads process.env.
export const convex = new Proxy({} as ConvexHttpClient, {
  get(_target, prop) {
    client ??= new ConvexHttpClient(process.env.VITE_CONVEX_URL!)
    const value = Reflect.get(client, prop, client)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
