import { tool } from 'ai'
import { z } from 'zod'
import type { Id } from '../../../convex/_generated/dataModel'
import { api } from '../../../convex/_generated/api'
import { ConvexHttpClient } from 'convex/browser'

import Exceljs from 'exceljs'
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'

const convex = new ConvexHttpClient(process.env.VITE_CONVEX_URL!)

type Cell = string | number | boolean | null

function safeName(name: string, extension: string) {
  const base = name
    .replace(/\.(xlsx|docx)$/i, '')
    .replace(/[^\w.-]+/g, '-')
    .slice(0, 80)
  return `${base || 'document'}.${extension}`
}

export async function buildExcel(input: {
  sheetName?: string
  columns: string[]
  rows: Cell[][]
  totalsRow?: boolean
}) {
  const workbook = new Exceljs.Workbook()
  const sheet = workbook.addWorksheet(
    (input.sheetName || 'Sheet 1').slice(0, 31),
  )
  sheet.addRow(input.columns)
  sheet.getRow(1).font = { name: 'Arial', bold: true }
  sheet.views = [{ state: 'frozen', ySplit: 1 }]
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: input.columns.length },
  }
  input.rows.forEach((row) => sheet.addRow(row))

  if (input.totalsRow && input.rows.length) {
    const row = sheet.addRow([])
    row.getCell(1).value = 'Total'
    row.font = { name: 'Arial', bold: true }
    input.columns.forEach((_, i) => {
      if (input.rows.some((r) => typeof r[i] === 'number')) {
        const letter = sheet.getColumn(i + 1).letter
        row.getCell(i + 1).value = {
          formula: `SUM(${letter}2:${letter}${input.rows.length + 1})`,
        }
      }
    })
  }

  sheet.columns.forEach((column, i) => {
    column.width = Math.min(40, Math.max(12, input.columns[i].length + 2))
    column.font = { name: 'Arial' }
  })
  return Buffer.from(await workbook.xlsx.writeBuffer())
}

export async function buildWord(input: {
  title: string
  sections: { heading: string; text: string }[]
}) {
  const doc = new Document({
    styles: {
      default: {
        document: { run: { font: 'Arial', size: 22 } },
        title: {
          run: { font: 'Arial', size: 40, bold: true },
          paragraph: { spacing: { before: 0, after: 240 }, keepNext: true },
        },
        heading1: {
          run: { font: 'Arial', size: 32, bold: true },
          paragraph: { spacing: { before: 240, after: 120 }, keepNext: true },
        },
      },
    },
    sections: [
      {
        children: [
          new Paragraph({ text: input.title, heading: HeadingLevel.TITLE }),
          ...input.sections.flatMap((section) => [
            new Paragraph({
              text: section.heading,
              heading: HeadingLevel.HEADING_1,
            }),
            ...section.text
              .split(/\n\s*\n/)
              .filter(Boolean)
              .map(
                (text) =>
                  new Paragraph({
                    children: [new TextRun(text)],
                    spacing: { after: 120 },
                  }),
              ),
          ]),
        ],
      },
    ],
  })
  return Packer.toBuffer(doc)
}

export function createDocumentTools(botId: Id<'bot'>) {
  async function saveBytes(name: string, bytes: Buffer, contentType: string) {
    const uploadUrl = await convex.mutation(api.files.generateUploadUrl)
    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
      },
      body: new Int8Array(bytes),
    })

    if (!response.ok) throw new Error(`convex upload failed:${response.status}`)
    const { storageId } = (await response.json()) as {
      storageId: Id<'_storage'>
    }
    await convex.mutation(api.files.saveFile, {
      botId,
      name,
      size: bytes.length,
      storage_id: storageId,
    })

    return {
      name,
      size: bytes.length,
      url: await convex.query(api.files.getFileUrl, {
        storage_id: storageId,
      }),
    }
  }

  return {
    createExcel: tool({
      description:
        'Create a real .xlsx file from columns and rows and return its download URL.',
      inputSchema: z.object({
        filename: z.string().max(100),
        sheetName: z.string().max(31).optional(),
        columns: z.array(z.string()).min(1).max(30),
        rows: z
          .array(
            z.array(z.union([z.string(), z.number(), z.boolean(), z.null()])),
          )
          .max(500),
        totalsRow: z.boolean().optional(),
      }),
      execute: async ({ filename, ...input }) =>
        saveBytes(
          safeName(filename, 'xlsx'),
          await buildExcel(input),
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ),
    }),
    createWord: tool({
      description:
        'Create a real .docx file from a title and sections and return its download URL.',
      inputSchema: z.object({
        filename: z.string().max(100),
        title: z.string(),
        sections: z.array(
          z.object({
            heading: z.string(),
            text: z.string(),
          }),
        ),
      }),
      execute: async ({ filename, ...input }) =>
        saveBytes(
          safeName(filename, 'docx'),
          await buildWord(input),
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ),
    }),
  }
}
