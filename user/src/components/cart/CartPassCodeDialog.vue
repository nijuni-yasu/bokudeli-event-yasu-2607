<script setup lang="ts">
import { FirebaseError } from 'firebase/app'
import { clearCartSignupPending } from '@/utils/cartSignupPending'
import type { PassCodeMode } from '@/router/utils'
import { useGuestCartSyncStore } from '@/stores/guestCartSync'
import { SwitchToLoginCodeError, useEmailPassCode } from '@/utils/useEmailPassCode'

/** カート画面の上で、メールアドレスに送った6桁のコードを入力してログインするダイアログ（#2591） */
const PASS_CODE_LENGTH = 6

const props = defineProps<{
  email: string
  mode: PassCodeMode
}>()

const emit = defineEmits<{
  /** コードを送り直した。登録済みだったときは、モードがログインに変わる */
  sent: [mode: PassCodeMode]
  'edit-email': []
}>()

const route = useRoute()
const router = useRouter()
const { t: $t } = useI18n()
const { sendPassCode, confirmPassCode } = useEmailPassCode()
const guestCartSyncStore = useGuestCartSyncStore()

const passCode = ref('')
const isConfirming = ref(false)
const isResending = ref(false)
const isResent = ref(false)
const errorMessage = ref<string | null>(null)

const confirm = async (input: string): Promise<void> => {
  isConfirming.value = true
  isResent.value = false
  errorMessage.value = null
  try {
    await guestCartSyncStore.holdWhileSigningIn(async () => {
      const result = await confirmPassCode(props.email, props.mode, input)
      if (result.status === 'switched-to-login') {
        passCode.value = ''
        emit('sent', 'login')
        return
      }
      clearCartSignupPending()
      // 画面は移らないが、ログインした人に応じたルーターのガード（エンタープライズの利用者の制限など）は通す
      await router.replace({ path: route.path, query: route.query, force: true })
    })
  } catch (error: unknown) {
    console.warn('Error confirming pass code on cart:', error)
    passCode.value = ''
    if (error instanceof SwitchToLoginCodeError) {
      errorMessage.value = $t('guest_cart.send_code_failed')
    } else if (error instanceof FirebaseError && error.code === 'functions/invalid-argument') {
      errorMessage.value = $t('guest_cart.code_mismatch')
    } else {
      errorMessage.value = $t('guest_cart.confirm_code_failed')
    }
  } finally {
    isConfirming.value = false
  }
}

watch(passCode, (input) => {
  if (input.length === PASS_CODE_LENGTH && !isConfirming.value) {
    void confirm(input)
  }
})

const resend = async (): Promise<void> => {
  isResending.value = true
  isResent.value = false
  errorMessage.value = null
  try {
    emit('sent', await sendPassCode(props.email, props.mode))
    passCode.value = ''
    isResent.value = true
  } catch (error: unknown) {
    console.warn('Error resending pass code on cart:', error)
    errorMessage.value = $t('guest_cart.send_code_failed')
  } finally {
    isResending.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="true" persistent max-width="480">
    <v-card class="px-4 py-8">
      <h2 class="text-h5 font-weight-bold text-center">{{ $t('guest_cart.enter_code') }}</h2>
      <p class="mt-3 mb-0 text-center text-break">{{ $t('guest_cart.enter_code_description', { email }) }}</p>
      <p class="mt-2 mb-0 text-center text-body-2">
        {{ mode === 'login' ? $t('guest_cart.login_code_description') : $t('guest_cart.register_code_description') }}
      </p>

      <v-otp-input
        v-model="passCode"
        class="my-2"
        autofocus
        :length="PASS_CODE_LENGTH"
        :disabled="isResending"
        :loading="isConfirming"
      />

      <div role="status" aria-live="polite">
        <v-alert v-if="errorMessage != null" type="error" variant="tonal" density="compact" class="mb-4">
          {{ errorMessage }}
        </v-alert>
        <v-alert v-else-if="isResent" type="success" variant="tonal" density="compact" class="mb-4">
          {{ $t('guest_cart.code_resent') }}
        </v-alert>
      </div>

      <v-btn color="grey-900" variant="text" block :disabled="isConfirming" :loading="isResending" @click="resend">
        {{ $t('guest_cart.resend_code') }}
      </v-btn>
      <v-btn color="grey-900" variant="text" block :disabled="isConfirming || isResending" @click="emit('edit-email')">
        {{ $t('guest_cart.edit_email') }}
      </v-btn>
    </v-card>
  </v-dialog>
</template>
