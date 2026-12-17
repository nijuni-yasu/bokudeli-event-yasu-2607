<script setup lang="ts">
import ConfirmDialog from '@shokujii/base/components/ConfirmDialog.vue'
import { useNotification } from '@shokujii/base/composable/notification'
import { useValidators } from '@shokujii/base/composable/validators.js'
import { isInAppBrowser } from '@shokujii/base/utils/browser'
import { type ProviderIdType } from '@shokujii/base/utils/providerService.js'
import GoogleIcon from '@shokujii/base/icons/google.vue'
import FacebookIcon from '@shokujii/base/icons/facebook.vue'
import XIcon from '@shokujii/base/icons/x'
import AuthEntryLayout from '@/components/auth/AuthEntryLayout.vue'
import InAppEmailEntry from '@/components/auth/InAppEmailEntry.vue'
import { getPassCode } from '@/router/utils'
import { getLinkRequestDialogParams, parseLoginQueryPids, runLoginPageMountAutoLinkage } from '@/utils/loginAutoLinkage'
import { startSnsAuthEntry } from '@/utils/snsAuthEntry'
import { SwitchToLoginCodeError, useEmailPassCode } from '@/utils/useEmailPassCode'
import { useNavigateAfterSnsAuth } from '@/utils/useNavigateAfterSnsAuth'

const route = useRoute()
const router = useRouter()
const notification = useNotification()
const { t: $t } = useI18n()
const { requiredValidator, emailValidator } = useValidators()
const navigateAfterSnsAuth = useNavigateAfterSnsAuth()
const { sendPassCode } = useEmailPassCode()

/** アプリ内ブラウザでは SNS を使えないので、メールアドレスの入力だけを出す（#2599） */
const isInApp = isInAppBrowser(navigator.userAgent)
const isLoading = ref<ProviderIdType | 'custom' | null>(null)
const isValid = ref(false)
const email = ref('')
const linkRequestDialogParams = computed<{
  tryRegisterProviderId: ProviderIdType
  linkProviderId: ProviderIdType
} | null>(() => {
  const params = getLinkRequestDialogParams(parseLoginQueryPids(route.query.pid1, route.query.pid2))
  return params == null
    ? null
    : {
        tryRegisterProviderId: params.tryLoginProviderId,
        linkProviderId: params.linkProviderId,
      }
})

onMounted(() => {
  // #2350: 未ログイン着地が /register になったため、/login と同じ stale pending 検証が必要
  runLoginPageMountAutoLinkage(route.query.pid1, route.query.pid2)
})

const handleRegister = async (providerId: ProviderIdType | 'custom', emailInput?: string) => {
  isLoading.value = providerId
  try {
    if (providerId === 'custom') {
      if (emailInput == null) {
        throw new Error('Email is required')
      }
      const sentMode = await sendPassCode(emailInput, 'register')
      if (sentMode === 'login') {
        notification.show($t('register.already_registered_login_code'), 'info')
      }
      await router.push(getPassCode(emailInput, sentMode))
    } else {
      // ポップアップがブロックされないよう、ボタン押下からここまで await を挟まない（#1965）
      // 既存アカウントも通常ログインする（後処理はリダイレクト復帰時と同じ）
      const result = await startSnsAuthEntry('/register', route.query, providerId)
      if (result.status === 'cancelled') {
        notification.show($t('register.register_cancelled'), 'info')
        return
      }
      await navigateAfterSnsAuth(result.navigation)
    }
  } catch (error) {
    console.error(error)
    if (error instanceof SwitchToLoginCodeError) {
      notification.show($t('login.login_fail_generic'), 'error')
    } else {
      notification.show($t('register.register_fail', { sns_name: $t(`sns_name['${providerId}']`) }), 'error')
    }
  } finally {
    isLoading.value = null
  }
}
</script>

<template>
  <auth-entry-layout mode="register">
    <template v-if="!isInApp" #description>
      <div v-html="$t('register.please_register_below')" />
    </template>

    <in-app-email-entry
      v-if="isInApp"
      mode="register"
      :loading="isLoading === 'custom'"
      @submit="(emailInput) => handleRegister('custom', emailInput)"
    />
    <template v-else>
      <v-btn
        class="mb-4"
        size="large"
        color="grey-900"
        block
        :loading="isLoading === 'google.com'"
        :disabled="isLoading !== null && isLoading !== 'google.com'"
        @click="handleRegister('google.com')"
      >
        <template #prepend>
          <v-icon :icon="GoogleIcon" size="22" />
        </template>
        <div class="ml-2">
          {{ $t('register.sns_register', { sns_name: 'Google' }) }}
        </div>
      </v-btn>
      <v-btn
        class="mb-4"
        size="large"
        color="grey-900"
        block
        :loading="isLoading === 'facebook.com'"
        :disabled="isLoading !== null && isLoading !== 'facebook.com'"
        @click="handleRegister('facebook.com')"
      >
        <template #prepend>
          <v-icon :icon="FacebookIcon" size="22" />
        </template>
        <div class="ml-2">
          {{ $t('register.sns_register', { sns_name: 'Facebook' }) }}
        </div>
      </v-btn>
      <v-btn
        class="mb-4"
        size="large"
        color="grey-900"
        block
        :loading="isLoading === 'twitter.com'"
        :disabled="isLoading !== null && isLoading !== 'twitter.com'"
        @click="handleRegister('twitter.com')"
      >
        <template #prepend>
          <v-icon :icon="XIcon" size="22" />
        </template>
        <div class="ml-2">
          {{ $t('register.sns_register', { sns_name: 'X' }) }}
        </div>
      </v-btn>
      <v-divider class="my-6" color="grey-lighten-3" />
      <v-form v-model="isValid" @submit.prevent="handleRegister('custom', email)">
        <v-container class="mb-4 pa-0">
          <label class="field-label" style="font-size: 12px; font-weight: bold">{{ $t('register.email') }}</label>
          <v-text-field
            placeholder="example@example.com"
            v-model="email"
            :rules="[requiredValidator, emailValidator]"
          />
        </v-container>

        <v-btn
          class="mb-4"
          size="large"
          color="grey-900"
          block
          :loading="isLoading === 'custom'"
          :disabled="!isValid || (isLoading !== null && isLoading !== 'custom')"
          type="submit"
        >
          {{ $t('register.continue_email') }}
        </v-btn>
      </v-form>
    </template>
  </auth-entry-layout>
  <confirm-dialog
    v-if="linkRequestDialogParams !== null"
    :model-value="linkRequestDialogParams !== null"
    :is-confirm="false"
    :ok-text="$t('profile.linkage')"
    :ok-click="() => handleRegister(linkRequestDialogParams!.linkProviderId, undefined)"
  >
    <v-card-text class="text-center py-10 text-h4"> {{ $t('profile.account_linkage') }} </v-card-text>
    <v-card-text class="pb-0">
      {{
        $t('register.link_dialog_body', {
          try_register_provider_label: $t(`sns_name['${linkRequestDialogParams.tryRegisterProviderId}']`),
          link_provider_label: $t(`sns_name['${linkRequestDialogParams.linkProviderId}']`),
        })
      }}
    </v-card-text>
  </confirm-dialog>
</template>
