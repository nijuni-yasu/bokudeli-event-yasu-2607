<script setup lang="ts">
import { mdiClose } from '@mdi/js'
import { useNotification } from '@shokujii/base/composable/notification'
import { useValidators } from '@shokujii/base/composable/validators.js'
import CartPassCodePanel from '@/components/cart/CartPassCodePanel.vue'
import type { PassCodeMode } from '@/router/utils'
import {
  clearCartSignupPending,
  readCartSignupPending,
  writeCartSignupPending,
  type CartSignupPending,
} from '@/utils/cartSignupPending'
import type { GuestCartPurpose } from '@/utils/guestCart'
import { useEmailPassCode } from '@/utils/useEmailPassCode'

/**
 * 登録前のカート画面で、注文に進むボタンを押したときに開くダイアログ（#2589）。
 * 1枚目でメールアドレスを入力し、2枚目で届いたコードを入力してログインする。登録済みの人も同じ入力欄から入る。
 * 分かれ道を増やさないため、SNS のボタンは置かない。
 */
const TITLE_ID = 'guest-cart-signup-title'

const props = defineProps<{
  purpose: GuestCartPurpose
}>()

const isOpen = defineModel<boolean>({ required: true })

const notification = useNotification()
const { t: $t } = useI18n()
const { requiredValidator, emailValidator } = useValidators()
const { sendPassCode } = useEmailPassCode()

type Panel = 'email' | 'code'

/** コードを送った先。メールアドレスを直すときも、2枚目が滑って消えるまで残す */
const sent = ref<CartSignupPending | null>(null)
/** 新しくコードを送るたびに増やし、2枚目の入力と案内を空にする（送り直しでは増やさない） */
const sendCount = ref(0)
const panel = ref<Panel>('email')
const email = ref('')
const isValid = ref(false)
const isSending = ref(false)
const isConfirming = ref(false)

/** 開くたびに、コードを送ってから1時間以内ならコードの入力から続ける */
const restore = (): void => {
  const pending = readCartSignupPending(Date.now())
  if (pending == null) {
    panel.value = 'email'
    return
  }
  const reopened = { email: pending.email, mode: pending.mode, sent_at: pending.sent_at }
  writeCartSignupPending(reopened)
  sent.value = reopened
  email.value = reopened.email
  panel.value = 'code'
}

watch(
  isOpen,
  (open) => {
    if (open) {
      restore()
    }
  },
  { immediate: true },
)

const close = (): void => {
  if (isConfirming.value) {
    return
  }
  const pending = readCartSignupPending(Date.now())
  if (pending != null) {
    writeCartSignupPending({ ...pending, dismissed: true })
  }
  isOpen.value = false
}

const keepSent = (sentTo: string, mode: PassCodeMode): void => {
  sent.value = { email: sentTo, mode, sent_at: Date.now() }
  writeCartSignupPending(sent.value)
}

const editEmail = (): void => {
  clearCartSignupPending()
  panel.value = 'email'
}

const sendCode = async (): Promise<void> => {
  if (!isValid.value || isSending.value) {
    return
  }
  isSending.value = true
  const sentTo = email.value
  try {
    keepSent(sentTo, await sendPassCode(sentTo, 'register'))
    sendCount.value++
    panel.value = 'code'
  } catch (error: unknown) {
    console.warn('Error sending pass code on cart:', error)
    notification.show($t('guest_cart.send_code_failed'), 'error')
  } finally {
    isSending.value = false
  }
}
</script>

<template>
  <v-dialog
    :model-value="isOpen"
    max-width="480"
    :persistent="isConfirming"
    :aria-labelledby="TITLE_ID"
    @update:model-value="(open) => !open && close()"
  >
    <v-card class="guest-cart-signup">
      <v-btn
        class="guest-cart-signup__close"
        :icon="mdiClose"
        variant="text"
        size="small"
        :disabled="isConfirming"
        :aria-label="$t('guest_cart.close_signup')"
        @click="close"
      />
      <v-window v-model="panel" :touch="false">
        <v-window-item value="email" class="px-6 pb-8 pt-12">
          <h2 :id="panel === 'email' ? TITLE_ID : undefined" class="text-h5 font-weight-bold">
            {{ $t('guest_cart.email_title') }}
          </h2>
          <p class="mt-3 mb-6">
            {{
              props.purpose === 'participation'
                ? $t('guest_cart.email_description_participation')
                : $t('guest_cart.email_description_order')
            }}
          </p>
          <v-form v-model="isValid" @submit.prevent="sendCode">
            <label class="d-block mb-1 font-weight-bold" for="guest-cart-email">{{
              $t('guest_cart.email_label')
            }}</label>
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
        </v-window-item>

        <v-window-item value="code" class="px-6 pb-8 pt-12">
          <CartPassCodePanel
            v-if="sent != null"
            :key="sendCount"
            :title-id="panel === 'code' ? TITLE_ID : undefined"
            :email="sent.email"
            :mode="sent.mode"
            :purpose="props.purpose"
            @sent="(mode) => sent != null && keepSent(sent.email, mode)"
            @edit-email="editEmail"
            @update:confirming="(confirming) => (isConfirming = confirming)"
          />
        </v-window-item>
      </v-window>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
.guest-cart-signup__close {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
}
</style>
