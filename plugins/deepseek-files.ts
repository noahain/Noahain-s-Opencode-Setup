import { createHash, randomBytes } from "node:crypto"
import { readFile, stat } from "node:fs/promises"
import { extname } from "node:path"
import { Plugin } from "@opencode/plugin"

const API_BASE = "https://api.deepseek.com"
const FILE_MODEL = "deepseek-flash"
const FILE_ID_PATTERN = /^file-api-[A-Za-z0-9_-]+$/
const PURPOSES = ["user_data", "text_recognition", "rich_layout_recognition"] as const
type Purpose = (typeof PURPOSES)[number]

const MIME_BY_EXTENSION: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/bmp",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".csv": "text/csv",
  ".json": "application/json",
  ".epub": "application/epub+zip",
  ".mobi": "application/x-mobipocket-ebook",
}

const EXTENSION_BY_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-powerpoint": ".ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/bmp": ".bmp",
  "image/tiff": ".tiff",
  "text/plain": ".txt",
  "text/markdown": ".md",
  "text/csv": ".csv",
  "application/json": ".json",
  "application/epub+zip": ".epub",
}

type SessionUpload = { id: string; expiresAt?: number }

function normalizePurpose(value: unknown): Purpose | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value === "string" && (PURPOSES as readonly string[]).includes(value)) return value as Purpose
  throw new Error(`Invalid purpose "${String(value)}". Expected one of: ${PURPOSES.join(", ")}.`)
}

function defaultPurpose(filename: string, mediaType?: string): Purpose {
  const extension = extname(filename).toLowerCase()
  const mime = (mediaType ?? "").toLowerCase()
  if ([".pdf", ".doc", ".docx", ".ppt", ".pptx"].includes(extension)) return "rich_layout_recognition"
  if (
    [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ].includes(mime)
  ) {
    return "rich_layout_recognition"
  }
  if (mime === "image/bmp" || mime === "image/tiff" || [".bmp", ".tif", ".tiff"].includes(extension)) return "rich_layout_recognition"
  return "user_data"
}

function baseName(value: string): string {
  return value.split(/[\\/]/).filter(Boolean).pop() ?? value
}

function attachmentFilename(name: unknown, mediaType?: string): string {
  const raw = typeof name === "string" && name.trim() ? baseName(name.trim()) : "attachment"
  if (extname(raw)) return raw
  const extension = mediaType ? EXTENSION_BY_MIME[mediaType.toLowerCase()] : undefined
  return extension ? `${raw}${extension}` : raw
}

function validateFileId(value: unknown, label: string): string {
  if (typeof value !== "string" || !FILE_ID_PATTERN.test(value)) {
    throw new Error(`${label} must be a DeepSeek file id like "file-api-...".`)
  }
  return value
}

async function deepseekRequest(apiKey: string, path: string, init: RequestInit = {}): Promise<any> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${apiKey}`, ...((init.headers as Record<string, string> | undefined) ?? {}) },
  })
  const text = await response.text()
  let payload: any
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }
  if (!response.ok) {
    const detail =
      payload && typeof payload === "object"
        ? (payload.error?.message ?? payload.message ?? JSON.stringify(payload))
        : payload
    throw new Error(`DeepSeek Files API ${init.method ?? "GET"} ${path} failed with ${response.status}${detail ? `: ${detail}` : ""}`)
  }
  return payload
}

async function uploadFile(apiKey: string, bytes: Uint8Array, filename: string, purpose: Purpose, mediaType?: string, expiresSeconds?: number): Promise<any> {
  const form = new FormData()
  form.append("purpose", purpose)
  if (expiresSeconds !== undefined) {
    form.append("expires_after[anchor]", "created_at")
    form.append("expires_after[seconds]", String(expiresSeconds))
  }
  form.append("file", new File([bytes as BlobPart], filename, mediaType ? { type: mediaType } : undefined))
  return deepseekRequest(apiKey, "/files", { method: "POST", body: form })
}

function inlineMedia(media: any): { mediaType: string; base64: string } | undefined {
  if (!media) return undefined
  if (typeof media.inline === "function") {
    const inline = media.inline()
    if (inline) return { mediaType: inline.mediaType, base64: inline.base64 }
  }
  const source = media.source
  if (!source) return undefined
  if (source.type === "base64" && typeof source.data === "string") {
    return { mediaType: source.mediaType ?? media.mediaType ?? "application/octet-stream", base64: source.data }
  }
  if (source.type === "bytes" && source.data) {
    const bytes = source.data instanceof Uint8Array ? source.data : new Uint8Array(source.data)
    return { mediaType: source.mediaType ?? media.mediaType ?? "application/octet-stream", base64: Buffer.from(bytes).toString("base64") }
  }
  return undefined
}

async function resolveAttachment(media: any): Promise<{ mediaType: string; base64: string } | { existingFileId: string } | undefined> {
  const inline = inlineMedia(media)
  if (inline) return inline
  const source = media?.source
  if (source?.type === "ref" && typeof source.id === "string" && FILE_ID_PATTERN.test(source.id)) {
    if (source.provider === undefined || source.provider === "deepseek") return { existingFileId: source.id }
  }
  if (source?.type === "url" && typeof source.url === "string") {
    const response = await fetch(source.url)
    if (!response.ok) throw new Error(`Failed to download attachment (${response.status})`)
    const bytes = new Uint8Array(await response.arrayBuffer())
    return {
      mediaType: source.mediaType ?? media?.mediaType ?? response.headers.get("content-type") ?? "application/octet-stream",
      base64: Buffer.from(bytes).toString("base64"),
    }
  }
  return undefined
}

export default Plugin.define({
  id: "deepseek-files",
  async setup(ctx) {
    const nonce = randomBytes(6).toString("hex")
    const markerPrefix = `@@deepseek-file:${nonce}:`
    const markerFor = (fileId: string) => `${markerPrefix}${fileId}@@`
    const uploadCache = new Map<string, string>()
    const sessionUploads = new Map<string, SessionUpload[]>()

    async function resolveApiKey(): Promise<string> {
      try {
        const connection = await ctx.integration.connection.active("deepseek")
        if (connection) {
          const credential: any = await ctx.integration.connection.resolve(connection)
          if (credential && typeof credential.key === "string" && credential.key) return credential.key
        }
      } catch {}
      const envKey = process.env.DEEPSEEK_API_KEY
      if (envKey) return envKey
      throw new Error("DeepSeek API key not found. Connect the DeepSeek provider in OpenCode or set DEEPSEEK_API_KEY.")
    }

    async function readSessionUploads(sessionID: string): Promise<SessionUpload[]> {
      const existing = sessionUploads.get(sessionID)
      if (existing) return existing
      let entries: SessionUpload[] = []
      try {
        const stored = await ctx.storage.get(`session:${sessionID}`)
        if (Array.isArray(stored)) {
          entries = stored.flatMap((item: any): SessionUpload[] => {
            if (typeof item === "string" && FILE_ID_PATTERN.test(item)) return [{ id: item }]
            if (item && typeof item === "object" && typeof item.id === "string" && FILE_ID_PATTERN.test(item.id)) {
              return [{ id: item.id, expiresAt: typeof item.expiresAt === "number" ? item.expiresAt : undefined }]
            }
            return []
          })
        }
      } catch {}
      sessionUploads.set(sessionID, entries)
      return entries
    }

    async function addSessionUpload(sessionID: string, fileId: string, expiresAt?: number): Promise<void> {
      const entries = await readSessionUploads(sessionID)
      if (!entries.some((entry) => entry.id === fileId)) entries.push({ id: fileId, expiresAt })
      const serialized = entries.map((entry) => (entry.expiresAt ? { id: entry.id, expiresAt: entry.expiresAt } : { id: entry.id }))
      try {
        await ctx.storage.set(`session:${sessionID}`, serialized as any)
      } catch {}
    }

    async function forgetFile(fileId: string): Promise<void> {
      for (const [key, value] of [...uploadCache.entries()]) {
        if (value !== fileId) continue
        uploadCache.delete(key)
        try {
          await ctx.storage.remove(key)
        } catch {}
      }
      for (const [sessionID, entries] of [...sessionUploads.entries()]) {
        const filtered = entries.filter((entry) => entry.id !== fileId)
        if (filtered.length === entries.length) continue
        sessionUploads.set(sessionID, filtered)
        try {
          await ctx.storage.set(`session:${sessionID}`, filtered.map((entry) => (entry.expiresAt ? { id: entry.id, expiresAt: entry.expiresAt } : { id: entry.id })) as any)
        } catch {}
      }
      try {
        let after: string | undefined
        while (true) {
          const result: any = await ctx.storage.scan({ prefix: "session:", ...(after ? { after } : {}) })
          for (const entry of result.entries) {
            if (!Array.isArray(entry.value)) continue
            const filtered = entry.value.filter((item: any) => !(item === fileId || (item && typeof item === "object" && item.id === fileId)))
            if (filtered.length !== entry.value.length) await ctx.storage.set(entry.key, filtered as any)
          }
          if (!result.next) break
          after = result.next
        }
      } catch {}
    }

    function cacheKey(apiKey: string, purpose: Purpose, filename: string, base64: string): string {
      const fingerprint = createHash("sha256").update(apiKey).digest("hex").slice(0, 16)
      const hash = createHash("sha256").update(purpose).update("\0").update(filename).update("\0").update(base64).digest("hex")
      return `file:${fingerprint}:${hash}`
    }

    async function cachedFileId(key: string): Promise<string | undefined> {
      const memoryHit = uploadCache.get(key)
      if (memoryHit) return memoryHit
      try {
        const stored = await ctx.storage.get(key)
        if (typeof stored === "string" && FILE_ID_PATTERN.test(stored)) {
          uploadCache.set(key, stored)
          return stored
        }
      } catch {}
      return undefined
    }

    async function rememberFileId(key: string, fileId: string): Promise<void> {
      uploadCache.set(key, fileId)
      try {
        await ctx.storage.set(key, fileId)
      } catch {}
    }

    async function ensureAttachmentFileId(part: any): Promise<string | undefined> {
      const media = part?.media
      const resolved = await resolveAttachment(media)
      if (!resolved) return undefined
      if ("existingFileId" in resolved) return resolved.existingFileId
      const mediaType = resolved.mediaType
      const filename = attachmentFilename(part?.filename ?? media?.filename, mediaType)
      const purpose = defaultPurpose(filename, mediaType)
      const apiKey = await resolveApiKey()
      const key = cacheKey(apiKey, purpose, filename, resolved.base64)
      const cached = await cachedFileId(key)
      if (cached) return cached
      const uploaded = await uploadFile(apiKey, Buffer.from(resolved.base64, "base64"), filename, purpose, mediaType)
      const fileId = uploaded?.id
      if (typeof fileId !== "string" || !FILE_ID_PATTERN.test(fileId)) {
        throw new Error(`DeepSeek Files API returned an unexpected upload response: ${JSON.stringify(uploaded).slice(0, 300)}`)
      }
      await rememberFileId(key, fileId)
      return fileId
    }

    function rewriteText(text: string): any[] | undefined {
      const pattern = new RegExp(`${markerPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([A-Za-z0-9_-]+)@@`, "g")
      let found = false
      const fileParts: Array<{ type: "file"; file_id: string }> = []
      let remaining = ""
      let lastIndex = 0
      let match: RegExpExecArray | null
      while ((match = pattern.exec(text)) !== null) {
        found = true
        remaining += text.slice(lastIndex, match.index)
        fileParts.push({ type: "file", file_id: match[1] })
        lastIndex = match.index + match[0].length
      }
      if (!found) return undefined
      remaining += text.slice(lastIndex)
      const parts: any[] = [...fileParts]
      if (remaining.trim().length > 0) parts.push({ type: "text", text: remaining })
      return parts.length > 0 ? parts : undefined
    }

    await ctx.session.hook(
      "context",
      async (event) => {
        if (event.model.id !== FILE_MODEL) return
        for (const message of event.messages as any[]) {
          if (!Array.isArray(message?.content)) continue
          for (let index = 0; index < message.content.length; index++) {
            const part = message.content[index]
            if (part?.type !== "media") continue
            try {
              const fileId = await ensureAttachmentFileId(part)
              if (!fileId) continue
              message.content[index] = { type: "text", text: markerFor(fileId) }
            } catch (error) {
              console.error(`[deepseek-files] failed to upload attachment${part?.filename ? ` "${part.filename}"` : ""}: ${error instanceof Error ? error.message : String(error)}`)
            }
          }
        }
        const uploads = await readSessionUploads(event.sessionID)
        const active = uploads.filter((entry) => !entry.expiresAt || entry.expiresAt > Date.now())
        if (active.length > 0) {
          event.messages.push({
            role: "user",
            content: [{ type: "text", text: active.map((entry) => markerFor(entry.id)).join("\n") }],
          } as any)
        }
      },
      { providerID: "deepseek" },
    )

    await ctx.session.hook(
      "http.request",
      async (event) => {
        if (event.model.id !== FILE_MODEL) return
        const request = event.request
        if (request.method !== "POST") return
        let pathname = ""
        try {
          pathname = new URL(request.url).pathname
        } catch {
          return
        }
        if (!pathname.endsWith("/chat/completions")) return
        const text = await request.clone().text()
        if (!text.includes(markerPrefix)) return
        let body: any
        try {
          body = JSON.parse(text)
        } catch {
          return
        }
        let changed = false
        if (Array.isArray(body?.messages)) {
          for (const message of body.messages) {
            if (typeof message?.content === "string") {
              const rewritten = rewriteText(message.content)
              if (rewritten) {
                message.content = rewritten
                changed = true
              }
              continue
            }
            if (Array.isArray(message?.content)) {
              const rewrittenContent: any[] = []
              let messageChanged = false
              for (const part of message.content) {
                if (part?.type === "text" && typeof part.text === "string") {
                  const rewritten = rewriteText(part.text)
                  if (rewritten) {
                    rewrittenContent.push(...rewritten)
                    messageChanged = true
                    continue
                  }
                }
                rewrittenContent.push(part)
              }
              if (messageChanged) {
                message.content = rewrittenContent
                changed = true
              }
            }
          }
        }
        if (!changed) return
        const headers = new Headers(request.headers)
        headers.delete("content-length")
        event.request = new Request(request.url, { method: request.method, headers, body: JSON.stringify(body) })
      },
      { providerID: "deepseek" },
    )

    await ctx.tool.transform((editor) => {
      editor.add({
        name: "deepseek_files_upload",
        description:
          "Upload a local file to the DeepSeek Files API and return its file object (including the file-api-... id). By default the uploaded file is attached to this conversation so you can read and analyze it in later steps with deepseek-flash; set attach=false to only upload it. Supports images, PDF/Word/PowerPoint, text/code, spreadsheets (XLSX/XLS) and EPUB/MOBI. File size limits: 64 MiB for images, 100 MiB for documents, 32 MiB for text/spreadsheets/ebooks.",
        input: {
          type: "object",
          properties: {
            path: { type: "string", description: "Path to a local file, absolute or relative to the current project directory." },
            purpose: {
              type: "string",
              enum: [...PURPOSES],
              description:
                "DeepSeek purpose: user_data for general files (images, text, spreadsheets, ebooks), text_recognition for text-only document parsing, rich_layout_recognition for document parsing with text and figures. Defaults to rich_layout_recognition for PDF/Word/PowerPoint and user_data otherwise.",
            },
            expires_seconds: {
              type: "integer",
              minimum: 3600,
              maximum: 2592000,
              description: "Optional file lifetime in seconds (3600 to 2592000). Omit to keep the file permanently.",
            },
            attach: {
              type: "boolean",
              description: "Attach the uploaded file to this conversation so you can use it in later steps (default true). Set false to only upload it to the DeepSeek account.",
            },
          },
          required: ["path"],
          additionalProperties: false,
        },
        options: { codemode: true },
        execute: async (rawInput, context) => {
          const input = (rawInput ?? {}) as { path?: unknown; purpose?: unknown; expires_seconds?: unknown; attach?: unknown }
          if (typeof input.path !== "string" || !input.path.trim()) throw new Error("path must be a non-empty string.")
          const purpose = normalizePurpose(input.purpose)
          let expiresSeconds: number | undefined
          if (input.expires_seconds !== undefined && input.expires_seconds !== null) {
            if (typeof input.expires_seconds !== "number" || !Number.isInteger(input.expires_seconds) || input.expires_seconds < 3600 || input.expires_seconds > 2592000) {
              throw new Error("expires_seconds must be an integer between 3600 and 2592000.")
            }
            expiresSeconds = input.expires_seconds
          }
          const filePath = /^[A-Za-z]:[\\/]/.test(input.path) || input.path.startsWith("\\\\") || input.path.startsWith("/") ? input.path : `${ctx.location.directory.replace(/[\\/]+$/, "")}/${input.path}`
          let info
          try {
            info = await stat(filePath)
          } catch {
            throw new Error(`File not found: ${filePath}`)
          }
          if (!info.isFile()) throw new Error(`Not a file: ${filePath}`)
          const filename = baseName(filePath)
          const mediaType = MIME_BY_EXTENSION[extname(filename).toLowerCase()] ?? "application/octet-stream"
          const resolvedPurpose = purpose ?? defaultPurpose(filename, mediaType)
          const apiKey = await resolveApiKey()
          const bytes = await readFile(filePath)
          const base64 = Buffer.from(bytes).toString("base64")
          const key = cacheKey(apiKey, resolvedPurpose, filename, base64)
          let uploaded: any
          if (expiresSeconds === undefined) {
            const cached = await cachedFileId(key)
            if (cached) {
              try {
                uploaded = await deepseekRequest(apiKey, `/files/${encodeURIComponent(cached)}`)
              } catch {
                uploaded = undefined
              }
            }
          }
          if (!uploaded) {
            uploaded = await uploadFile(apiKey, bytes, filename, resolvedPurpose, mediaType, expiresSeconds)
            const uploadedId = uploaded?.id
            if (typeof uploadedId !== "string" || !FILE_ID_PATTERN.test(uploadedId)) {
              throw new Error(`DeepSeek Files API returned an unexpected upload response: ${JSON.stringify(uploaded).slice(0, 300)}`)
            }
            if (expiresSeconds === undefined) await rememberFileId(key, uploadedId)
          }
          const fileId = uploaded.id
          if (input.attach !== false) {
            const expiresAt = typeof uploaded.expires_at === "number" ? uploaded.expires_at * 1000 : expiresSeconds ? Date.now() + expiresSeconds * 1000 : undefined
            await addSessionUpload(context.sessionID, fileId, expiresAt)
          }
          return { content: JSON.stringify(uploaded, null, 2) }
        },
      })

      editor.add({
        name: "deepseek_files_list",
        description: "List files stored in the DeepSeek Files API account. Supports pagination with after/limit/order and filtering by purpose.",
        input: {
          type: "object",
          properties: {
            purpose: { type: "string", enum: [...PURPOSES], description: "Only return files with this purpose." },
            limit: { type: "integer", minimum: 1, maximum: 1000, description: "Maximum number of files to return (1-1000, default 1000)." },
            order: { type: "string", enum: ["asc", "desc"], description: "Sort order by creation time (default asc)." },
            after: { type: "string", description: "Cursor: return files after this file id." },
          },
          additionalProperties: false,
        },
        options: { codemode: true },
        execute: async (rawInput) => {
          const input = (rawInput ?? {}) as { purpose?: unknown; limit?: unknown; order?: unknown; after?: unknown }
          const purpose = normalizePurpose(input.purpose)
          const query = new URLSearchParams()
          if (purpose) query.set("purpose", purpose)
          if (input.limit !== undefined && input.limit !== null) {
            if (typeof input.limit !== "number" || !Number.isInteger(input.limit) || input.limit < 1 || input.limit > 1000) throw new Error("limit must be an integer between 1 and 1000.")
            query.set("limit", String(input.limit))
          }
          if (input.order !== undefined && input.order !== null) {
            if (input.order !== "asc" && input.order !== "desc") throw new Error('order must be "asc" or "desc".')
            query.set("order", input.order)
          }
          if (input.after !== undefined && input.after !== null) query.set("after", validateFileId(input.after, "after"))
          const apiKey = await resolveApiKey()
          const suffix = query.toString()
          const result = await deepseekRequest(apiKey, `/files${suffix ? `?${suffix}` : ""}`)
          return { content: JSON.stringify(result, null, 2) }
        },
      })

      editor.add({
        name: "deepseek_files_get",
        description: "Retrieve metadata for a file stored in the DeepSeek Files API by its file id.",
        input: {
          type: "object",
          properties: {
            file_id: { type: "string", description: "DeepSeek file id (file-api-...)." },
          },
          required: ["file_id"],
          additionalProperties: false,
        },
        options: { codemode: true },
        execute: async (rawInput) => {
          const input = (rawInput ?? {}) as { file_id?: unknown }
          const fileId = validateFileId(input.file_id, "file_id")
          const apiKey = await resolveApiKey()
          const result = await deepseekRequest(apiKey, `/files/${encodeURIComponent(fileId)}`)
          return { content: JSON.stringify(result, null, 2) }
        },
      })

      editor.add({
        name: "deepseek_files_delete",
        description: "Permanently delete a file from the DeepSeek Files API account by its file id.",
        input: {
          type: "object",
          properties: {
            file_id: { type: "string", description: "DeepSeek file id (file-api-...)." },
          },
          required: ["file_id"],
          additionalProperties: false,
        },
        options: { codemode: true },
        execute: async (rawInput) => {
          const input = (rawInput ?? {}) as { file_id?: unknown }
          const fileId = validateFileId(input.file_id, "file_id")
          const apiKey = await resolveApiKey()
          const result = await deepseekRequest(apiKey, `/files/${encodeURIComponent(fileId)}`, { method: "DELETE" })
          await forgetFile(fileId)
          return { content: JSON.stringify(result, null, 2) }
        },
      })
    })
  },
})
