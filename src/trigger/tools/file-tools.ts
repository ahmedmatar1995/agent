import { tool } from 'ai'
import type { Sandbox } from '@daytonaio/sdk'
import { ConvexHttpClient } from 'convex/browser'
import { api } from '../../../convex/_generated/api'
import type { Doc, Id } from '../../../convex/_generated/dataModel'
import { z } from 'zod'

import { daytona } from '#/lib/daytona'

const convex = new ConvexHttpClient(process.env.VITE_CONVEX_URL!)

const ROOT = '/home/daytona/workspace'

function safePath(path: string) {
  const clean = path.replace(/^\/+/, '')
  if (clean.split('/').includes('..')) throw new Error('Invalid path')
  return `${ROOT}/${clean}`
}

export async function getSandbox(bot: Doc<'bot'>) {
  const name = `bot-${bot._id}`
  for (const key of [bot.sandboxId, name]) {
    if (!key) continue
    try {
      const sandbox = await daytona.get(key)
      await sandbox.start()
      return sandbox
    } catch {}
  }
  return await daytona.create({
    language: 'python',
    name,
  })
}

export function createFileTools(botId: Id<'bot'>, sandbox: Sandbox) {
  return {
    writeFile: tool({
      description:
        'Write a text file in the workspace, creates parent folder, use for notes, codes, markdown, csv and other text files, after writing tell the user the file name and the file location in your workspace created by bot sandbox',
      inputSchema: z.object({
        path: z.string().describe('Relative path, e.g. notes/todo.md'),
        content: z.string().describe('Full text content of the file'),
      }),
      execute: async ({ path, content }) => {
        if (content.length > 900_000) {
          return { error: 'file content too large' }
        }
        const full = safePath(path)
        const dir = full.slice(0, full.lastIndexOf('/'))
        await sandbox.fs.createFolder(dir, '755').catch(() => {})
        await sandbox.fs.uploadFile(Buffer.from(content), full)
        await convex.mutation(api.files.saveFile, {
          botId: botId,
          name: path,
          content,
          size: content.length,
        })
        return { ok: true, path }
      },
    }),
    readFile: tool({
      description:
        'Read a file from the workspace, Returns Content , Optinally Return a page lines',
      inputSchema: z.object({
        path: z.string().describe('the file to read'),
        startLine: z.number().optional().describe('1-based, default 1'),
        maxLines: z.number().optional().describe('Default 200'),
      }),
      execute: async ({ path, startLine, maxLines }) => {
        const full = safePath(path)
        let text: string
        try {
          const buffer = await sandbox.fs.downloadFile(full)
          text = buffer.toString('utf-8')
        } catch {
          return { error: `no such file ${path}` }
        }
        const lines = text.split('\n')
        if (!startLine || !maxLines)
          return {
            path,
            content: text,
          }
        const page = lines.slice(startLine - 1, startLine - 1 + maxLines)
        return { path, content: page.join('\n').slice(0, 30_000) }
      },
    }),
    downloadFile: tool({
      description:
        'Get a download link for the file in the workspace, Retuens a url the user can click, use this tool when the user asks to download a file',
      inputSchema: z.object({
        path: z.string().describe('the file to download'),
      }),
      execute: async ({ path }) => {
        let bytes: Buffer
        try {
          bytes = await sandbox.fs.downloadFile(safePath(path))
        } catch {
          return { error: `No such file: ${path}` }
        }
        const uploadUrl = await convex.mutation(api.files.generateUploadUrl, {})
        const res = await fetch(uploadUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: new Uint8Array(bytes),
        })
        const { storageId } = await res.json()
        await convex.mutation(api.files.saveFile, {
          botId,
          name: path,
          storage_id: storageId,
          size: bytes.length,
        })
        const url = await convex.query(api.files.getFileUrl, {
          storage_id: storageId,
        })
        return { ok: true, path, url }
      },
    }),
  }
}
