import React, { memo, Suspense } from "react"
import PlayerBarInner from "layout/PlayerBarInner"
import QueuePanel from "layout/QueuePanel"
import { useSelector } from "react-redux"
import { selectFullPlayerOpen, selectFullPlayerOpenClass } from "features/fullPlayer/fullPlayerSelectors"

// Load the full-screen player (and its Swiper dependency) strictly on demand
// when the user expands the bar, avoiding speculative CDN chunk fetches on
// every page visit.
const FullPlayer = React.lazy(() => import("components/player/full/FullPlayer"))

const PlayerBar = () => {
   const isOpen = useSelector(selectFullPlayerOpen)
   const isOpenClass = useSelector(selectFullPlayerOpenClass)

   return (
      <div className={`playing-bar ${isOpenClass ? "active" : ""}`}>
         <PlayerBarInner></PlayerBarInner>
         <QueuePanel></QueuePanel>
         {isOpen && (
            <Suspense fallback={null}>
               <FullPlayer></FullPlayer>
            </Suspense>
         )}
      </div>
   )
}

export default memo(PlayerBar)
