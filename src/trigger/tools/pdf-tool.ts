import { tool } from 'ai'
import { z } from 'zod'
import { ConvexHttpClient } from 'convex/browser'
import type { Id } from '../../../convex/_generated/dataModel'
import { api } from '../../../convex/_generated/api'
import PDFDocument from 'pdfkit'

const convex = new ConvexHttpClient(process.env.VITE_CONVEX_URL!)

type Section = {
  heading?: string
  body: string
}

export function buildPdf(
  title: string,
  sections: Section[],
): Promise<{
  bytes: Buffer
  pages: number
}> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 56,
      bufferPages: true,
      info: {
        Title: title,
      },
    })
    const chunks: Buffer[] = []
    let pages = 1
    doc.on('data', (chunk) => chunks.push(chunk))
    doc.on('error', reject)
    doc.on('end', () => resolve({ bytes: Buffer.concat(chunks), pages }))
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#1a1a1a').text(title)
    doc.moveDown(1)

    for (const section of sections) {
      if (section.heading) {
        doc
          .font('Helvetica-Bold')
          .fontSize(15)
          .text(section.heading)
          .moveDown(0.3)
      }
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(section.body, { lineGap: 4, paragraphGap: 8 })
        .moveDown(1)
    }
    const range = doc.bufferedPageRange()
    pages = range.count
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i)
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#737373')
        .text(`${i + 1} / ${range.count}`, 56, doc.page.height - 36, {
          width: doc.page.width - 112,
          align: 'right',
        })
    }

    doc.flushPages()
    doc.end()
  })
}

function cleanFilename(filename: string) {
  let name = (filename.split(/[\\/]/).pop() ?? 'document.pdf')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/^\.+/, '')

  if (!name.toLowerCase().endsWith('.pdf')) name += '.pdf'
  return name === '.pdf' ? 'document.pdf' : name
}

export function createPDFTool(botId: Id<'bot'>) {
  return {
    createPDF: tool({
      description:
        'create a downloadable pdf document from a title and section, use when user asks for a pdf , report or document related to pdf',
      inputSchema: z.object({
        filename: z.string().describe('the pdf file name'),
        title: z.string().describe('the pdf file content title'),
        sections: z
          .array(
            z.object({
              heading: z.string().describe('the section title'),
              body: z.string().describe('the section body'),
            }),
          )
          .min(1)
          .max(50),
      }),
      execute: async ({ filename, title, sections }) => {
        const allText = [
          title,
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          sections.flatMap((s) => [s.heading ?? '', s.body]),
        ].join('\n')
        if (/[\u0600-\u06FF]/.test(allText)) {
          return {
            error:
              'Arabic PDF text is not supported in this version yet. It needs an embedded Arabic font and text shaping.',
          }
        }
        const name = cleanFilename(filename)
        const { bytes, pages } = await buildPdf(title, sections)
        const uploadedUrl = await convex.mutation(
          api.files.generateUploadUrl,
          {},
        )
        const res = await fetch(uploadedUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/pdf',
          },
          body: bytes as unknown as BodyInit,
        })
        if (!res.ok) return { error: 'PDF upload failed' }
        const { storageId } = (await res.json()) as {
          storageId: Id<'_storage'>
        }
        await convex.mutation(api.files.saveFile, {
          name,
          size: bytes.length,
          storage_id: storageId,
          botId,
        })
        const url = await convex.query(api.files.getFileUrl, {
          storage_id: storageId,
        })
        if (!url) return { error: 'pdf file url not found' }
        return {
          ok: true,
          path: name,
          pages,
          url,
        }
      },
    }),
  }
}
