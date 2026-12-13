<script setup lang="ts">
import Cart from '@shokujii/base/components/pages/cart.vue'
import { useCurrentUserStore } from '@shokujii/base/stores/currentUser.js'
import GuestCart from '@/components/cart/GuestCart.vue'
import { getCartFormPath, getOrdersPathAfterOrder } from '@/router/utils'

// ログイン状態は、この画面に入る前にルーターのガードが待っている
const currentUserStore = useCurrentUserStore()
</script>

<template>
  <GuestCart v-if="currentUserStore.firebaseUser == null" />
  <Cart
    v-else
    :resolve-orders-path="getOrdersPathAfterOrder"
    :resolve-form-answer-path="({ communityAccount, eventId }) => getCartFormPath(communityAccount, eventId)"
  />
</template>
