<script setup lang="ts">
import { mdiClose } from '@mdi/js'
import { getAuth } from 'firebase/auth'
import { useNotification } from '@shokujii/base/composable/notification'
import { useValidators } from '@shokujii/base/composable/validators.js'
import GoogleIcon from '@shokujii/base/icons/google.vue'
import { isInAppBrowser } from '@shokujii/base/utils/browser'
import { clearStalePendingLinkRequestOutsideAutoLinkage, setRedirectPath } from '@shokujii/base/utils/redirect'
import CartPassCodePanel from '@/components/cart/CartPassCodePanel.vue'
import { getCartPath, getLogin, getProfile, type PassCodeMode } from '@/router/utils'
import { useGuestCartSyncStore } from '@/stores/guestCartSync'
import {
  clearCartSignupPending,
  readCartSignupPending,
  writeCartSignupPending,
  type CartSignupPending,
} from '@/utils/cartSignupPending'
import type { GuestCartPurpose } from '@/utils/guestCart'
import { breakAfterSentences } from '@/utils/sentenceLines'
import { startSnsAuthEntry } from '@/utils/snsAuthEntry'
import { useEmailPassCode } from '@/utils/useEmailPassCode'
import { useNavigateAfterSnsAuth } from '@/utils/useNavigateAfterSnsAuth'

/**
 * 登録前のカート画面で、注文に進むボタンを押したときに開くダイアログ（#2589）。
 * - 最初の1枚で「Google で続ける」と「メールアドレスで続ける」を選ぶ。Facebook・X の人はログイン画面へ移る
 * - メールアドレスでは、届いたパスコードを入力してログインする。登録済みの人も同じ入力欄から入る
 * - 新しく登録した人は、Google でもメールアドレスでもプロフィール編集を通し、保存したらカート画面に戻る
 * アプリ内ブラウザでは Google を使えないので、メールアドレスの入力から始める。
 * ログインするとカート画面がログイン後のものに切り替わるので、ダイアログはカート画面の外側に置く。
 */
const TITLE_ID = 'guest-cart-signup-title'
const GOOGLE_PROVIDER_ID = 'google.com'

const props = defineProps<{
  purpose: GuestCartPurpose
}>()

const isOpen = defineModel<boolean>({ required: true })

const route = useRoute()
const router = useRouter()
const notification = useNotification()
const { t: $t } = useI18n()
const { requiredValidator, emailValidator } = useValidators()
const { sendPassCode } = useEmailPassCode()
const navigateAfterSnsAuth = useNavigateAfterSnsAuth()
const guestCartSyncStore = useGuestCartSyncStore()

const canUseGoogle = !isInAppBrowser(navigator.userAgent)

type Panel = 'start' | 'email' | 'code'

/** コードを送った先。メールアドレスを直すときも、2枚目が滑って消えるまで残す */
const sent = ref<CartSignupPending | null>(null)
/** 新しくコードを送るたびに増やし、2枚目の入力と案内を空にする（送り直しでは増やさない） */
const sendCount = ref(0)
const firstPanel: Panel = canUseGoogle ? 'start' : 'email'
const panel = ref<Panel>(firstPanel)
const email = ref('')
const isValid = ref(false)
const isSending = ref(false)
const isConfirming = ref(false)
const isGoogleLoading = ref(false)

/** 開くたびに、コードを送ってから1時間以内ならコードの入力から続ける */
const restore = (): void => {
  const pending = readCartSignupPending(Date.now())
  if (pending == null) {
    panel.value = firstPanel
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
  if (isConfirming.value || isGoogleLoading.value) {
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

const onSignedIn = async (mode: PassCodeMode): Promise<void> => {
  isOpen.value = false
  if (mode === 'register') {
    // プロフィール編集の「この内容で始める」で、カート画面に戻す
    setRedirectPath(getCartPath())
    try {
      await router.push(getProfile(true))
    } catch (error: unknown) {
      console.error('Failed to open the profile after signing up on cart:', error)
    }
  }
}

const continueWithGoogle = async (): Promise<void> => {
  if (isGoogleLoading.value) {
    return
  }
  isGoogleLoading.value = true
  const cartPath = route.path
  clearStalePendingLinkRequestOutsideAutoLinkage({})
  // ポップアップがブロックされてリダイレクトに切り替わったときも、カート画面へ戻す
  setRedirectPath(getCartPath())
  try {
    // ポップアップがブロックされないよう、ボタン押下からログインの開始まで await を挟まない（#1965）
    await guestCartSyncStore.holdWhileSigningIn(async () => {
      const result = await startSnsAuthEntry('/cart', route.query, GOOGLE_PROVIDER_ID)
      if (result.status === 'cancelled') {
        notification.show($t('login.login_cancelled'), 'info')
        return
      }
      // 同じメールアドレスの別の方法で登録済みなら、自動連携の画面へ移る。終わるとカート画面に戻る
      if (result.navigation != null) {
        await navigateAfterSnsAuth(result.navigation)
        return
      }
      // ログインできなかったとき（案内は表示済み）と、待つ間に画面が移ったときは、何もしない
      if (getAuth().currentUser == null || router.currentRoute.value.path !== cartPath) {
        return
      }
      // ログインした人は、カート画面に留める（新しく登録した人は、上の navigation でプロフィール編集へ移る）。
      // 画面は移らないが、ログインした人に応じたルーターのガード（エンタープライズの利用者の制限など）は通す
      isOpen.value = false
      await router.replace({ path: cartPath, query: route.query, force: true })
      await navigateAfterSnsAuth(undefined)
    })
  } catch (error: unknown) {
    console.error(error)
    notification.show($t('login.login_fail', { sns_name: $t(`sns_name['${GOOGLE_PROVIDER_ID}']`) }), 'error')
  } finally {
    isGoogleLoading.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="isOpen" max-width="480" persistent :aria-labelledby="TITLE_ID">
    <v-card class="guest-cart-signup">
      <v-btn
        class="guest-cart-signup__close"
        :icon="mdiClose"
        variant="text"
        size="small"
        :disabled="isConfirming || isGoogleLoading"
        :aria-label="$t('guest_cart.close_signup')"
        @click="close"
      />
      <v-window v-model="panel" :touch="false">
        <v-window-item v-if="canUseGoogle" value="start" class="px-6 pb-8 pt-12">
          <h2 :id="panel === 'start' ? TITLE_ID : undefined" class="text-h5 font-weight-bold">
            {{ $t('guest_cart.start_title') }}
          </h2>
          <p class="mt-3 mb-6 text-body-2" v-html="$t('guest_cart.start_terms')" />
          <v-btn size="x-large" color="grey-900" block :loading="isGoogleLoading" @click="continueWithGoogle">
            <template #prepend>
              <v-icon :icon="GoogleIcon" size="22" />
            </template>
            <span class="ml-2">{{ $t('guest_cart.continue_with_google') }}</span>
          </v-btn>
          <v-btn
            class="mt-3"
            color="grey-900"
            variant="text"
            block
            :disabled="isGoogleLoading"
            @click="panel = 'email'"
          >
            {{ $t('guest_cart.continue_with_email') }}
          </v-btn>
          <p class="mt-6 mb-0 text-center text-body-2">
            <router-link :to="getLogin()">{{ $t('guest_cart.other_sns_login') }}</router-link>
          </p>
        </v-window-item>

        <v-window-item value="email" class="px-6 pb-8 pt-12">
          <h2 :id="panel === 'email' ? TITLE_ID : undefined" class="text-h5 font-weight-bold">
            {{ $t('guest_cart.email_title') }}
          </h2>
          <p class="mt-3 mb-6 text-pre-line">
            {{
              breakAfterSentences(
                props.purpose === 'participation'
                  ? $t('guest_cart.email_description_participation')
                  : $t('guest_cart.email_description_order'),
              )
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
          <v-btn
            v-if="canUseGoogle"
            class="mt-3"
            color="grey-900"
            variant="text"
            block
            :disabled="isSending"
            @click="panel = 'start'"
          >
            {{ $t('guest_cart.choose_other_method') }}
          </v-btn>
        </v-window-item>

        <v-window-item value="code" class="px-6 pb-8 pt-12">
          <CartPassCodePanel
            v-if="sent != null"
            :key="sendCount"
            :title-id="panel === 'code' ? TITLE_ID : undefined"
            :email="sent.email"
            :mode="sent.mode"
            @sent="(mode) => sent != null && keepSent(sent.email, mode)"
            @edit-email="editEmail"
            @update:confirming="(confirming) => (isConfirming = confirming)"
            @signed-in="onSignedIn"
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
