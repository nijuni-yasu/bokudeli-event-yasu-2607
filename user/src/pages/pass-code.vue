<script setup lang="ts">
import { FirebaseError } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import logo from '@/assets/images/shokujii/shokujii_logo.png'
import ConfirmDialog from '@shokujii/base/components/ConfirmDialog.vue'
import { useNotification } from '@shokujii/base/composable/notification'
import { useCurrentUserStore } from '@shokujii/base/stores/currentUser'
import {
  getHomePath,
  getLogin,
  getProfile,
  getRegister,
  getUnauthenticatedEntry,
  parsePassCodeMode,
} from '@/router/utils'
import { setPendingToast } from '@shokujii/base/utils/pendingToast.js'
import {
  clearLinkageCompletedToast,
  clearPendingLinkRequest,
  getRedirectPath,
  peekPendingLinkRequest,
  startPendingProviderLink,
} from '@shokujii/base/utils/redirect'
import {
  isPopupCancelledError,
  updateProfileFromProviders,
  type ProviderIdType,
} from '@shokujii/base/utils/providerService'
import {
  parsePassCodeLinkProviderId,
  runPassCodeMountAutoLinkageSetup,
  runPassCodePostOtpLinkPreCheck,
} from '@/utils/passCodeAutoLinkage'
import { SwitchToLoginCodeError, useEmailPassCode } from '@/utils/useEmailPassCode'
import { useNavigateAfterSnsAuth } from '@/utils/useNavigateAfterSnsAuth'

const router = useRouter()
const route = useRoute()

const { t: $t } = useI18n()
const notification = useNotification()

const currentUserStore = useCurrentUserStore()
const navigateAfterSnsAuth = useNavigateAfterSnsAuth()
const { sendPassCode, confirmPassCode } = useEmailPassCode()

const isLoading = ref(false)
const isValid = ref(false)

const isLogin = getAuth().currentUser?.uid != null
const rawEmail = history.state?.email as string | undefined
const mode = ref(parsePassCodeMode(history.state?.mode))
const hasEmail = typeof rawEmail === 'string' && rawEmail.length > 0

if (!hasEmail) {
  if (isLogin) {
    await router.replace(getHomePath())
  } else {
    await router.replace(getUnauthenticatedEntry())
  }
}

const email = hasEmail ? rawEmail : ''

const passCode = ref('')
const isOpenUnMatchPassCodeDialog = ref(false)
const linkProviderId = computed((): ProviderIdType | null => parsePassCodeLinkProviderId(route.query.pid))
const isOpenLinkDialog = ref(linkProviderId.value != null)

/** 登録済みのメールアドレスだったので、ログイン用のコードの入力に切り替える */
const showSwitchedToLogin = (): void => {
  mode.value = 'login'
  passCode.value = ''
  history.replaceState({ ...history.state, email, mode: 'login' }, '')
  notification.show($t('register.already_registered_login_code'), 'info')
}

const runAutoLinkageOnMount = async () => {
  const { shouldAutoSendOtp } = runPassCodeMountAutoLinkageSetup({
    mode: mode.value,
    isLogin,
    passCodePid: linkProviderId.value,
  })
  if (!shouldAutoSendOtp) {
    return
  }
  notification.show(
    $t('passcode.auto_linkage_notice', {
      sns_name: $t(`sns_name['${linkProviderId.value}']`),
    }),
    'info',
  )
  isLoading.value = true
  try {
    await sendPassCode(email, 'login')
  } catch (error) {
    console.warn('Error sending pass code on auto-linkage mount:', error)
    notification.show($t('passcode.send_code_failed'), 'error')
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void runAutoLinkageOnMount()
})

if (hasEmail) {
  watch(passCode, async (newValue) => {
    if (newValue.length === 6) {
      await submit(newValue)
    }
  })
}

const reSendPassCode = async () => {
  isLoading.value = true
  try {
    if (isLogin) {
      await currentUserStore.requestEmailChange(email)
    } else {
      const sentMode = await sendPassCode(email, mode.value)
      if (sentMode !== mode.value) {
        showSwitchedToLogin()
      }
    }
  } catch (error) {
    console.warn('Error resending pass code:', error)
    notification.show($t('passcode.send_code_failed'), 'error')
  } finally {
    isLoading.value = false
  }
}

const completePendingLinkAfterEmailLogin = async (): Promise<'linked' | 'skipped' | 'failed'> => {
  const preCheck = runPassCodePostOtpLinkPreCheck(
    linkProviderId.value,
    peekPendingLinkRequest(),
    getAuth().currentUser != null,
  )
  if (preCheck.outcome === 'skipped') {
    return 'skipped'
  }
  const pendingId = preCheck.linkProviderId
  const snsName = $t(`sns_name['${pendingId}']`)
  const currentUser = getAuth().currentUser
  if (currentUser == null) {
    return 'skipped'
  }
  try {
    const userCredential = await startPendingProviderLink(currentUser)
    if (userCredential == null) {
      return 'skipped'
    }
    // ポップアップで連携できたときは、ここで後処理する（#1965）。
    // ポップアップがブロックされたときは linkWithRedirect で /pass-code へ復帰し、
    // router/index.ts が handleRedirect / updateProfileFromProviders / 完了トーストを処理する（ここには戻らない）。
    await updateProfileFromProviders(userCredential)
    setPendingToast(
      $t('profile.linkage_completed', {
        snsName: $t(`sns_name['${userCredential.providerId}']`),
      }),
      'success',
    )
    // 同じレイアウトのまま遷移しても予約トーストを表示する（ポップアップ連携ではページを再読み込みしないため）
    await navigateAfterSnsAuth(getRedirectPath() ?? '/')
    return 'linked'
  } catch (error: unknown) {
    clearPendingLinkRequest()
    clearLinkageCompletedToast()
    if (isPopupCancelledError(error)) {
      notification.show($t('profile.linkage_cancelled', { snsName }), 'info')
    } else if (error instanceof FirebaseError) {
      notification.show($t('profile.linkage_failed', { snsName }), 'error')
    } else {
      notification.show($t('profile.linkage_failed_generic'), 'error')
    }
    return 'failed'
  }
}

const submit = async (passCodeInput: string) => {
  isValid.value = true
  try {
    if (isLogin) {
      // Email Change の場合
      await currentUserStore.confirmEmailChange(email, passCodeInput)
      const redirectPath = getRedirectPath() ?? '/'
      await router.push(redirectPath)
    } else {
      const result = await confirmPassCode(email, mode.value, passCodeInput)
      if (result.status === 'switched-to-login') {
        showSwitchedToLogin()
        return
      }
      if (result.mode === 'register') {
        await router.push(getProfile(true))
        return
      }
      const linkResult = await completePendingLinkAfterEmailLogin()
      if (linkResult !== 'skipped') {
        return
      }
      const redirectPath = getRedirectPath() ?? '/'
      await router.push(redirectPath)
    }
  } catch (error: unknown) {
    if (error instanceof SwitchToLoginCodeError) {
      console.warn('Error switching register OTP to login:', error)
      notification.show($t('passcode.send_code_failed'), 'error')
      return
    }
    console.warn('Error sending pass code:', error)
    isOpenUnMatchPassCodeDialog.value = true
  } finally {
    isValid.value = false
  }
}

const goBack = () => {
  if (mode.value === 'register') {
    router.push(getRegister())
  } else {
    router.push(getLogin())
  }
}
</script>

<template>
  <v-container v-if="hasEmail">
    <v-row justify="center" class="mt-16">
      <v-col lg="5" md="6" sm="10" cols="12" class="pa-0">
        <v-sheet class="rounded-lg py-14 px-md-10 px-5">
          <v-container>
            <v-row justify="center">
              <v-img max-width="100" :src="logo"></v-img>
            </v-row>
            <v-row justify="center">
              <h1 class="my-3 text-h3 font-weight-bold">{{ $t('passcode.enter_passcode') }}</h1>
            </v-row>
            <v-row justify="center">
              <p>{{ $t('passcode.enter_passcode_description', { email: email }) }}</p>
            </v-row>
          </v-container>

          <v-otp-input autofocus :disabled="isLoading" :loading="isValid" v-model="passCode" />

          <v-btn
            size="large"
            color="grey-900"
            variant="text"
            block
            :disabled="isValid"
            :loading="isLoading"
            @click="reSendPassCode"
          >
            {{ $t('passcode.resend') }}
          </v-btn>
          <v-btn
            v-if="!isLogin"
            size="large"
            color="grey-900"
            variant="text"
            block
            :disabled="isValid"
            :loading="isLoading"
            @click="goBack"
          >
            {{ $t(mode === 'register' ? 'passcode.back_register' : 'passcode.back') }}
          </v-btn>
        </v-sheet>
      </v-col>
    </v-row>

    <confirm-dialog v-model="isOpenUnMatchPassCodeDialog" :is-confirm="false">
      <v-card-text class="text-center py-10 text-h4">
        {{ $t('passcode.un_match_passcode') }}
      </v-card-text>
    </confirm-dialog>
    <confirm-dialog
      :model-value="isOpenLinkDialog"
      :is-confirm="false"
      :ok-click="
        () => {
          isOpenLinkDialog = false
        }
      "
    >
      <v-card-text class="text-center py-10 text-h4"> {{ $t('profile.account_linkage') }} </v-card-text>
      <v-card-text class="pb-0">
        {{
          $t('passcode.link_dialog_body', {
            email,
            provider_label: linkProviderId != null ? $t(`sns_name['${linkProviderId}']`) : '',
          })
        }}
      </v-card-text>
    </confirm-dialog>
  </v-container>
</template>

<style scoped lang="scss">
.text-btn {
  color: black !important;
}
</style>
