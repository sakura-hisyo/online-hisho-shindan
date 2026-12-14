/*
 * 配点・判定ロジックの設定値（数値のみ）
 *
 * 出典：
 * - 質問ごとの配点（QUESTION_POINTS）… 「診断テスト GPTsデータ」「オンライン秘書適性診断_設計管理表.xlsx」
 *   の「01_質問・選択肢・配点」シートと完全に一致（配点・判定条件は変更していません）。
 * - 未来のキャリアタイプの基礎点・加点（CAREER_RULES）… 同xlsxの「03_未来のキャリア判定」シート。
 *
 * 【重要】質問・選択肢の文章は正式版PDF（js/questions.js）を正としていますが、
 * 配点は選択肢の「意味」が正式版と一致することを確認した上で、同じ配点を
 * そのまま引き継いでいます（A〜Dの選択肢が指す内容は旧文言・正式版文言で
 * 同一です）。この対応づけについては報告書で確認をお願いしています。
 *
 * 型の略号：K=コツコツ事務型、A=調整サポート型、C=コミュニケーション型、P=先回り提案型
 */

// 現在の強みタイプの優先順位（同点時の表示順・タイブレーク用。能力の優劣ではない）
// 【仮仕様】2026-12-05の確認回答に基づく。最終確認後に変更可能。
const CURRENT_TYPE_PRIORITY = ["K", "A", "C", "P"];

const CURRENT_TYPE_LABELS = {
  K: "コツコツ事務型",
  A: "調整サポート型",
  C: "コミュニケーション型",
  P: "先回り提案型",
};

// 未来のキャリアタイプの優先順位（同点時の表示順・タイブレーク用）
// 【仮仕様】2026-12-05の確認回答に基づく。最終確認後に変更可能。
const CAREER_TYPE_PRIORITY = ["aiSupporter", "director", "rightHand", "proSecretary"];

const CAREER_TYPE_LABELS = {
  aiSupporter: "AI活用サポータータイプ",
  director: "チームを動かすディレクタータイプ",
  rightHand: "信頼される右腕タイプ",
  proSecretary: "安心して任せられるプロ秘書タイプ",
};

// 質問ごとの配点（K・A・C・Pの加点）。選択肢A〜Dごとに定義。
const QUESTION_POINTS = {
  Q1: {
    A: { C: 2, A: 1 },
    B: { P: 2, C: 1 },
    C: { K: 2, P: 1 },
    D: { A: 2, K: 1 },
  },
  Q2: {
    A: { P: 2, C: 1 },
    B: { K: 2, C: 1 },
    C: { A: 2, P: 1 },
    D: { C: 2, A: 1 },
  },
  Q3: {
    A: { A: 2, P: 1 },
    B: { C: 2, A: 1 },
    C: { P: 2, A: 1 },
    D: { K: 2, A: 1 },
  },
  Q4: {
    A: { P: 2, K: 1 },
    B: { A: 2, K: 1 },
    C: { C: 2, A: 1 },
    D: { K: 2, P: 1 },
  },
  Q5: {
    A: { C: 2, A: 1 },
    B: { K: 2, C: 1 },
    C: { P: 2, A: 1 },
    D: { A: 2, K: 1 },
  },
};

// 現在の強みタイプ判定ルール（xlsx 02_現在の強み判定 と完全一致）
const CURRENT_TYPE_RULES = {
  subDisplayRatio: 0.7, // サブ表示条件：2番目の点数がメインの70%以上
  subDisplayMaxDiff: 1, // サブ表示条件：メインとの差が1点以内
};

// 未来のキャリアタイプの基礎点（現在タイプ合計点の組み合わせ）
const CAREER_BASE = {
  aiSupporter: ["K", "P"],
  director: ["A", "C"],
  rightHand: ["P", "A"],
  proSecretary: ["K", "C"],
};

// 未来のキャリアタイプのボーナス加点（xlsx 03_未来のキャリア判定 と完全一致）
const CAREER_BONUS_RULES = {
  aiSupporter: [
    { question: "Q4", answers: ["A", "D"], points: 3 },
    { question: "Q4", answers: ["B"], points: 1 },
  ],
  director: [
    { question: "Q1", answers: ["A", "D"], points: 1 },
    { question: "Q2", answers: ["C", "D"], points: 1 },
    { question: "Q3", answers: ["A", "B"], points: 2 },
    { question: "Q5", answers: ["A", "D"], points: 1 },
  ],
  rightHand: [
    { question: "Q2", answers: ["A"], points: 2 },
    { question: "Q2", answers: ["C"], points: 1 },
    { question: "Q3", answers: ["C"], points: 1 },
    { question: "Q4", answers: ["A"], points: 2 },
    { question: "Q5", answers: ["C"], points: 2 },
  ],
  proSecretary: [
    { question: "Q1", answers: ["A", "C"], points: 2 },
    { question: "Q2", answers: ["B", "D"], points: 2 },
    { question: "Q3", answers: ["A", "D"], points: 1 },
    { question: "Q5", answers: ["A", "B"], points: 2 },
  ],
};

// 未来タイプ判定ルール
const CAREER_RULES = {
  secondPlaceMaxDiff: 1, // 「もう一つの可能性」として添える条件：2番目との差が1点以内
};

// 2026-12-09の追加指示（追加質問Q6で必ず1タイプに絞り込む仕様への変更）により新設。
// 追加質問Q6で選んだ選択肢（対応する現在の強みタイプID）ごとの、未来のキャリアタイプへの
// 追加配点。通常の5問の合計点（CAREER_BASE・CAREER_BONUS_RULES）にはそのまま加算せず、
// 未来のキャリアタイプが1位同点の場合のみ、同点候補の中でこの配点を比較して最終的な
// 1タイプを決定するために使用する。各行（選択肢）の4つの値はすべて異なる値のため、
// 同点候補が何タイプであっても必ず1タイプに絞り込める。
const CURRENT_TYPE_EXTRA_POINT = 1; // 現在の強みタイプが1位同点の場合、選んだタイプに加算する点数
const CAREER_EXTRA_POINTS = {
  K: { aiSupporter: 3, director: 1, rightHand: 2, proSecretary: 4 },
  A: { aiSupporter: 2, director: 4, rightHand: 3, proSecretary: 1 },
  C: { aiSupporter: 1, director: 3, rightHand: 2, proSecretary: 4 },
  P: { aiSupporter: 4, director: 1, rightHand: 3, proSecretary: 2 },
};
