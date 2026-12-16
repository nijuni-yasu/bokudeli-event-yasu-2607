import type { MenuPriceLine } from '@shokujii/common/utils/menuOption.js'

/** カート画面の注文内容の表の1行。ログイン後と登録前のカート画面で共用する */
export type CartOrderMenuRow = {
  key: string
  name: string
  /** オプションを選んだときの内訳。選んでいないときは空 */
  priceLines: MenuPriceLine[]
  count: number
  menuPrice: number
  /** 主催者が負担する額（数量分） */
  totalDiscount: number
  /** 「食事は持参する」。数量は1のまま増減できない */
  isNoOrderParticipation: boolean
  /** 削除のボタンを出す */
  removable: boolean
  isSoldOut: boolean
  /** 数量に上限のあるメニューの残り。上限が無いときは null */
  limitRemaining: number | null
  canIncrement: boolean
  isUpdating: boolean
}
