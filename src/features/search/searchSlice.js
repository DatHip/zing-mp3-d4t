import { createAsyncThunk, createSlice } from "@reduxjs/toolkit"
import { fetchHotKey as fetchHotKeyApi, fetchSuggestKeyword } from "api/zingClient"
import { queryKeys } from "api/queryKeys"
import { queryClient } from "lib/queryClient"

const initialState = {
   entities: "",
   loading: false,
   entitiesNew: "",
   names: "",
}

const fetchHotKey = createAsyncThunk("formSearch/fetchHotKey", () =>
   queryClient.fetchQuery(queryKeys.hotKey(), fetchHotKeyApi, {
      staleTime: 30 * 60 * 1000,
   })
)

const fetchDataSearch = createAsyncThunk("formSearch/fetchDataSearch", async (name) => {
   const keyword = String(name || "").trim()
   if (!keyword) return ""
   const data = await queryClient.fetchQuery(
      queryKeys.suggestKeyword(keyword),
      () => fetchSuggestKeyword(keyword),
      { staleTime: 5 * 60 * 1000 }
   )
   return data?.items
})

const formSearch = createSlice({
   name: "formSearch",
   initialState,
   reducers: {
      setName: (state, action) => {
         state.names = action.payload
      },

      setValueNew: (state, action) => {
         state.entitiesNew = ""
      },
   },
   extraReducers: (builder) => {
      builder.addCase(fetchDataSearch.fulfilled, (state, action) => {
         state.entitiesNew = action.payload
         state.loading = false
      })

      builder.addCase(fetchDataSearch.pending, (state, action) => {
         state.loading = true
      })
      builder.addCase(fetchDataSearch.rejected, (state, action) => {
         state.loading = false
      })

      builder.addCase(fetchHotKey.fulfilled, (state, action) => {
         state.entities = action.payload
         state.loading = false
      })
      builder.addCase(fetchHotKey.pending, (state, action) => {
         state.loading = true
      })
      builder.addCase(fetchHotKey.rejected, (state, action) => {
         state.loading = false
      })
   },
})

export default formSearch.reducer

export const { setName, setValueNew } = formSearch.actions
export { fetchHotKey, formSearch, fetchDataSearch }
