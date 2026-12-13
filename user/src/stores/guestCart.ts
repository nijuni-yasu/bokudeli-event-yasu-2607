import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  addGuestCartItem,
  countGuestCartItems,
  GUEST_CART_STORAGE_KEY,
  readGuestCart,
  writeGuestCart,
  type GuestCartItem,
  type GuestCartItemInput,
} from '@/utils/guestCart'

/** 未ログインの人がカートに追加した内容（#1716）。控える場所と決まりは utils/guestCart を参照 */
export const useGuestCartStore = defineStore('guestCart', () => {
  const items = ref<GuestCartItem[]>(readGuestCart())
  const count = computed(() => countGuestCartItems(items.value))

  // localStorage に書けない環境では、ページを開いている間だけメモリに持つ
  let isPersisted = true

  /** ほかのタブの変更を消さないよう、書く直前の内容に対して変更する */
  const update = (change: (current: readonly GuestCartItem[]) => GuestCartItem[]): void => {
    const next = change(isPersisted ? readGuestCart() : items.value)
    isPersisted = writeGuestCart(next)
    items.value = next
  }

  const add = (input: GuestCartItemInput): void => {
    update((current) => addGuestCartItem(current, input, { id: crypto.randomUUID(), now: Date.now() }))
  }

  const remove = (id: string): void => {
    update((current) => current.filter((item) => item.id !== id))
  }

  const removeEvent = (eventId: string): void => {
    update((current) => current.filter((item) => item.event_id !== eventId))
  }

  window.addEventListener('storage', (event) => {
    // key が null なのは、ほかのタブで localStorage が丸ごと消されたとき
    if (event.key === GUEST_CART_STORAGE_KEY || event.key === null) {
      items.value = readGuestCart()
    }
  })

  return { items, count, add, remove, removeEvent }
})
