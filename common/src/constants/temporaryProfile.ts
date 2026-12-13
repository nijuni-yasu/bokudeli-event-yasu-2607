/**
 * 仮の名前と画像の一覧（#2584）。
 * 新規登録時の割り当て（Functions）と、ランダムボタン（user）の両方から使う。
 */

/**
 * 仮の名前と画像に使う食事。
 * key は画像のファイル名（`user/public/avatar-presets/{key}.png`）と、保存済みの `user_image_url`（`preset:{key}`）に使う。
 * key を変えたり消したりすると、その画像を使っているユーザーの表示が既定のアイコンになる。
 */
export const AVATAR_PRESETS = [
  { key: 'hamburger', name: 'ハンバーガー' },
  { key: 'sushi', name: 'すし' },
  { key: 'ramen', name: 'ラーメン' },
  { key: 'curry', name: 'カレー' },
  { key: 'onigiri', name: 'おにぎり' },
  { key: 'pasta', name: 'パスタ' },
  { key: 'pizza', name: 'ピザ' },
  { key: 'ebi_fry', name: 'えびフライ' },
  { key: 'bento', name: 'べんとう' },
  { key: 'gyoza', name: 'ぎょうざ' },
  { key: 'oden', name: 'おでん' },
  { key: 'sandwich', name: 'サンドイッチ' },
  { key: 'taco', name: 'タコス' },
  { key: 'hot_dog', name: 'ホットドッグ' },
  { key: 'fries', name: 'ポテト' },
  { key: 'salad', name: 'サラダ' },
  { key: 'nabe', name: 'なべ' },
  { key: 'paella', name: 'パエリア' },
  { key: 'chicken', name: 'チキン' },
  { key: 'yakiniku', name: 'やきにく' },
  { key: 'fried_egg', name: 'めだまやき' },
  { key: 'toast', name: 'トースト' },
  { key: 'croissant', name: 'クロワッサン' },
  { key: 'pancake', name: 'パンケーキ' },
  { key: 'donut', name: 'ドーナツ' },
  { key: 'cake', name: 'ケーキ' },
  { key: 'pudding', name: 'プリン' },
  { key: 'dango', name: 'だんご' },
  { key: 'soft_cream', name: 'ソフトクリーム' },
  { key: 'yakiimo', name: 'やきいも' },
] as const

export type AvatarPresetKey = (typeof AVATAR_PRESETS)[number]['key']

/** 食事の名前につなげる呼び名。性別の出ないものだけにする */
export const TEMPORARY_NAME_TITLES = [
  '部長',
  '大臣',
  '博士',
  '名人',
  '隊長',
  '職人',
  '師匠',
  '委員長',
  'マスター',
  '仙人',
] as const
