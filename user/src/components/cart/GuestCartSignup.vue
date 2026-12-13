<script setup lang="ts">
import { useNotification } from '@shokujii/base/composable/notification'
import { useValidators } from '@shokujii/base/composable/validators.js'
import GoogleIcon from '@shokujii/base/icons/google.vue'
import { isInAppBrowser } from '@shokujii/base/utils/browser'
import { clearStalePendingLinkRequestOutsideAutoLinkage, setRedirectPath } from '@shokujii/base/utils/redirect'
import CartPassCodeDialog from '@/components/cart/CartPassCodeDialog.vue'
import { getCartPath, getUnauthenticatedEntry, type PassCodeMode } from '@/router/utils'
import { useGuestCartSyncStore } from '@/stores/guestCartSync'
import {
  clearCartSignupPending,
  readCartSignupPending,
  writeCartSignupPending,
  type CartSignupPending,
} from '@/utils/cartSignupPending'
import { startSnsAuthEntry } from '@/utils/snsAuthEntry'
import { useEmailPassCode } from '@/utils/useEmailPassCode'
import { useNavigateAfterSnsAuth } from '@/utils/useNavigateAfterSnsAuth'

/** 登録前のカート画面で、注文確認メールの送り先を確かめてログインする（#2591） */
const GOOGLE_PROVIDER_ID = 'google.com'

const route = useRoute()
const notification = useNotification()
const { t: $t } = useI18n()
const { requiredValidator, emailValidator } = useValidators()
const { sendPassCode } = useEmailPassCode()
const navigateAfterSnsAuth = useNavigateAfterSnsAuth()
const guestCartSyncStore = useGuestCartSyncStore()

// アプリ内ブラウザでは SNS のログインを使えないので、メールアドレスだけにする
const canUseOtherMethods = !isInAppBrowser(navigator.userAgent)

// コードを送ったあとにページを読み込み直したときは、コードの入力から続ける
const pending = ref<CartSignupPending | null>(readCartSignupPending(Date.now()))
const email = ref(pending.value?.email ?? '')
const isValid = ref(false)
const isLoading = ref<'email' | 'google' | null>(null)

const showCodeInput = (sentTo: string, mode: PassCodeMode): void => {
  pending.value = { email: sentTo, mode, sent_at: Date.now() }
  writeCartSignupPending(pending.value)
}

const editEmail = (): void => {
  pending.value = null
  clearCartSignupPending()
}

const sendCode = async (): Promise<void> => {
  if (!isValid.value || isLoading.value != null) {
    return
  }
  isLoading.value = 'email'
  const sentTo = email.value
  try {
    showCodeInput(sentTo, await sendPassCode(sentTo, 'register'))
  } catch (error: unknown) {
    console.warn('Error sending pass code on cart:', error)
    notification.show($t('guest_cart.send_code_failed'), 'error')
  } finally {
    isLoading.value = null
  }
}

const continueWithGoogle = async (): Promise<void> => {
  isLoading.value = 'google'
  clearStalePendingLinkRequestOutsideAutoLinkage({})
  setRedirectPath(getCartPath())
  try {
    // ポップアップがブロックされないよう、ボタン押下からログインの開始まで await を挟まない（#1965）
    await guestCartSyncStore.holdWhileSigningIn(async () => {
      const result = await startSnsAuthEntry('/cart', route.query, GOOGLE_PROVIDER_ID)
      if (result.status === 'cancelled') {
        notification.show($t('login.login_cancelled'), 'info')
        return
      }
      await navigateAfterSnsAuth(result.navigation)
    })
  } catch (error: unknown) {
    console.error(error)
    notification.show($t('login.login_fail', { sns_name: $t(`sns_name['${GOOGLE_PROVIDER_ID}']`) }), 'error')
  } finally {
    isLoading.value = null
  }
}
</script>

<template>
  <v-card class="pa-4 pa-sm-6">
    <p class="mb-4">{{ $t('guest_cart.discount_note') }}</p>
    <v-form v-model="isValid" @submit.prevent="sendCode">
      <label class="d-block mb-1 font-weight-bold" for="guest-cart-email">{{ $t('guest_cart.email_label') }}</label>
      <v-text-field
        id="guest-cart-email"
        v-model.trim="email"
        type="email"
        autocomplete="email"
        placeholder="example@example.com"
        :rules="[requiredValidator, emailValidator]"
      />
      <p class="my-3 text-body-2" v-html="$t('guest_cart.terms')" />
      <v-btn
        size="large"
        color="primary"
        block
        type="submit"
        :loading="isLoading === 'email'"
        :disabled="!isValid || isLoading === 'google'"
      >
        {{ $t('guest_cart.send_code') }}
      </v-btn>
    </v-form>

    <template v-if="canUseOtherMethods">
      <div class="d-flex align-center my-5">
        <v-divider />
        <span class="mx-3 text-body-2 text-no-wrap">{{ $t('guest_cart.or') }}</span>
        <v-divider />
      </div>
      <v-btn
        size="large"
        color="grey-900"
        variant="outlined"
        block
        :loading="isLoading === 'google'"
        :disabled="isLoading === 'email'"
        @click="continueWithGoogle"
      >
        <template #prepend>
          <v-icon :icon="GoogleIcon" size="22" />
        </template>
        <span class="ml-2">{{ $t('guest_cart.continue_with_google') }}</span>
      </v-btn>
      <div class="mt-3 text-center">
        <v-btn variant="text" color="grey-900" :disabled="isLoading != null" :to="getUnauthenticatedEntry()">
          {{ $t('guest_cart.other_methods') }}
        </v-btn>
      </div>
    </template>

    <CartPassCodeDialog
      v-if="pending != null"
      :email="pending.email"
      :mode="pending.mode"
      @sent="(mode) => pending != null && showCodeInput(pending.email, mode)"
      @edit-email="editEmail"
    />
  </v-card>
</template>
