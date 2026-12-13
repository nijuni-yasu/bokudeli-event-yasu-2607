import { AVATAR_PRESET_PROTOCOL, parseAvatarPresetKey } from './temporaryProfile.js'
import type { AvatarPresetKey } from '../constants/temporaryProfile.js'

export type Sizes = 'large' | 'medium' | 'small'
export type ThumbnailLinks = { [K in Sizes]: string }

/**
 * アバター表示 px からサムネイル種別を決める。
 * thumbnailSize を渡したときは表示サイズよりそちらを優先する。
 */
export const resolveUserAvatarThumbnailSize = (displaySize: number | undefined, thumbnailSize?: Sizes): Sizes => {
  if (thumbnailSize != null) return thumbnailSize
  if (displaySize == null) return 'large'
  if (displaySize <= 50) return 'small'
  if (displaySize <= 100) return 'medium'
  return 'large'
}

const SIZE_LIST: {
  name: Sizes
  value: number
}[] = [
  {
    name: 'large',
    value: 500,
  },
  {
    name: 'medium',
    value: 100,
  },
  {
    name: 'small',
    value: 50,
  },
]

/**
 * 仮の画像（`user/public/avatar-presets/`）の URL を作る。
 * @param appOrigin 画像を配信する user アプリの origin（末尾スラッシュなし）。user アプリの画面では空文字でよい
 */
export const buildAvatarPresetLinks = (key: AvatarPresetKey, appOrigin: string): ThumbnailLinks => {
  const base = `${appOrigin}/avatar-presets/${key}`
  return { large: `${base}.png`, medium: `${base}_128.png`, small: `${base}_128.png` }
}

/**
 * サイズごとの画像 URL を返す。サイズ違いを持たない画像と、一覧に無い仮の画像は null。
 * @param appOrigin 仮の画像（`preset:`）を配信する user アプリの origin。user アプリの画面では省略する
 */
export const buildThumbnailsLinks = (
  userId: string,
  url: URL,
  firebaseStorageBaseUrl: string,
  cacheBuster?: number,
  appOrigin: string = '',
): ThumbnailLinks | null => {
  if (url.protocol === AVATAR_PRESET_PROTOCOL) {
    const presetKey = parseAvatarPresetKey(url.href)
    return presetKey == null ? null : buildAvatarPresetLinks(presetKey, appOrigin)
  }
  if (url.protocol === 'gs:') {
    const cacheSuffix = cacheBuster != null && cacheBuster > 0 ? `&t=${cacheBuster}` : ''
    return SIZE_LIST.reduce((result, size) => {
      const hostname = url.href.match(/^gs:\/\/([^/]+)(\/.*)$/)?.[1]
      const base = url.pathname.split('/').pop()?.split('.')
      const imageName = base?.[0]
      const ext = (base?.length ?? 0) > 1 ? '.' + base?.slice(1)?.join('.') : ''
      result[size.name] =
        `${firebaseStorageBaseUrl}b/${hostname}/o/` +
        encodeURIComponent(`users/${userId}/${imageName}_thumb_${size.name}${ext}`) +
        `?alt=media${cacheSuffix}`
      return result
    }, {} as ThumbnailLinks)
  } else if (url.hostname === 'graph.facebook.com') {
    return null
  } else {
    return SIZE_LIST.reduce((result, size) => {
      const sizedUrl = new URL(url.href)
      sizedUrl.pathname = sizedUrl.pathname.split('=')[0] + '=' + `s${size.value}-c`
      result[size.name] = sizedUrl.href
      return result
    }, {} as ThumbnailLinks)
  }
  /* else if (url.hostname === 'platform-lookaside.fbsbx.com') {
    return SIZE_LIST.reduce((result, size) => {
      url.searchParams.set('width', size.value.toString())
      url.searchParams.set('height', size.value.toString())
      result[size.name] = url.href
      return result
    }, {} as ThumbnailLinks)
  } */ // Facebook は後からサイズ変更には対応していない
}

/**
 * Get thumbnail URL for user image with custom size
 * @param userId - The user ID
 * @param imageUrl - The image URL (can be gs://, https:// or preset:)
 * @param size - The size type ('large', 'medium', 'small')
 * @param firebaseStorageBaseUrl - The Firebase Storage base URL (defaults to production URL)
 * @param appOrigin - The origin of the user app that serves preset images (required for absolute URLs, e.g. in mails)
 * @returns Thumbnail URL or empty string if no image
 */
export function getUserImageUrl(
  userId: string,
  imageUrl: string | undefined,
  size: Sizes,
  firebaseStorageBaseUrl: string,
  appOrigin: string = '',
): string {
  if (!imageUrl) {
    return ''
  }

  try {
    const url = new URL(imageUrl)

    const thumbnails = buildThumbnailsLinks(userId, url, firebaseStorageBaseUrl, undefined, appOrigin)
    if (thumbnails && thumbnails[size]) {
      return thumbnails[size]
    } else if (url.protocol === AVATAR_PRESET_PROTOCOL) {
      // 一覧に無いキーは画像が無い扱いにする（`preset:` の値は URL として読めない）
      return ''
    } else {
      return imageUrl
    }
  } catch (error) {
    console.error(`Failed to generate thumbnail URL: ${imageUrl}`, error)
    return ''
  }
}
