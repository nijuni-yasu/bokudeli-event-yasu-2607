<script setup lang="ts">
import { computed, ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { mdiHelpCircleOutline, mdiMapMarkerRadius, mdiOpenInNew } from '@mdi/js'
import type { BokudeliEvent } from '@shokujii/base/stores/event'
import CancelPolicyDialog from '@shokujii/base/components/CancelPolicyDialog.vue'
import CommunityBillHelpButton from '@shokujii/base/components/CommunityBillHelpButton.vue'
import EventDiscountChip from '@shokujii/base/components/EventDiscountChip.vue'
import MinimumParticipantsDialog from '@shokujii/base/components/MinimumParticipantsDialog.vue'
import { buildEventMapsSearchUrl } from '@shokujii/base/utils/eventMapsSearchUrl.js'
import { buildTwitterHashTagSearchUrl } from '@shokujii/base/utils/hashTag.js'
import { convertStoragePathToURL } from '@shokujii/base/utils/storage.js'
import type { MinimumParticipantsType } from '@shokujii/common/schemas/Event.js'
import { convertToDatetimeWeekdayShort, convertToTimeString } from '@shokujii/common/utils/datetime.js'
import { getEventCoverStoragePath } from '@shokujii/common/utils/storagePaths.js'

/** カート画面の、イベント1件分の写真と情報の表。ログイン後と登録前のカート画面で共用する */
const props = withDefaults(
  defineProps<{
    event: BokudeliEvent
    communityPath: RouteLocationRaw
    eventPath: RouteLocationRaw
    hideShareSns?: boolean
  }>(),
  {
    hideShareSns: false,
  },
)

/** EventDetailsCard と同じ主催者請求の表示用 i18n キー */
const paymentI18nKey = computed(() => {
  if (props.event.event_payment === 'community_bill') {
    return props.event.community_bill_settings?.type === 'discount'
      ? 'payment.community_bill_discount'
      : 'payment.community_bill_free'
  }
  if (props.event.event_payment === 'enterprise_subsidy') {
    return 'payment.enterprise_subsidy'
  }
  return `payment.${props.event.event_payment}`
})

const mapsSearchUrl = computed(() => buildEventMapsSearchUrl(props.event.fullAddress, props.event.event_place))

const hashTagSearchUrl = computed(() => buildTwitterHashTagSearchUrl(props.event.event_sns_hash_tag))

const isOpenCancelpolicyDialog = ref(false)
const isOpenMinimumParticipantsDialog = ref(false)
const selectedMinimumParticipants = ref<MinimumParticipantsType | null>(null)

const openMinimumParticipantsDialog = (minimumParticipants: MinimumParticipantsType): void => {
  selectedMinimumParticipants.value = minimumParticipants
  isOpenMinimumParticipantsDialog.value = true
}
</script>

<template>
  <div>
    <v-row>
      <v-col class="d-flex align-center">
        <v-img
          class="ma-5"
          cover
          aspect-ratio="1.91"
          :src="convertStoragePathToURL(getEventCoverStoragePath(event.community_id, event.event_id))"
        />
      </v-col>
    </v-row>
    <v-table class="custom-table my-3 px-2 px-sm-5" density="compact">
      <tbody>
        <tr>
          <td>{{ $t('event_details.organizer') }}</td>
          <td>
            <router-link :to="communityPath" class="text-decoration-none">
              {{ event.community_name }}
            </router-link>
          </td>
        </tr>
        <tr>
          <td>{{ $t('event_details.event_name') }}</td>
          <td>
            <router-link :to="eventPath" class="text-decoration-none">
              {{ event.event_name }}
            </router-link>
          </td>
        </tr>
        <tr>
          <td>{{ $t('event_details.date') }}</td>
          <td>
            {{ convertToDatetimeWeekdayShort(event.event_start_datetime) }}
            〜
            {{ convertToTimeString(event.event_end_datetime) }}
          </td>
        </tr>
        <tr class="custom-table-row-place">
          <td>{{ $t('event_details.place') }}</td>
          <td>
            <div>
              {{ event.fullAddress }}
              <a v-if="mapsSearchUrl" :href="mapsSearchUrl" target="_blank" rel="noopener noreferrer">
                <v-icon size="small" :icon="mdiMapMarkerRadius" />
              </a>
            </div>
            <div>
              <div v-if="event.event_place !== '' && event.event_place_url !== ''">
                {{ event.event_place }}
                <a :href="event.event_place_url" target="_blank" rel="noopener noreferrer">
                  <v-icon size="small" :icon="mdiOpenInNew" />
                </a>
              </div>
              <div v-else-if="event.event_place !== ''">
                {{ event.event_place }}
              </div>
            </div>
          </td>
        </tr>
        <tr>
          <td>{{ $t('event_details.shop') }}</td>
          <td>{{ event.shop_name }}</td>
        </tr>
        <tr>
          <td>{{ $t('event_details.payment') }}</td>
          <td>
            <span class="custom-table-value-with-action">
              {{ $t(paymentI18nKey) }}
              <template v-if="event.event_payment === 'community_bill' && event.community_bill_settings != null">
                <EventDiscountChip :settings="event.community_bill_settings" size="small" class="ml-1" />
                <CommunityBillHelpButton :settings="event.community_bill_settings" />
              </template>
            </span>
          </td>
        </tr>
        <tr>
          <td>{{ $t('event_details.deadline') }}</td>
          <td>{{ convertToDatetimeWeekdayShort(event.event_deadline_datetime) }}</td>
        </tr>
        <tr v-if="event.minimum_participants?.enabled">
          <td>{{ $t('event_details.minimum_participants') }}</td>
          <td>
            <span class="custom-table-value-with-action">
              {{
                $t('event_details.minimum_participants_count', {
                  count: event.minimum_participants!.count,
                })
              }}
              <v-btn
                :icon="mdiHelpCircleOutline"
                class="pa-0 custom-table-inline-btn"
                color="primary"
                size="small"
                density="compact"
                variant="text"
                :aria-label="$t('event_detail.minimum_participants.public_title')"
                @click="openMinimumParticipantsDialog(event.minimum_participants!)"
              >
              </v-btn>
            </span>
          </td>
        </tr>
        <tr>
          <td>{{ $t('event_details.cancel') }}</td>
          <td>
            <span class="custom-table-value-with-action">
              {{ $t('event_details.cancel_until_deadline') }}
              <v-btn
                :icon="mdiHelpCircleOutline"
                class="pa-0 custom-table-inline-btn"
                color="primary"
                size="small"
                density="compact"
                variant="text"
                @click="isOpenCancelpolicyDialog = true"
              >
              </v-btn>
            </span>
          </td>
        </tr>
        <tr
          v-if="!hideShareSns && typeof event.event_sns_hash_tag === 'string' && event.event_sns_hash_tag.trim() !== ''"
        >
          <td class="text-small">{{ $t('event_details.sns_hash_tag') }}</td>
          <td>
            <a
              v-if="hashTagSearchUrl"
              :href="hashTagSearchUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-decoration-none"
            >
              #{{ event.event_sns_hash_tag }}
            </a>
          </td>
        </tr>
      </tbody>
    </v-table>
    <CancelPolicyDialog v-model="isOpenCancelpolicyDialog" />
    <MinimumParticipantsDialog
      v-if="selectedMinimumParticipants != null"
      v-model="isOpenMinimumParticipantsDialog"
      :minimum-participants="selectedMinimumParticipants"
    />
  </div>
</template>

<style scoped>
.v-table {
  border: none !important;
}
.v-table th,
.v-table td {
  border: none !important;
}
.v-table tbody tr {
  border-bottom: none !important;
}

.custom-table td:first-child {
  width: 18%;
  white-space: nowrap;
  font-size: 15px;
}

.custom-table {
  border-collapse: collapse;
  width: 90%;
  font-size: 15px;
}

.custom-table :deep(td) {
  padding: 6px !important;
  border: 0 none !important;
  vertical-align: middle;
}

.custom-table-row-place :deep(td) {
  vertical-align: top;
}

.custom-table-value-with-action {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
}

.custom-table-inline-btn {
  flex-shrink: 0;
}

.text-small {
  font-size: 14px !important;
}

@media (max-width: 959px) {
  .custom-table td:first-child {
    font-size: 12px;
  }

  .custom-table {
    font-size: 12px;
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
  }
}
</style>
