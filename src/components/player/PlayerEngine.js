import React, { memo, useCallback, useEffect, useRef, useState } from "react"
import { useDispatch, useSelector, useStore } from "react-redux"
import ReactPlayer from "react-player/lazy"
import { toast } from "react-toastify"

import fancyTimeFormat from "utils/fancyTimeFormat"
import { setCurrentTime } from "features/queue/queueSlice"
import { setPlay, setReady } from "features/setting/settingSlice"
import { pushSongsLogged } from "features/logged/loggedSlice"
import { getStreamUrl, STREAM_FAIL } from "api/getStreamSong"
import { useQueueControls } from "hook/useQueueControls"

import PlayerProgress from "components/player/PlayerProgress"
import { selectCurrentEncodeId, selectCurrentSong } from "features/queue/queueSelectors"
import { selectIsLoop, selectMuted, selectProgressInterval, selectVolume } from "features/setting/settingSelectors"

const MAX_CONSECUTIVE_SKIPS = 3

/**
 * Container hook: encapsulates all side effects + queue integration so the
 * UI stays a pure render. Kept in-file (not a separate module) because it's
 * only consumed by this one component.
 */
function usePlayerController() {
   const audioRef = useRef()
   const dispatch = useDispatch()
   const store = useStore()
   // Restoring persisted position is a one-shot side effect — ref, not state.
   const hasRestoredTime = useRef(false)
   // Guard against cascading /api/song/:id bursts when a playlist is region-blocked
   // or upstream fails consecutively.
   const consecutiveSkipRef = useRef(0)
   const [streamUrl, setStreamUrl] = useState("")

   const currentEncodeId = useSelector(selectCurrentEncodeId)
   const infoSongCurrent = useSelector(selectCurrentSong)

   const isLoop = useSelector(selectIsLoop)
   const volume = useSelector(selectVolume)
   const muted = useSelector(selectMuted)
   const progressInterval = useSelector(selectProgressInterval)

   const { playNext, skipToNext, playing } = useQueueControls()

   const duration = infoSongCurrent?.duration

   const handleSeek = useCallback(
      (seconds) => {
         dispatch(setCurrentTime(seconds))
         audioRef.current?.seekTo(seconds)
      },
      [dispatch]
   )

   const handleReady = useCallback(() => {
      dispatch(setReady(true))
      // Read via store to avoid subscribing to a value that changes every ~100ms.
      // `> 0` rather than `!== 0`: a localStorage blob written before currentTime
      // was persisted hydrates as undefined, which would seekTo(undefined).
      const savedTime = store.getState().queueNowPlay.currentTime
      if (!hasRestoredTime.current && savedTime > 0) {
         audioRef.current?.seekTo(savedTime)
         hasRestoredTime.current = true
      }
      dispatch(pushSongsLogged(infoSongCurrent))
   }, [dispatch, store, infoSongCurrent])

   const handleProgress = useCallback(
      (e) => {
         dispatch(setCurrentTime(e.playedSeconds))
      },
      [dispatch]
   )

   const handleEnded = useCallback(() => {
      if (!isLoop) playNext()
   }, [isLoop, playNext])

   const handleError = useCallback(() => {
      toast("Có lỗi xảy ra, vui lòng thử lại", { type: "error" })
   }, [])

   // Pause on tab close so a ghost audio element doesn't survive F5. pagehide
   // instead of beforeunload: beforeunload blocks the back/forward cache. The
   // persisted-flag check skips the bfcache case, where the page is frozen
   // rather than torn down and playback should resume on restore.
   useEffect(() => {
      const setOff = (e) => {
         if (e.persisted) return
         dispatch(setPlay(false))
      }
      window.addEventListener("pagehide", setOff)
      return () => window.removeEventListener("pagehide", setOff)
   }, [dispatch])

   // Reset skip budget whenever user starts playing again.
   useEffect(() => {
      if (playing) {
         consecutiveSkipRef.current = 0
      }
   }, [playing])

   // Fetch signed stream URL on song change; VIP + fetch-fail auto-skip with a
   // hard cap so a region-blocked playlist or upstream outage never cascades
   // through the entire queue firing dozens of /api/song/:id calls.
   useEffect(() => {
      if (!currentEncodeId) {
         setStreamUrl("")
         consecutiveSkipRef.current = 0
         return
      }

      const tryAutoSkip = (message, toastType) => {
         const isPlayingNow = store.getState().setting?.playing
         if (!isPlayingNow) {
            dispatch(setReady(true))
            return
         }
         if (consecutiveSkipRef.current >= MAX_CONSECUTIVE_SKIPS) {
            consecutiveSkipRef.current = 0
            dispatch(setPlay(false))
            dispatch(setReady(true))
            toast("Nhiều bài hát liên tiếp không thể phát — đã tạm dừng", { type: "warning" })
            return
         }
         consecutiveSkipRef.current += 1
         toast(message, { type: toastType })
         skipToNext()
      }

      if (infoSongCurrent?.streamingStatus === 2) {
         setStreamUrl("")
         dispatch(setReady(false))
         tryAutoSkip("Bài này chỉ dành cho tài khoản VIP — chuyển bài tiếp theo", "info")
         return
      }
      let cancelled = false
      dispatch(setReady(false))
      setStreamUrl("")
      hasRestoredTime.current = false
      getStreamUrl(currentEncodeId).then(({ url, reason }) => {
         if (cancelled) return
         if (!url) {
            // A region block affects most VN tracks when the proxy runs outside
            // Vietnam — stop instead of auto-skipping into another blocked track
            // and firing a burst of /api/song/:id calls.
            if (reason === STREAM_FAIL.REGION) {
               consecutiveSkipRef.current = 0
               dispatch(setPlay(false))
               dispatch(setReady(true))
               toast("Bài này bị Zing giới hạn theo quốc gia — máy chủ ngoài Việt Nam nên không phát được", {
                  type: "info",
               })
               return
            }
            tryAutoSkip("Không lấy được stream bài này — chuyển bài tiếp theo", "error")
            return
         }
         consecutiveSkipRef.current = 0
         setStreamUrl(url)
      })
      return () => {
         cancelled = true
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [currentEncodeId])

   return {
      audioRef,
      streamUrl,
      duration,
      playing,
      isLoop,
      volume,
      muted,
      progressInterval,
      handleSeek,
      handleReady,
      handleProgress,
      handleEnded,
      handleError,
   }
}

const PlayerEngine = memo(() => {
   const {
      audioRef,
      streamUrl,
      duration,
      playing,
      isLoop,
      volume,
      muted,
      progressInterval,
      handleSeek,
      handleReady,
      handleProgress,
      handleEnded,
      handleError,
   } = usePlayerController()

   return (
      <div className="player_bottom">
         <PlayerProgress duration={duration} onSeek={handleSeek}>
            <ReactPlayer
               ref={audioRef}
               width={0}
               height={0}
               url={streamUrl || ""}
               playing={playing}
               loop={isLoop}
               volume={volume}
               muted={muted}
               progressInterval={progressInterval}
               config={{ file: { forceAudio: true } }}
               onReady={handleReady}
               onProgress={handleProgress}
               onEnded={handleEnded}
               onError={handleError}
            />
         </PlayerProgress>
         <p className="playing_time-right">{fancyTimeFormat(duration)}</p>
      </div>
   )
})

export default PlayerEngine
