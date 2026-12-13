<script setup lang="ts">
import { useNotification } from '@shokujii/base/composable/notification'
import { useValidators } from '@shokujii/base/composable/validators.js'
import CartPassCodeDialog from '@/components/cart/CartPassCodeDialog.vue'
import GuestCartSteps from '@/components/cart/GuestCartSteps.vue'
import type { PassCodeMode } from '@/router/utils'
import {
  clearCartSignupPending,
  readCartSignupPending,
  writeCartSignupPending,
  type CartSignupPending,
} from '@/utils/cartSignupPending'
import { useEmailPassCode } from '@/utils/useEmailPassCode'

/**
 * 登録前のカート画面で、メールアドレスを確かめてログインする（#2591）。
 * 登録済みの人も同じ入力欄からログインする。分かれ道を増やさないため、SNS のボタンは置かない。
 */

const notification = useNotification()
const { t: $t } = useI18n()
const { requiredValidator, emailValidator } = useValidators()
const { sendPassCode } = useEmailPassCode()

// コードを送ったあとにページを読み込み直したときは、コードの入力から続ける
const pending = ref<CartSignupPending | null>(readCartSignupPending(Date.now()))
const email = ref(pending.value?.email ?? '')
const isValid = ref(false)
const isSending = ref(false)

const showCodeInput = (sentTo: string, mode: PassCodeMode): void => {
  pending.value = { email: sentTo, mode, sent_at: Date.now() }
  writeCartSignupPending(pending.value)
}

const editEmail = (): void => {
  pending.value = null
  clearCartSignupPending()
}

const sendCode = async (): Promise<void> => {
  if (!isValid.value || isSending.value) {
    return
  }
  isSending.value = true
  const sentTo = email.value
  try {
    showCodeInput(sentTo, await sendPassCode(sentTo, 'register'))
  } catch (error: unknown) {
    console.warn('Error sending pass code on cart:', error)
    notification.show($t('guest_cart.send_code_failed'), 'error')
  } finally {
    isSending.value = false
  }
}
</script>

<template>
  <v-card class="pa-4 pa-sm-6">
    <GuestCartSteps />
    <h2 class="mt-6 text-h5 font-weight-bold">{{ $t('guest_cart.signup_title') }}</h2>
    <p class="mt-2 mb-6">{{ $t('guest_cart.signup_description') }}</p>
    <v-form v-model="isValid" @submit.prevent="sendCode">
      <label class="d-block mb-1 font-weight-bold" for="guest-cart-email">{{ $t('guest_cart.email_label') }}</label>
      <v-text-field
        id="guest-cart-email"
        v-model.trim="email"
        type="email"
        autocomplete="email"
        placeholder="example@example.com"
        aria-describedby="guest-cart-email-note"
        :rules="[requiredValidator, emailValidator]"
      />
      <p id="guest-cart-email-note" class="mt-1 mb-0 text-body-2">{{ $t('guest_cart.email_note') }}</p>
      <p class="my-4 text-body-2" v-html="$t('guest_cart.terms')" />
      <v-btn size="large" color="primary" block type="submit" :loading="isSending" :disabled="!isValid">
        {{ $t('guest_cart.send_code') }}
      </v-btn>
    </v-form>

    <CartPassCodeDialog
      v-if="pending != null"
      :email="pending.email"
      :mode="pending.mode"
      @sent="(mode) => pending != null && showCodeInput(pending.email, mode)"
      @edit-email="editEmail"
    />
  </v-card>
</template>
