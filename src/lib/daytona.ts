import { Daytona } from '@daytonaio/sdk'

let client: Daytona | undefined

// Lazy singleton: deferred so importing this module (e.g. by the Trigger.dev
// indexer / Docker build, which has no env vars) never reads process.env.
export const daytona = new Proxy({} as Daytona, {
  get(_target, prop) {
    client ??= new Daytona({ apiKey: process.env.DAYTONA_API_KEY })
    const value = Reflect.get(client, prop, client)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
