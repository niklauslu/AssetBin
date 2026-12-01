export interface PixabayImageHit {
  id: number
  pageURL: string
  tags: string
  previewURL: string
  webformatURL: string
  largeImageURL: string
  imageURL?: string
  fullHDURL?: string
  imageWidth: number
  imageHeight: number
  imageSize: number
  user: string
}

export interface PixabayVideoRendition {
  url: string
  width: number
  height: number
  size: number
  thumbnail: string
}

export interface PixabayVideoHit {
  id: number
  pageURL: string
  tags: string
  duration: number
  videos: {
    large?: PixabayVideoRendition
    medium?: PixabayVideoRendition
    small?: PixabayVideoRendition
    tiny?: PixabayVideoRendition
  }
  user: string
}

export interface PixabayImageResponse {
  total: number
  totalHits: number
  hits: PixabayImageHit[]
}

export interface PixabayVideoResponse {
  total: number
  totalHits: number
  hits: PixabayVideoHit[]
}
