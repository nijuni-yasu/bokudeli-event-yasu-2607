<script setup lang="ts">
import Cart from '@shokujii/base/components/pages/cart.vue'
import { useCurrentUserStore } from '@shokujii/base/stores/currentUser.js'
import GuestCart from '@/components/cart/GuestCart.vue'
import GuestCartNotice from '@/components/cart/GuestCartNotice.vue'
import GuestCartSignupDialog from '@/components/cart/GuestCartSignupDialog.vue'
import { getCartFormPath, getOrdersPathAfterOrder } from '@/router/utils'
import { useGuestCartStore } from '@/stores/guestCart'
import { useGuestCartSyncStore } from '@/stores/guestCartSync'
import { readCartSignupPending } from '@/utils/cartSignupPending'
import { isNoOrderParticipationOnly, type GuestCartPurpose } from '@/utils/guestCart'

// ログイン状態は、この画面に入る前にルーターのガードが待っている
const currentUserStore = useCurrentUserStore()
const guestCartStore = useGuestCartStore()
const guestCartSyncStore = useGuestCartSyncStore()

// ログインのダイアログは、ログイン後に名前を聞くことがあるので、登録前のカート画面の外に置く（#2589）
const isSignupOpen = ref(false)
const signupPurpose = ref<GuestCartPurpose>('order')

const openSignup = (purpose: GuestCartPurpose): void => {
  signupPurpose.value = purpose
  isSignupOpen.value = true
}

// コードを送ったあとにページが読み込み直されたときは、開き直してコードの入力から続ける。人が閉じたときは開かない
onMounted(() => {
  if (currentUserStore.firebaseUser != null) {
    return
  }
  const pending = readCartSignupPending(Date.now())
  if (pending != null && pending.dismissed !== true && guestCartStore.items.length > 0) {
    openSignup(isNoOrderParticipationOnly(guestCartStore.items) ? 'participation' : 'order')
  }
})
</script>

<template>
  <div>
    <GuestCart v-if="currentUserStore.firebaseUser == null || guestCartSyncStore.isSigningIn" @proceed="openSignup" />
    <div v-else-if="guestCartSyncStore.isPreparing" class="d-flex justify-center py-16">
      <v-progress-circular indeterminate color="primary" />
    </div>
    <template v-else>
      <GuestCartNotice />
      <Cart
        :resolve-orders-path="getOrdersPathAfterOrder"
        :resolve-form-answer-path="({ communityAccount, eventId }) => getCartFormPath(communityAccount, eventId)"
      />
    </template>
    <GuestCartSignupDialog v-model="isSignupOpen" :purpose="signupPurpose" />
  </div>
</template>
