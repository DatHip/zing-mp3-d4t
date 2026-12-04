import { fetchSongStream } from "api/zingClient"

const SUCCESS_TTL_MS = 5 * 60 * 1000
const FAIL_TTL_MS = 2 * 60 * 1000

const streamCache = new Map()
const inflightRequests = new Map()

/** Why a song has no playable URL — drives which message the player shows. */
export const STREAM_FAIL = {
   REGION: "region",
   UNKNOWN: "unknown",
}

/**
 * Resolve a playable URL for a song.
 *
 * Zing returns a quality map; only the 128kbps entry is a real URL for a free
 * account, the rest read "VIP". Concurrent requests for the same id share a
 * single in-flight promise, and resolved results are cached with a short TTL
 * (5 min for signed URLs, 2 min for failures) to avoid hammering `/api/song/:id`.
 *
 * Returns `{ url, reason }`: `url` is null when nothing is playable, and
 * `reason` says why. The backend answers 451 when Zing licenses the track out
 * of the region the proxy runs in — a case worth telling the user apart from a
 * genuine failure, because the song is fine and retrying will not help.
 */
export async function getStreamUrl(encodeId) {
   if (!encodeId) return { url: null, reason: STREAM_FAIL.UNKNOWN }

   const cached = streamCache.get(encodeId)
   if (cached && cached.expiresAt > Date.now()) {
      return cached.result
   }

   if (inflightRequests.has(encodeId)) {
      return inflightRequests.get(encodeId)
   }

   const request = (async () => {
      let result
      try {
         const data = await fetchSongStream(encodeId)
         const url = data && typeof data["128"] === "string" && data["128"].startsWith("http") ? data["128"] : null
         result = { url, reason: url ? null : STREAM_FAIL.UNKNOWN }
      } catch (err) {
         const reason = err?.response?.status === 451 ? STREAM_FAIL.REGION : STREAM_FAIL.UNKNOWN
         result = { url: null, reason }
      }
      const ttl = result.url ? SUCCESS_TTL_MS : FAIL_TTL_MS
      streamCache.set(encodeId, { result, expiresAt: Date.now() + ttl })
      return result
   })().finally(() => {
      inflightRequests.delete(encodeId)
   })

   inflightRequests.set(encodeId, request)
   return request
}
