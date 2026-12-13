import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ShokujiiUser } from '../stores/user.js'

vi.mock('firebase-admin/storage', () => ({ getStorage: vi.fn() }))

vi.mock('./logger.js', () => ({
  createModuleLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}))

vi.mock('./urls.js', () => ({ getEventSiteOrigin: () => 'https://example.com' }))

import { buildValidNameRows } from './namesPrintPdf.js'

const fetchMock = vi.fn()

const buildPhoto = async (userImageUrl: string): Promise<string | undefined> => {
  const user = { user_name: 'ハンバーガー部長', user_image_url: userImageUrl } as ShokujiiUser
  const rows = await buildValidNameRows([{ userId: 'u1', menuName: 'menu' }], new Map([['u1', user]]))
  return rows[0]?.photo
}

const defaultPhoto = `data:image/png;base64,${fs
  .readFileSync(path.join(process.cwd(), 'assets', 'namesPrint', 'default_profile.png'))
  .toString('base64')}`

describe('buildValidNameRows の仮の画像', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    fetchMock.mockReset()
  })

  it('preset: の値を user アプリの絶対 URL から読み、JPEG にして返す', async () => {
    const png = await sharp({ create: { width: 512, height: 512, channels: 3, background: '#ffcc00' } })
      .png()
      .toBuffer()
    fetchMock.mockResolvedValue(new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } }))

    const photo = await buildPhoto('preset:hamburger')

    expect(fetchMock).toHaveBeenCalledWith('https://example.com/avatar-presets/hamburger.png')
    expect(photo).toMatch(/^data:image\/jpeg;base64,/)
  })

  it('画像が無く Hosting が index.html を返したときは、既定の画像にする', async () => {
    fetchMock.mockResolvedValue(
      new Response('<!DOCTYPE html>', { headers: { 'content-type': 'text/html; charset=utf-8' } }),
    )

    expect(await buildPhoto('preset:hamburger')).toBe(defaultPhoto)
  })

  it('一覧に無いキーは読みに行かず、既定の画像にする', async () => {
    expect(await buildPhoto('preset:unknown')).toBe(defaultPhoto)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
