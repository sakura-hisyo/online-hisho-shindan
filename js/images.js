/*
 * イラスト素材の一元管理ファイル
 *
 * ・イラストを差し替えたいときは、このファイルの IMAGE_PATHS だけを書き換える。
 * ・どの画面でどのイラストを使うか／表示するかどうかは SCREEN_IMAGES で管理する。
 * ・HTML や他の JavaScript ファイルを直接書き換える必要はない。
 *
 * assets/images/            … 提供いただいた元のイラスト素材（.jpg、白背景、未加工）
 * assets/images/transparent/ … 背景透過・トリミング済みの素材（.png）。すべての画面はこちらを参照する。
 *
 * 表紙以外のイラスト配置は正式確定ではなく、仮配置です。
 */

const IMAGE_PATHS = {
  // 背景透過・トリミング済み（全画面で使用するのはこちら）
  // 【納品版のみの変更】ZIP圧縮・解凍時の文字化けを避けるため、ファイル名を
  // 英数字表記に変更しています（画像の内容・見た目は作業用フォルダと同一です）。
  computer: "assets/images/transparent/computer.png",
  pointer: "assets/images/transparent/pointer.png",
  maruCard: "assets/images/transparent/maruCard.png",
  joy: "assets/images/transparent/joy.png",
  pointing: "assets/images/transparent/pointing.png",
  smile: "assets/images/transparent/smile.png",
  parentChild: "assets/images/transparent/parentChild.png",
  idea: "assets/images/transparent/idea.png",

  // 未来のキャリアヒント（05）専用：キャリアタイプごとのイラスト。
  // 差し替える場合は、このパスだけを書き換えればよい。
  careerAi: "assets/images/career/career_ai.webp",
  careerDirector: "assets/images/career/career_director.webp",
  careerPartner: "assets/images/career/career_partner.webp",
  careerProfessional: "assets/images/career/career_professional.webp",
};

// キャリアタイプのコード（scoring-config.js の CAREER_TYPE_PRIORITY と同じキー）
// → 未来のキャリアヒントで表示するイラストの対応表。
const CAREER_IMAGE_BY_TYPE = {
  aiSupporter: { key: "careerAi", alt: "AI活用サポータータイプのイラスト" },
  director: { key: "careerDirector", alt: "チームを動かすディレクタータイプのイラスト" },
  rightHand: { key: "careerPartner", alt: "信頼される右腕タイプのイラスト" },
  proSecretary: { key: "careerProfessional", alt: "安心して任せられるプロ秘書タイプのイラスト" },
};

function getCareerImageSrc(typeCode) {
  const config = CAREER_IMAGE_BY_TYPE[typeCode];
  return config ? IMAGE_PATHS[config.key] : null;
}

function getCareerImageAlt(typeCode) {
  const config = CAREER_IMAGE_BY_TYPE[typeCode];
  return config ? config.alt : "";
}

// display を false にすると、そのイラストは該当画面に表示されません。
const SCREEN_IMAGES = {
  cover: { key: "computer", alt: "パソコンを操作する女性のイラスト", display: true },
  intro: { key: "pointer", alt: "ポイントを指し示す女性のイラスト", display: true },
  question1: { key: "smile", alt: "笑顔の女性のイラスト", display: true },
  question2: { key: "pointing", alt: "指をさして説明する女性のイラスト", display: true },
  question3: { key: "parentChild", alt: "親子のイラスト", display: true },
  question4: { key: "idea", alt: "ひらめいた表情の女性のイラスト", display: true },
  question5: { key: "maruCard", alt: "カードを持つ女性のイラスト", display: true },
  // 追加質問（Q6）：2026-12-09の追加指示により新設。既存のイラスト（喜び）を流用する。
  question6: { key: "joy", alt: "喜ぶ女性のイラスト", display: true },
  resultIntro: { key: "joy", alt: "喜ぶ女性のイラスト", display: true },
  resultStrength: { key: "idea", alt: "ひらめいた表情の女性のイラスト", display: true },
  resultCaution: { key: "pointer", alt: "ポイントを指し示す女性のイラスト", display: true },
  resultWork: { key: "computer", alt: "パソコンを操作する女性のイラスト", display: false },
  resultCareer: { key: "joy", alt: "喜ぶ女性のイラスト", display: true },
  resultFirstStep: { key: "pointing", alt: "指をさして説明する女性のイラスト", display: true },
  resultMessage: { key: "parentChild", alt: "親子のイラスト", display: true },
};

function getImageSrc(screenKey) {
  const config = SCREEN_IMAGES[screenKey];
  if (!config || !config.display) return null;
  return IMAGE_PATHS[config.key] || null;
}

function getImageAlt(screenKey) {
  const config = SCREEN_IMAGES[screenKey];
  return config ? config.alt : "";
}
