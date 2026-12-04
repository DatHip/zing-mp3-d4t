import React, { memo, useEffect, useRef } from "react"

const CardSlider = memo(({ data }) => {
   const datas = data.items || data
   const timerRef = useRef(null)

   useEffect(() => {
      const slideImgs = document?.querySelectorAll(".container__slide-item")
      if (!slideImgs || slideImgs.length === 0) return

      let imgIndex = 2
      const slideShow = () => {
         const currentImgs = document?.querySelectorAll(".container__slide-item")
         if (!currentImgs || currentImgs.length === 0) return
         const slideImgFirst = document.querySelector(".container__slide-item.first")
         const slideImgSecond = document.querySelector(".container__slide-item.second")
         const slideImgThird = currentImgs[imgIndex]
         const slideImgFourth = currentImgs[imgIndex === currentImgs.length - 1 ? 0 : imgIndex + 1]

         slideImgFirst?.classList.replace("first", "fourth")
         slideImgFourth?.classList.replace("fourth", "third")
         slideImgThird?.classList.replace("third", "second")
         slideImgSecond?.classList.replace("second", "first")

         imgIndex++
         if (imgIndex >= currentImgs.length) {
            imgIndex = 0
         }
         timerRef.current = setTimeout(slideShow, 2300)
      }

      slideShow()
      return () => {
         if (timerRef.current) clearTimeout(timerRef.current)
      }
   }, [datas])

   return (
      <div className="container__slide">
         <div className="container__slide-show">
            {datas &&
               datas.length > 0 &&
               datas.map((e, index) => {
                  let classGird = "fourth"
                  if (index === 0) {
                     classGird = "first"
                  }
                  if (index === 1) {
                     classGird = "second"
                  }
                  if (index === 2) {
                     classGird = "third"
                  }

                  return (
                     <div key={e.encodeId} className={`container__slide-item ${classGird}`}>
                        <div
                           style={{
                              background: `url('${e.thumbnailM || e.thumbnail}') no-repeat center center / cover`,
                           }}
                           className="container__slide-img"
                        />
                     </div>
                  )
               })}
         </div>
      </div>
   )
})

export default CardSlider
