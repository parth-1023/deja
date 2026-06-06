export const getPermissionsAsync = jest.fn(() => Promise.resolve({ status: 'granted' }))
export const requestPermissionsAsync = jest.fn(() => Promise.resolve({ status: 'granted' }))
export const getAlbumsAsync = jest.fn(() => Promise.resolve([]))
export const getAssetsAsync = jest.fn(() => Promise.resolve({ assets: [], hasNextPage: false }))
export const MediaType = { photo: 'photo' }
export const SortBy = { creationTime: 'creationTime' }
