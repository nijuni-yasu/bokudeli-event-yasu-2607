import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick, reactive } from 'vue'
import { FirebaseError } from 'firebase/app'
import { SOLD_OUT_MENU_ERROR_MESSAGE } from '@shokujii/common/utils/assertEventMenusOrderable.js'
import { writeGuestCart, type GuestCartItem } from '@/utils/guestCart'
import { useGuestCartStore } from '@/stores/guestCart'
import { useGuestCartSyncStore } from '@/stores/guestCartSync'

const mocks = vi.hoisted(() => ({
  addToCart: vi.fn(),
  auth: { currentUser: null as { uid: string } | null },
  currentUserStore: { firebaseUser: null as object | null },
}))

vi.mock('firebase/auth', () => ({ getAuth: () => mocks.auth }))
vi.mock('@shokujii/base/apis/order', () => ({ addToCart: mocks.addToCart }))
vi.mock('@shokujii/base/stores/user.js', () => ({ useUserStore: () => ({ exists: true }) }))
vi.mock('@shokujii/base/stores/currentUser.js', () => ({ useCurrentUserStore: () => mocks.currentUserStore }))

const item = (id: string): GuestCartItem => ({
  id,
  community_id: 'community',
  community_account: 'account',
  event_id: 'event',
  menu_id: `menu-${id}`,
  menu_name: `メニュー${id}`,
  count: 1,
  presented_menu_price: 1000,
  added_at: 1,
})

const signIn = (uid: string | null): void => {
  const user = uid == null ? null : { uid, getIdTokenResult: async () => ({ claims: {} }) }
  mocks.auth.currentUser = user
  mocks.currentUserStore.firebaseUser = user
}

/** ほかのタブの代わりに、待ち行列を手で進められるロック */
const createLocks = () => {
  let tail: Promise<unknown> = Promise.resolve()
  return {
    request: (_name: string, _options: unknown, run: () => Promise<void>): Promise<void> => {
      const result = tail.then(run)
      tail = result.catch(() => {})
      return result
    },
  }
}

const createDeferred = () => {
  let resolve: () => void = () => {}
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('guestCartSync', () => {
  let locks: ReturnType<typeof createLocks>

  beforeEach(() => {
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    })
    vi.stubGlobal('window', { addEventListener: () => {} })
    locks = createLocks()
    vi.stubGlobal('navigator', { locks })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    mocks.addToCart.mockReset().mockResolvedValue(undefined)
    mocks.currentUserStore = reactive({ firebaseUser: null })
    signIn(null)
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('ほかのタブが追加している間は、終わるまで読み込み中のままにする', async () => {
    writeGuestCart([item('1')])
    const otherTab = createDeferred()
    void locks.request('', {}, () => otherTab.promise)
    const sync = useGuestCartSyncStore()

    signIn('a')
    await vi.waitFor(() => expect(sync.isSyncing).toBe(true))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(sync.isPreparing).toBe(true)
    expect(mocks.addToCart).not.toHaveBeenCalled()

    // ほかのタブが入れ終えた
    writeGuestCart([])
    otherTab.resolve()
    await vi.waitFor(() => expect(sync.isPreparing).toBe(false))
    expect(mocks.addToCart).not.toHaveBeenCalled()
    expect(sync.hasNotice).toBe(false)
  })

  it('途中で別の人に変わったら残りを止め、新しい人の分として追加し直す', async () => {
    writeGuestCart([item('1'), item('2')])
    const first = createDeferred()
    const calls: string[] = []
    mocks.addToCart.mockImplementation(async (request: { menus: { menu_id: string }[] }) => {
      calls.push(`${mocks.auth.currentUser?.uid}:${request.menus[0].menu_id}`)
      if (calls.length === 1) {
        await first.promise
        throw new FirebaseError('functions/failed-precondition', SOLD_OUT_MENU_ERROR_MESSAGE)
      }
    })
    const sync = useGuestCartSyncStore()

    signIn('a')
    await vi.waitFor(() => expect(calls).toEqual(['a:menu-1']))
    signIn(null)
    await nextTick()
    signIn('b')
    await nextTick()
    first.resolve()

    await vi.waitFor(() => expect(useGuestCartStore().getLatest()).toEqual([]))
    await vi.waitFor(() => expect(sync.isSyncing).toBe(false))
    expect(calls).toEqual(['a:menu-1', 'b:menu-2'])
    // a さんが断られた理由は、b さんに見せない
    expect(sync.rejectedItems).toEqual([])
  })

  it('断られた理由を、同じ人がログインしているほかのタブへ配る', async () => {
    writeGuestCart([item('1')])
    mocks.addToCart.mockRejectedValue(new FirebaseError('functions/failed-precondition', SOLD_OUT_MENU_ERROR_MESSAGE))
    const received = vi.fn()
    const otherTab = new BroadcastChannel('shokujii:guest_cart_sync')
    otherTab.addEventListener('message', (event) => received(event.data))
    useGuestCartSyncStore()

    signIn('a')

    await vi.waitFor(() =>
      expect(received).toHaveBeenCalledWith({
        uid: 'a',
        rejectedItems: [{ id: '1', menu_name: 'メニュー1', reason: SOLD_OUT_MENU_ERROR_MESSAGE }],
        hasRetryable: false,
      }),
    )
    otherTab.close()
  })
})
