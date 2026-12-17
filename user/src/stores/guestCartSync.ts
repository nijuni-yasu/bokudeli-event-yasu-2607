import { computed, ref, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import { getAuth } from 'firebase/auth'
import { addToCart } from '@shokujii/base/apis/order'
import { useCurrentUserStore } from '@shokujii/base/stores/currentUser.js'
import { useUserStore, type UserStore } from '@shokujii/base/stores/user.js'
import { isEnterpriseUserFromClaims } from '@shokujii/base/utils/enterpriseUserClaims.js'
import { useGuestCartStore } from '@/stores/guestCart'
import { replayGuestCart, type RejectedGuestCartItem } from '@/utils/guestCartReplay'

const LOCK_NAME = 'shokujii:guest_cart_sync'
/** ほかのタブを待つ上限。裏のタブは OS に止められ、ロックを離さないことがある */
const LOCK_WAIT_MS = 20_000
const CHANNEL_NAME = 'shokujii:guest_cart_sync'

/** 呼び直したタブから、ほかのタブへ配る結果 */
type SyncResultMessage = {
  uid: string
  rejectedItems: RejectedGuestCartItem[]
  hasRetryable: boolean
}

/**
 * 複数のタブで同時にログインしたとき、同じ行を二重に追加しないよう、1つのタブずつ走らせる。
 * ほかのタブが終わるまで待つのは、途中までしか入っていないカートで注文させないため。
 * 待ちきれなければそのまま走らせる。一度呼んだ行には印が付いているので、二重には呼ばない。
 */
const runInOneTab = async (run: () => Promise<void>): Promise<void> => {
  if (navigator.locks == null) {
    await run()
    return
  }
  const waiting = new AbortController()
  const timer = setTimeout(() => waiting.abort(), LOCK_WAIT_MS)
  try {
    await navigator.locks.request(LOCK_NAME, { signal: waiting.signal }, async () => {
      clearTimeout(timer)
      await run()
    })
  } catch (error: unknown) {
    if (!waiting.signal.aborted) {
      throw error
    }
    await run()
  }
}

/**
 * ログインしたら、ブラウザに控えた内容でカート追加を呼び直す（#2592）。
 * どの画面でログインしても走るよう、レイアウトから使い始める。
 */
export const useGuestCartSyncStore = defineStore('guestCartSync', () => {
  const currentUserStore = useCurrentUserStore()
  const guestCartStore = useGuestCartStore()

  /** カート画面でログインの処理が続いている間は true */
  const isSigningIn = ref(false)
  const isSyncing = ref(false)
  const rejectedItems = ref<RejectedGuestCartItem[]>([])
  const hasRetryable = ref(false)
  /** 走っている間に、次にログインした人の分を頼まれたか */
  let isRequestedWhileSyncing = false

  const uid = computed(() => currentUserStore.firebaseUser?.uid ?? null)
  const userStore = shallowRef<UserStore | null>(null)
  /** users の文書があるか。読み込み中は null */
  const userExists = computed(() => userStore.value?.exists ?? null)

  /**
   * 呼び直してよい人の uid。まだなら null。
   * SNS で新規登録すると、users の文書ができる前に Auth のユーザーだけがある時間がある。
   * /login ではそのユーザーを消して登録画面へ送るので、文書ができるまで控えに手を付けない
   */
  const readyUid = computed(() => (userExists.value === true && !isSigningIn.value ? uid.value : null))

  /** 入らなかったメニューの知らせが残っているか */
  const hasNotice = computed(() => rejectedItems.value.length > 0 || hasRetryable.value)

  /** 控えた内容がカートに入るのを待っているか。待つ間は、まだ空のカートを見せない */
  const isPreparing = computed(
    () => isSyncing.value || (uid.value != null && userExists.value == null && guestCartStore.count > 0),
  )

  // 呼び直すのは1つのタブだけなので、利用者が見ているのが別のタブでも結果が分かるように配る
  const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME)
  channel?.addEventListener('message', ({ data }: MessageEvent<SyncResultMessage>) => {
    if (data.uid === uid.value) {
      rejectedItems.value = data.rejectedItems
      hasRetryable.value = data.hasRetryable
    }
  })

  const publishResult = (): void => {
    if (uid.value == null) {
      return
    }
    const message: SyncResultMessage = {
      uid: uid.value,
      // リアクティブなオブジェクトは postMessage で送れない
      rejectedItems: rejectedItems.value.map((item) => ({ ...item })),
      hasRetryable: hasRetryable.value,
    }
    channel?.postMessage(message)
  }

  const sync = async ({ includeAttempted = false }: { includeAttempted?: boolean } = {}): Promise<void> => {
    const user = currentUserStore.firebaseUser
    if (isSyncing.value) {
      isRequestedWhileSyncing = true
      return
    }
    if (user == null || guestCartStore.getLatest().length === 0) {
      return
    }
    isSyncing.value = true
    hasRetryable.value = false
    // 途中でログインしている人が変わったら、前の人の結果を今の人に見せない
    const isSameUser = (): boolean => getAuth().currentUser?.uid === user.uid && uid.value === user.uid
    try {
      // エンタープライズの利用者はこのアプリを使えない（router のガードと同じ）
      if (isEnterpriseUserFromClaims((await user.getIdTokenResult()).claims)) {
        return
      }
      await runInOneTab(async () => {
        // 待っている間に、ほかのタブが済ませていることがある。その結果を空の結果で上書きしない
        const latest = guestCartStore.getLatest()
        if (!isSameUser()) {
          return
        }
        if (!includeAttempted && latest.every((item) => item.attempted_at !== undefined)) {
          hasRetryable.value = latest.length > 0
          return
        }
        const result = await replayGuestCart(guestCartStore, addToCart, {
          includeAttempted,
          canContinue: isSameUser,
        })
        if (!isSameUser()) {
          return
        }
        rejectedItems.value = [...rejectedItems.value, ...result.rejected]
        hasRetryable.value = result.hasRetryable
        publishResult()
      })
    } catch (error: unknown) {
      console.error(error)
      hasRetryable.value = isSameUser()
    } finally {
      isSyncing.value = false
      if (isRequestedWhileSyncing) {
        isRequestedWhileSyncing = false
        if (readyUid.value != null) {
          void sync()
        }
      }
    }
  }

  /** カートに入ったか分からずに残った行も含めて、もう一度呼ぶ */
  const retry = (): Promise<void> => sync({ includeAttempted: true })

  const clearResult = (): void => {
    rejectedItems.value = []
    hasRetryable.value = false
  }

  /** お知らせを閉じる。入ったか分からない行は控えから消し、次に開いたときに出さない */
  const dismiss = (): void => {
    for (const item of guestCartStore.getLatest()) {
      if (item.attempted_at !== undefined) {
        guestCartStore.remove(item.id)
      }
    }
    clearResult()
    publishResult()
  }

  /** カート画面からログインする処理を包む。終わるまで呼び直しを待たせ、登録前のカート画面を出したままにする */
  const holdWhileSigningIn = async (signIn: () => Promise<void>): Promise<void> => {
    isSigningIn.value = true
    try {
      await signIn()
    } finally {
      isSigningIn.value = false
    }
  }

  watch(
    uid,
    (currentUid) => {
      userStore.value = currentUid != null ? useUserStore(currentUid) : null
      clearResult()
    },
    { immediate: true },
  )

  watch(
    readyUid,
    (currentReadyUid) => {
      if (currentReadyUid != null) {
        void sync()
      }
    },
    { immediate: true },
  )

  return {
    isSigningIn,
    isSyncing,
    isPreparing,
    rejectedItems,
    hasRetryable,
    hasNotice,
    retry,
    dismiss,
    holdWhileSigningIn,
  }
})
