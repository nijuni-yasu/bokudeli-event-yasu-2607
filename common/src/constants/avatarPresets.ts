/**
 * 仮の画像に使う食事の一覧（#2584）。新規登録した人に画像が無いときに、1枚をランダムに入れる。
 *
 * 値は画像のファイル名（`user/public/avatar-presets/{key}.png`）と、保存済みの `user_image_url`（`preset:{key}`）に使う。
 * 値を変えたり消したりすると、その画像を使っているユーザーの表示が既定のアイコンになる。
 */
export const AVATAR_PRESET_KEYS = [
  'hamburger',
  'sushi',
  'ramen',
  'curry',
  'onigiri',
  'pasta',
  'pizza',
  'ebi_fry',
  'bento',
  'gyoza',
  'oden',
  'sandwich',
  'taco',
  'hot_dog',
  'fries',
  'salad',
  'nabe',
  'paella',
  'chicken',
  'yakiniku',
  'fried_egg',
  'toast',
  'croissant',
  'pancake',
  'donut',
  'cake',
  'pudding',
  'dango',
  'soft_cream',
  'yakiimo',
] as const

export type AvatarPresetKey = (typeof AVATAR_PRESET_KEYS)[number]
