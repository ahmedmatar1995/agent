export type ToolPart = {
  type: string
  toolName?: string
  state: string
  input?: unknown
  output?: unknown
  errorText?: string
}

const labels: Record<string, string> = {
  webSearch: 'Searching the web',
  webFetch: 'Reading a page',
  browserOpen: 'Opening browser',
  browserSnapShot: 'Looking at page',
  browserClick: 'Clicking',
  browserFill: 'Filling form',
  browserScreenshot: 'Taking screenshot',
  browserDownload: 'Downloading file',
  remember: 'Saving memory',
  recall: 'Checking memory',
  forget: 'Deleting memory',
  createExcel: 'Creating Excel file',
  createWord: 'Creating Word document',
  createPDF: 'Creating PDF',
}

function preview(value: unknown) {
  const text = JSON.stringify(value, null, 2) ?? ''
  return text.length > 2000 ? `${text.slice(0, 2000)}\n...` : text
}

export function ToolActivity({ part }: { part: ToolPart }) {
  const name = part.toolName ?? part.type.replace(/^tool-/, '')
  const running =
    part.state === 'input-streaming' || part.state === 'input-available'
  const failed = part.state === 'output-error' || part.state === 'output-denied'
  const output =
    part.output && typeof part.output === 'object'
      ? (part.output as { url?: unknown; name?: unknown })
      : {}
  const url = typeof output.url === 'string' ? output.url : null
  const fileName = typeof output.name === 'string' ? output.name : null

  return (
    <div className="my-2 rounded-lg border bg-muted/40 p-3 text-sm">
      <div className="flex items-center gap-2">
        {running ? (
          <span className="size-3 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
        ) : (
          <span>{failed ? '✕' : '✓'}</span>
        )}
        <span className="font-medium">{labels[name] ?? name}</span>
        <span className="text-xs text-muted-foreground">
          {running ? 'Running…' : failed ? 'Failed' : 'Done'}
        </span>
      </div>
      {failed && part.errorText && (
        <p className="mt-2 text-destructive">{part.errorText}</p>
      )}

      {url && name === 'browserScreenshot' && (
        <img
          src={url}
          alt="Browser screenshot"
          className="mt-3 max-h-96 rounded-md border"
        />
      )}
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block font-medium underline"
        >
          {fileName ?? 'Download file'}
        </a>
      )}
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-muted-foreground">
          Details
        </summary>
        <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-background p-2 text-xs">
          {preview({ input: part.input, output: part.output })}
        </pre>
      </details>
    </div>
  )
}
