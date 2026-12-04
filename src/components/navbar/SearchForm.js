import "tippy.js/animations/perspective-extreme.css"
import React, { useEffect, useMemo, useRef, useState } from "react"
import SuggestList from "components/navbar/SuggestList"
import Tippy from "@tippyjs/react"
import { useDispatch } from "react-redux"
import { fetchDataSearch, fetchHotKey, setName, setValueNew } from "features/search/searchSlice"
import debounce from "lodash/debounce"
import { useNavigate } from "react-router-dom"

const SearchForm = () => {
   const [open, setOpen] = useState(false)
   const [value, setValue] = useState("")
   const navigate = useNavigate()
   const dispatch = useDispatch()
   const inputRef = useRef(0)
   const refinput = useRef()

   useEffect(() => {
      const trimmed = value.trim()
      if (inputRef.current === 0 || !trimmed) return
      dispatch(fetchDataSearch(trimmed))
   }, [dispatch, value])

   const handleFocus = () => {
      setOpen(true)
      if (inputRef.current > 0) return
      inputRef.current++
      dispatch(fetchHotKey())
   }

   // Memoized so re-renders do not allocate a fresh debouncer per render and
   // bypass the 500ms window; cancelled on unmount so pending timers never fire.
   const handleUpdateQuery = useMemo(
      () =>
         debounce((nextValue) => {
            if (nextValue === "") {
               dispatch(setValueNew())
            }
            dispatch(setName(nextValue))

            if (nextValue.trim()) setValue(nextValue)
         }, 500),
      [dispatch]
   )

   useEffect(() => () => handleUpdateQuery.cancel(), [handleUpdateQuery])

   const handleSubmit = (e) => {
      e.preventDefault()
      navigate(`/tim-kiem/tatca/${refinput.current.value}`)
      setOpen(false)
   }
   return (
      <form onSubmit={handleSubmit} className={open ? "is-collapse" : ""}>
         <Tippy
            animation={"perspective-extreme"}
            onClickOutside={() => setOpen(false)}
            visible={open}
            content={<SuggestList refinput={refinput} value={value} setValue={setValue} setOpen={setOpen}></SuggestList>}
            interactive={true}
            arrow={false}
            offset={[0, 0]}
            placement={"bottom-start"}
            maxWidth={"auto"}
            // The wrapper below holds a button and an input, so it cannot take a
            // button role — and aria-expanded is invalid on a plain div. The
            // combobox state belongs on the input, which is what a screen reader
            // actually lands on.
            aria={{ expanded: false }}
         >
            <div className="form-level">
               <button type="submit" className="header_btn-search" aria-label="Tìm kiếm">
                  <i className="icon ic-search"></i>
               </button>
               <input
                  type="search"
                  ref={refinput}
                  // value={value}
                  onChange={(e) => handleUpdateQuery(e.target.value)}
                  onFocus={handleFocus}
                  className="header_search"
                  placeholder="Tìm kiếm bài hát, nghệ sĩ, lời bài hát..."
                  aria-label="Tìm kiếm bài hát, nghệ sĩ, lời bài hát"
                  role="combobox"
                  aria-expanded={open}
                  // Tippy only mounts the suggestion list while open. A dangling
                  // aria-controls is tolerated precisely because aria-expanded is
                  // false in that state, which is the pairing the spec expects.
                  aria-controls="search-suggestions"
                  aria-autocomplete="list"
               />
               {refinput?.current?.value?.length > 2 && open && (
                  <button
                     onClick={() => {
                        refinput.current.value = ""
                        dispatch(setValueNew())
                     }}
                     type="button"
                     className="header_btn-remove "
                     aria-label="Xoá từ khoá"
                  >
                     <i className="icon ic-close"></i>
                  </button>
               )}
            </div>
         </Tippy>
      </form>
   )
}

export default SearchForm
