// Fallback is the deployed API, not localhost: a production build with the env
// var unset would otherwise ship "http://localhost:5000" and be blocked as
// mixed content on HTTPS, breaking every request with no visible error.
// Normalized two ways, because every endpoint below interpolates
// `${apiBaseUrl}/path`: trailing slashes would produce "//path" (Vercel answers
// with a 308 instead of serving it), and a base missing the /api suffix the
// backend mounts its router under would hit the server root, which replies with
// its health payload instead of data.
const rawBaseUrl = (process.env.REACT_APP_API_URL || "https://api-zingmp3.vercel.app/api").replace(/\/+$/, "")
const apiBaseUrl = rawBaseUrl.endsWith("/api") ? rawBaseUrl : `${rawBaseUrl}/api`

if (apiBaseUrl !== rawBaseUrl) {
   console.warn(`[config] REACT_APP_API_URL is "${rawBaseUrl}", missing the /api suffix — using "${apiBaseUrl}".`)
}

export const zingApi = {
   //  getMovieDetails: (movieId) => `${apiBaseUrl}/${movieId}?api_ey=${apiKey}`,
   getHomePage: () => `${apiBaseUrl}/home`,

   // get Zing Chart :
   getTopChart: () => `${apiBaseUrl}/homechart`,

   // get RadioPage :
   getRadioPage: () => `${apiBaseUrl}/radio`,

   // get New Feed :
   getNewFeed: (id, page) => `${apiBaseUrl}/newfeeds?id=${id}&page=${page}`,

   // get Mới Phát Hành :
   getNewSong: () => `${apiBaseUrl}/newreleasechart`,

   // get Thể Loại :
   getHubHome: () => `${apiBaseUrl}/hubhome`,
   // get Hub Detail:
   getHubDetail: (id) => `${apiBaseUrl}/hubdetails/${id}`,

   // get Top100Page :
   getTop100Page: () => `${apiBaseUrl}/top100`,

   // get List Mv :
   getListMv: (id, page) => `${apiBaseUrl}/listmv?id=${id}&page=${page}&count=19`,

   // get Category Mv :
   getCategoryMv: (id) => `${apiBaseUrl}/categorymv/${id}`,

   // get Mv:
   getVideoMv: (id) => `${apiBaseUrl}/mv/${id}`,

   // get getArtistPage:
   getArtistPage: (id) => `${apiBaseUrl}/artist/${id}`,

   // get getAlbumPage :
   getAlbumPage: (id) => `${apiBaseUrl}/playlist/${id}`,

   getSuggestedAlbum: (id) => `${apiBaseUrl}/suggestedplaylists/${id}`,

   //  get từ khóa hot  :
   getHotKeyApi: () => `${apiBaseUrl}/recommendkeyword`,

   // lấy key gợi ý :
   getHotSuggestionApi: (keyword) => `${apiBaseUrl}/suggestionkeyword?keyword=${encodeURIComponent(keyword)}`,

   getSearchByType: (keyword, type) =>
      `${apiBaseUrl}/searchtype?keyword=${encodeURIComponent(keyword)}&type=${encodeURIComponent(type)}`,

   //  bắt đầu search :
   getSearchAllKeyApi: (keyword) => `${apiBaseUrl}/searchall?keyword=${encodeURIComponent(keyword)}`,

   // Lyrics :
   getLyrics: (id) => `${apiBaseUrl}/songlyrics/${id}`,

   // Song streaming URLs (128kbps free, 320kbps VIP)
   getSongStream: (id) => `${apiBaseUrl}/song/${id}`,
}
