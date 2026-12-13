<script setup lang="ts">
import Cart from '@shokujii/base/components/pages/cart.vue'
import { useCurrentUserStore } from '@shokujii/base/stores/currentUser.js'
import GuestCart from '@/components/cart/GuestCart.vue'
import GuestCartNotice from '@/components/cart/GuestCartNotice.vue'
import { getCartFormPath, getOrdersPathAfterOrder } from '@/router/utils'
import { useGuestCartSyncStore } from '@/stores/guestCartSync'

// ログイン状態は、この画面に入る前にルーターのガードが待っている
const currentUserStore = useCurrentUserStore()
const guestCartSyncStore = useGuestCartSyncStore()
</script>

<template>
  <GuestCart v-if="currentUserStore.firebaseUser == null || guestCartSyncStore.isSigningIn" />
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
</template>
