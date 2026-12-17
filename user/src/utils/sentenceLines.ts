/**
 * ダイアログの短い説明を、1文ずつ改行して見せる。`text-pre-line` を付けた要素に入れる。
 * 文言は1行のまま ja.ts に置き、ほかの画面の表示は変えない。
 */
export const breakAfterSentences = (text: string): string => text.replace(/([。？])(?=\S)/g, '$1\n')
