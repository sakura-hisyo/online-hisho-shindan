/*
 * 診断結果を決定する処理（本実装）
 *
 * answers（state.answers、{questionId, label} の配列）を受け取り、
 * scoring.js の判定ロジックと、各コンテンツファイル（questions.js外の
 * content-strengths.js / jobs.js / career.js / line-rewards.js）を組み合わせて
 * 画面表示用の結果オブジェクトを作成する。
 *
 * 【仮仕様】同点時の扱い（ミックスタイプの優先順位・サブ候補同点時の選び方・
 * 未来タイプ複数表示時のレイアウトなど）は、2026-12-05にいただいた暫定方針で
 * 実装している。最終確認後に scoring.js / scoring-config.js を調整すれば反映できる。
 */

const WORK_ICON_BY_TYPE = { K: "📋", A: "🗓️", C: "💬", P: "💡" };

function answersToMap(answersArray) {
  const map = {};
  answersArray.forEach((a) => {
    if (a) map["Q" + a.questionId] = a.label;
  });
  return map;
}

// 2026-12-06のご指示により追加。現在の強みタイプが2タイプまたは3タイプで1位同点に
// なった場合のみ、該当するタイプ名を使ってメッセージを組み立てる（4タイプ同点や
// 単独タイプ・メイン＋サブの場合はnullを返し、画面側で非表示にする）。
// スマートフォンでタイプ名の途中で改行されないよう、「型と」の直後にのみ改行を入れる
// （withBreaksでsp-break指定するため、パソコン幅ではこの改行は無効化される）。
function buildTieMessage(names) {
  if (names.length !== 2 && names.length !== 3) return null;
  let text = "なんと" + names[0];
  for (let i = 1; i < names.length; i++) {
    text += "と\n" + names[i];
  }
  return text + "が同点でした！";
}

function buildTypeSection(current) {
  // 2026-12-05の追加指示により、「あなたのオンライン秘書」の後で改行して2行表示する。
  const heading = "あなたのオンライン秘書\n適性診断結果";

  if (current.isMix) {
    // 2026-12-05の追加指示により、同点となったタイプ（3タイプ以上の同点を含む、
    // tiedTypesすべて）をそれぞれ改行して表示する仕様に変更。「のミックスタイプ」の
    // 文言と「／」区切りは廃止し、タイプごとに名称・説明文を配列で保持する。
    // 名称はtiedTypesを全件表示するため、以前のような「上位2タイプのみ表示」の
    // 注記は不要（3タイプ以上の同点でもすべて表示される）。
    return {
      heading: heading,
      mode: "mix",
      main: {
        label: "ミックスタイプ",
        names: current.tiedTypes.map((t) => CURRENT_TYPE_LABELS[t]),
        descriptions: current.tiedTypes.map((t) => TYPE_SHORT_DESC[t]),
        // 2026-12-06のご指示により、2タイプまたは3タイプの同点の場合のみ、
        // 「なんと〇〇型と〇〇型が同点でした！」のメッセージを表示する。
        tieMessage: buildTieMessage(current.tiedTypes.map((t) => CURRENT_TYPE_LABELS[t])),
      },
      sub: null,
    };
  }

  if (current.sub) {
    return {
      heading: heading,
      mode: "mainSub",
      main: {
        label: "メインタイプ",
        name: CURRENT_TYPE_LABELS[current.main],
        description: TYPE_SHORT_DESC[current.main],
      },
      sub: {
        label: "サブタイプ",
        name: CURRENT_TYPE_LABELS[current.sub],
        description: TYPE_SHORT_DESC[current.sub],
      },
    };
  }

  return {
    heading: heading,
    mode: "mainOnly",
    main: {
      // 2026-12-09の追加指示により、「メインタイプ」ラベルは表示しない
      // （現在の強みタイプが常に1タイプのみに確定する仕様になったため）。
      label: "",
      name: CURRENT_TYPE_LABELS[current.main],
      description: TYPE_SHORT_DESC[current.main],
    },
    sub: null,
  };
}

// xlsx「04_現在の強みタイプ」の短い強み一覧（型カードの説明文に使用）
const TYPE_SHORT_DESC = {
  K: "正確さ、確認力、継続力、情報を整える力。",
  A: "段取り、優先順位、予定管理、変化への対応。",
  C: "返信、聞く力、相手を安心させる対応、認識を合わせる力。",
  P: "相手視点、確認力、改善意識、次に必要なことを考える力。",
};

function buildStrengthAndCaution(current) {
  let content;
  if (current.isMix) {
    const key = current.mixTypes[0] + "-" + current.mixTypes[1];
    content = STRENGTH_MIX[key];
  } else if (current.sub) {
    const key = current.main + "-" + current.sub;
    content = STRENGTH_MAIN_SUB[key];
  } else {
    content = STRENGTH_MAIN[current.main];
  }

  const strengthParas = content.strength.split("\n\n");
  // 最後の段落を強調ボックスとして扱う（既存デザインの「emphasis-box」を維持するため）
  const emphasis = strengthParas.length > 1 ? strengthParas[strengthParas.length - 1] : "";
  const bodyParas = strengthParas.length > 1 ? strengthParas.slice(0, -1) : strengthParas;

  return {
    strength: {
      heading: "あなたの強み",
      paragraphs: bodyParas,
      emphasis: emphasis,
      imageKey: "resultStrength",
    },
    caution: {
      heading: "注意したいポイント",
      paragraphs: content.caution.split("\n\n"),
      imageKey: "resultCaution",
    },
  };
}

function buildRecommendedWork(jobs) {
  const items = jobs.map((job, i) => ({
    number: String(i + 1).padStart(2, "0"),
    title: job.name,
    text: job.text,
    icon: WORK_ICON_BY_TYPE[job.type] || "📝",
  }));
  return {
    heading: "向いているオンライン秘書業務3つ",
    items: items,
    imageKey: "resultWork",
  };
}

// ミックスタイプの場合は配列（タイプごとに改行表示）、単独タイプの場合は文字列（1行表示）を返す。
function buildCurrentTypeShortLabel(current) {
  if (current.isMix) {
    return current.tiedTypes.map((t) => CURRENT_TYPE_LABELS[t]);
  }
  return CURRENT_TYPE_LABELS[current.main];
}

function buildCareerHint(current, career) {
  const heading = "未来のキャリアヒント";
  const currentType = buildCurrentTypeShortLabel(current);
  const futureEntries = career.ties.map((t) => ({
    type: t,
    label: CAREER_TYPE_LABELS[t],
    text: CAREER_CONTENT[t].text,
  }));
  const secondPossibility = career.second
    ? { label: CAREER_TYPE_LABELS[career.second], text: CAREER_CONTENT[career.second].text }
    : null;

  return {
    heading: heading,
    currentLabel: "今のあなた",
    currentType: currentType,
    futureLabel: "強みを育てた先の未来",
    futureEntries: futureEntries,
    secondPossibility: secondPossibility,
    imageKey: "resultCareer",
  };
}

function buildFirstStep(career) {
  // 2026-12-06のご指示により、未来タイプが1位同点の場合は、同点となったすべてのタイプ
  // （career.ties）の特典・最初の一歩を表示する（1タイプなら1件、2〜4タイプ同点ならその数だけ）。
  // 「もう一つの可能性」（career.second）には特典を追加しない。
  const items = career.ties.map((rewardType) => {
    const reward = LINE_REWARDS[rewardType];
    return {
      type: rewardType,
      // 利用者への表示文言は番号なしの固定文言にする（内部管理用の reward.badge は変更しない）。
      giftLabel: "LINE登録特典",
      giftName: reward.giftName,
      giftUrl: reward.giftUrl, // null の場合はURL未確認（リンク無効）
      challengeHeading: "今日のチャレンジ",
      challengeText: reward.firstStepText,
    };
  });

  return {
    heading: "今日からできる最初の一歩",
    leadText: "あなたにおすすめのLINE登録特典はこちらです♪",
    items: items,
    challengeNote:
      "今すぐできる仕事だけでなく、「やってみたい」「学んでみたい」と思える仕事を選んでも大丈夫です♪",
    imageKey: "resultFirstStep",
  };
}

// extraTypeId：追加質問（Q6）で選んだ選択肢のタイプID（未回答・不要な場合はnull/undefined）。
// 現在の強みタイプ・未来のキャリアタイプは常に1タイプのみ確定するため、current.isMix /
// current.sub / career.second は常にfalse/null（2026-12-09改訂）。
function diagnose(answersArray, extraTypeId) {
  const answers = answersToMap(answersArray);
  const diagnosisResult = runDiagnosis(answers, extraTypeId);
  const current = diagnosisResult.current;
  const career = diagnosisResult.career;
  const jobs = diagnosisResult.jobs;

  const strengthAndCaution = buildStrengthAndCaution(current);

  return {
    _debug: diagnosisResult, // 開発・テスト用（画面表示には使用しない）
    intro: {
      text: "診断おつかれさまでした♪\n回答から見えた\nあなたの強みをお伝えします",
      imageKey: "resultIntro",
    },
    typeSection: buildTypeSection(current),
    strength: strengthAndCaution.strength,
    caution: strengthAndCaution.caution,
    recommendedWork: buildRecommendedWork(jobs),
    careerHint: buildCareerHint(current, career),
    firstStep: buildFirstStep(career),
    finalMessage: {
      paragraphs: [
        "私自身も、5才・3才の子を自宅保育しながら、10年以上続けてきた教員を辞めて未経験からのスタートでした。最初から自信や特別なスキルがあったわけではありません。でも、これまで当たり前にしてきたことが、仕事で喜ばれる強みになると知り、一歩ずつできることを増やしてきました。",
        "あなたにも、すでに活かせる力があります。まずは今回おすすめした特典を1つ開いて、「これならできそう」と思うことから始めてみてください。小さな一歩が、これからの働き方を変えるきっかけになります。応援しています✨",
      ],
      imageKey: "resultMessage",
      retryButtonText: "もう一度診断する",
    },
  };
}
