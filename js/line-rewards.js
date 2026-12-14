/*
 * LINE登録特典・URLの管理
 * 出典：「診断結果後のメッセージ.pdf」
 *
 * 【重要・未確定】
 * - 公式LINE登録URL（lineUrl）はまだ確認が取れていないため、全タイプ null のままにしています。
 *   確定ししだい、各タイプの lineUrl にURLを設定するだけで反映されます。
 * - 「信頼される右腕」タイプの giftUrl は、2026-12-06のご指示により正しいURLが確認できた
 *   ため設定済み（Googleドライブの資料）。
 * - 2026-12-05のご指示により、診断結果には特典名のみを表示し、特典名をクリックすると
 *   giftUrl へ直接（別タブで）移動する仕様にしています。URLは画面には表示しません。
 */

const LINE_REWARDS = {
  aiSupporter: {
    badge: "LINE登録特典⑩",
    giftName: "AI初心者でも今日から使える！オンライン秘書の仕事がラクになるChatGPTプロンプト10選",
    giftUrl: "https://docs.google.com/document/d/1IH9lRo3p1XneaGn5mmKW0QaGwM5e6k8ctLaoi9LNScU/edit",
    firstStepText: "プロンプトを1つ試す。",
  },
  director: {
    badge: "LINE登録特典⑥",
    giftName: "「この人なら安心」と思われる！報連相テンプレート7選",
    giftUrl: "https://docs.google.com/document/d/1rahPOWK0KiUbQx9dlWc5bqPRsG3sJkeixW1QpT821wE/edit",
    firstStepText: "進捗報告のテンプレートを1つ選び、自分の言葉に置き換える。",
  },
  rightHand: {
    badge: "LINE登録特典③",
    giftName: "未経験でも安心！オンライン秘書のお仕事図鑑30選",
    giftUrl: "https://drive.google.com/file/d/1G3rgGBJhacs4hZ0LbqZW15hd074zPHlS/view?usp=share_link",
    firstStepText: "組み合わせて支援できそうな業務を3つ選ぶ。",
  },
  proSecretary: {
    badge: "LINE登録特典⑨",
    giftName: "オンライン秘書の1日をのぞき見！リアルな働き方BOOK",
    giftUrl: "https://www.youtube.com/watch?v=yFeSLt1rB28",
    firstStepText: "自分が丁寧に担当できそうな場面を1つ見つける。",
  },
};

// 公式LINE登録URL（確定後にここへ設定する）。確定するまでは null のまま。
const OFFICIAL_LINE_URL = null;
