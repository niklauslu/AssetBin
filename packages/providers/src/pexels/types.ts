export interface PexelsPhotoSrc {
  original: string
  large2x: string
  large: string
  medium: string
  small: string
  portrait: string
  landscape: string
  tiny: string
}

export interface PexelsPhoto {
  id: number
  width: number
  height: number
  url: string
  photographer: string
  alt: string
  src: PexelsPhotoSrc
}

export interface PexelsVideoFile {
  id: number
  quality: string
  file_type: string
  width: number | null
  height: number | null
  link: string
}

export interface PexelsVideoPicture {
  id: number
  picture: string
  nr: number
}

export interface PexelsVideo {
  id: number
  width: number
  height: number
  url: string
  image: string
  duration: number
  user: { name: string }
  video_files: PexelsVideoFile[]
  video_pictures: PexelsVideoPicture[]
}

export interface PexelsPhotoResponse {
  photos: PexelsPhoto[]
  total_results: number
  page: number
  per_page: number
  next_page?: string
}

export interface PexelsVideoResponse {
  videos: PexelsVideo[]
  total_results: number
  page: number
  per_page: number
  next_page?: string
}
