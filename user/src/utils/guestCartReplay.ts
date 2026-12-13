import { FirebaseError } from 'firebase/app'
import type { AddToCartRequest } from '@shokujii/common/apis/order.js'
import { getUserFacingFailedPreconditionMessage } from '@shokujii/common/utils/failedPreconditionMessage.js'
import type { GuestCartItem } from '@/utils/guestCart'

/** addToCart が断ったときのコード。もう一度呼んでも入らない。これ以外は通信の失敗などとみなす */
const REJECTED_CODES = [
  'functions/failed-precondition',
  'functions/invalid-argument',
  'functions/not-found',
  'functions/permission-denied',
]

/** getUserFacingFailedPreconditionMessage に無い addToCart の文言のうち、利用者にそのまま見せてよいもの */
const USER_FACING_MESSAGES = [
  '注文期限を過ぎています',
  '定員に達しています',
  'イベントがキャンセルされたため、カートに追加できません',
  'イベントが見つかりません',
  '注文なし参加は既に追加されています',
]

export type RejectedGuestCartItem = {
  id: string
  menu_name: string
  /** サーバーが返した理由。利用者に見せられる文言でないときは null */
  reason: string | null
}

/** @returns 断られたときは理由。もう一度試せる失敗のときは undefined */
export const resolveRejectedReason = (error: unknown): string | null | undefined => {
  if (!(error instanceof FirebaseError) || !REJECTED_CODES.includes(error.code)) {
    return undefined
  }
  return (
    getUserFacingFailedPreconditionMessage(error.message) ??
    USER_FACING_MESSAGES.find((message) => error.message.includes(message)) ??
    null
  )
}

const toAddToCartRequest = (item: GuestCartItem): AddToCartRequest => ({
  community_id: item.community_id,
  event_id: item.event_id,
  menus: [
    {
      menu_id: item.menu_id,
      count: item.count,
      // 登録までに価格が変わっていたら、サーバーに断らせる
      presented_menu_price: item.presented_menu_price,
      ...(item.selected_items != null ? { selected_items: item.selected_items } : {}),
    },
  ],
})

/**
 * 控えた内容を、ログインした人のカートに1行ずつ順番に追加する（#2592）。
 * まとめて呼ぶと、1行が断られただけで全部が入らなくなる。
 * 入った行と断られた行は控えから消し、もう一度試せる失敗の行は残す。
 *
 * 応答を受け取れなかった行は、サーバーでは入っていることがある。addToCart は呼ぶたびに注文を作るので、
 * 一度呼んだ行は自動では呼び直さない。利用者がカートを見て選んだとき（includeAttempted）だけ呼ぶ。
 *
 * addToCart は呼んだ時点でログインしている人のカートに入れる。途中で人が変わったら（canContinue が false）、
 * 残りの行には手を付けずに止める。
 */
export const replayGuestCart = async (
  guestCart: {
    getLatest: () => readonly GuestCartItem[]
    remove: (id: string) => void
    markAttempted: (id: string) => void
  },
  addToCart: (request: AddToCartRequest) => Promise<unknown>,
  {
    includeAttempted = false,
    canContinue = () => true,
  }: { includeAttempted?: boolean; canContinue?: () => boolean } = {},
): Promise<{ rejected: RejectedGuestCartItem[]; hasRetryable: boolean }> => {
  const rejected: RejectedGuestCartItem[] = []
  let hasRetryable = false
  for (const { id } of [...guestCart.getLatest()]) {
    if (!canContinue()) {
      break
    }
    const item = guestCart.getLatest().find((latest) => latest.id === id)
    if (item == null) {
      continue
    }
    if (item.attempted_at !== undefined && !includeAttempted) {
      hasRetryable = true
      continue
    }
    // 呼んでいる途中でページを閉じられても分かるよう、呼ぶ前に残す
    guestCart.markAttempted(id)
    try {
      await addToCart(toAddToCartRequest(item))
    } catch (error: unknown) {
      console.warn('Error adding a guest cart item:', error)
      const reason = resolveRejectedReason(error)
      if (reason === undefined) {
        hasRetryable = true
        continue
      }
      rejected.push({ id, menu_name: item.menu_name, reason })
    }
    guestCart.remove(id)
  }
  return { rejected, hasRetryable }
}
