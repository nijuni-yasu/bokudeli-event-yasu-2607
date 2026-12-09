import { describe, expect, it } from 'vitest'
import { DateTime } from 'luxon'
import { HttpsError } from 'firebase-functions/https'
import { PartnerShop } from '@shokujii/common/schemas/PartnerShop.js'
import { assertEventCopyStartInShopTime, normalizeEnterpriseEventPaymentForCopy } from './eventCopy.js'

type ShopTimeInput = PartnerShop['shop_time'][number]

/** 0:00 からのミリ秒（shop_time の時刻表現） */
const hm = (hour: number, minute = 0): number => (hour * 60 + minute) * 60 * 1000

const closed: ShopTimeInput = {
  is_open: false,
  time_start: hm(11),
  time_end: hm(14),
  time_start2: null,
  time_end2: null,
}

/** 月曜（index 1）だけ営業する店舗 */
function makeMondayShop(monday: Omit<ShopTimeInput, 'is_open'>): PartnerShop {
  const shop = new PartnerShop('partner1', 'shop1', {})
  // コンストラクタは shop_time を DB 形式の文字列で parse するため、App 形式（ミリ秒）は生成後に代入する
  shop.shop_time = Array.from({ length: 7 }, (_, i) => (i === 1 ? { is_open: true, ...monday } : closed))
  return shop
}

/** 2026-06-01（月）の JST 時刻 */
function mondayJst(hour: number, minute = 0): number {
  return DateTime.fromObject({ year: 2026, month: 6, day: 1, hour, minute }, { zone: 'Asia/Tokyo' }).toMillis()
}

describe('assertEventCopyStartInShopTime（受取枠の判定。#2546）', () => {
  const lunchOnly = makeMondayShop({ time_start: hm(11), time_end: hm(14), time_start2: null, time_end2: null })
  const twoSlots = makeMondayShop({ time_start: hm(11), time_end: hm(14), time_start2: hm(17), time_end2: hm(21) })

  it('営業終了の直後（30 分以内）に始まるイベントはコピーできる', () => {
    expect(() => assertEventCopyStartInShopTime(mondayJst(14, 15), lunchOnly)).not.toThrow()
  })

  it('受取枠が営業終了に接するだけ（開始 = 営業終了 + 30 分）でもコピーできる', () => {
    expect(() => assertEventCopyStartInShopTime(mondayJst(14, 30), lunchOnly)).not.toThrow()
  })

  it('受取枠が営業終了より後（開始 = 営業終了 + 31 分）はコピーできない', () => {
    expect(() => assertEventCopyStartInShopTime(mondayJst(14, 31), lunchOnly)).toThrow(HttpsError)
  })

  it('開始 = 営業開始ちょうどはコピーできる', () => {
    expect(() => assertEventCopyStartInShopTime(mondayJst(11), lunchOnly)).not.toThrow()
  })

  it('開始が営業開始より前はコピーできない', () => {
    expect(() => assertEventCopyStartInShopTime(mondayJst(10, 59), lunchOnly)).toThrow(HttpsError)
  })

  it('1 日 2 枠の店舗: 2 枠目の受取枠に重なればコピーでき、枠の間はコピーできない', () => {
    expect(() => assertEventCopyStartInShopTime(mondayJst(14, 15), twoSlots)).not.toThrow()
    expect(() => assertEventCopyStartInShopTime(mondayJst(17, 15), twoSlots)).not.toThrow()
    expect(() => assertEventCopyStartInShopTime(mondayJst(16), twoSlots)).toThrow(HttpsError)
  })

  it('定休日はコピーできない', () => {
    expect(() => assertEventCopyStartInShopTime(mondayJst(12) + 24 * 60 * 60 * 1000, lunchOnly)).toThrow(HttpsError)
  })
})

describe('normalizeEnterpriseEventPaymentForCopy', () => {
  it('enterprise_id なしはそのまま', () => {
    expect(normalizeEnterpriseEventPaymentForCopy(undefined, 'community_bill', { type: 'free' })).toEqual({
      event_payment: 'community_bill',
      community_bill_settings: { type: 'free' },
    })
  })

  it('enterprise_id が null は PF としてそのまま', () => {
    expect(normalizeEnterpriseEventPaymentForCopy(null, 'community_bill', { type: 'free' })).toEqual({
      event_payment: 'community_bill',
      community_bill_settings: { type: 'free' },
    })
  })

  it('enterprise_id 付き community_bill は enterprise_subsidy に変換', () => {
    expect(
      normalizeEnterpriseEventPaymentForCopy('ent1', 'community_bill', { type: 'discount', off_amount: 300 }),
    ).toEqual({
      event_payment: 'enterprise_subsidy',
      community_bill_settings: undefined,
    })
  })

  it('enterprise_id 付き user_on_day は enterprise_subsidy に変換', () => {
    expect(normalizeEnterpriseEventPaymentForCopy('ent1', 'user_on_day', undefined)).toEqual({
      event_payment: 'enterprise_subsidy',
      community_bill_settings: undefined,
    })
  })

  it('enterprise_id 付き user_advance は維持', () => {
    expect(normalizeEnterpriseEventPaymentForCopy('ent1', 'user_advance', undefined)).toEqual({
      event_payment: 'user_advance',
      community_bill_settings: undefined,
    })
  })
})
