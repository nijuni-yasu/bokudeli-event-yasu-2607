import { describe, expect, it, vi } from 'vitest'
import type { Transaction } from 'firebase-admin/firestore'

vi.mock('firebase-admin/firestore', () => {
  const ref = { withConverter: () => ref }
  return {
    getFirestore: () => ({ collection: () => ({ doc: () => ref }) }),
    FieldValue: { delete: () => 'DELETE_FIELD' },
    Timestamp: { now: () => ({ toMillis: () => 0 }) },
  }
})

vi.mock('../utils/logger.js', () => ({
  createModuleLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}))

import { anonymizeUser, ShokujiiUser } from './user.js'

describe('anonymizeUser', () => {
  it('仮のままのユーザーが退会したら、名前・画像と一緒に印も戻す', async () => {
    const existing = new ShokujiiUser('u1', {
      user_name: 'ハンバーガー部長',
      user_image_url: 'preset:hamburger',
      is_temporary_profile: true,
      created_at: 1,
    })
    const set = vi.fn()
    const transaction = {
      get: vi.fn().mockResolvedValue({ data: () => existing }),
      set,
      update: vi.fn(),
    } as unknown as Transaction

    await anonymizeUser('u1', transaction)

    expect(set.mock.calls[0]?.[1]).toMatchObject({
      user_name: '-',
      user_image_url: '',
      is_temporary_profile: false,
      is_deleted: true,
    })
  })
})
