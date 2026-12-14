/*
 * 判定ロジック本体（純粋なロジックのみ。文章データは参照しない）
 *
 * 【仮仕様】このファイル内で "PROVISIONAL" と記載している判定（同点時の扱いなど）は、
 * 2026-12-05時点でさくらさんから暫定の方針をいただいたものです。最終確認後に
 * CURRENT_TYPE_PRIORITY ・ CAREER_TYPE_PRIORITY ・ この先の分岐を調整するだけで
 * 変更できるようにしています。
 */

function computeTypeTotals(answers) {
  const totals = { K: 0, A: 0, C: 0, P: 0 };
  Object.keys(answers).forEach((q) => {
    const letter = answers[q];
    const points = QUESTION_POINTS[q] && QUESTION_POINTS[q][letter];
    if (!points) return;
    Object.keys(points).forEach((type) => {
      totals[type] += points[type];
    });
  });
  return totals;
}

function sortByPriority(types, priorityList) {
  return types.slice().sort((a, b) => priorityList.indexOf(a) - priorityList.indexOf(b));
}

/**
 * 現在の強みタイプを判定する。
 * 戻り値: {
 *   main, sub, isMix, mixTypes, tiedTypes, isProvisionalMix, totals
 * }
 */
function determineCurrentType(answers) {
  const totals = computeTypeTotals(answers);
  const types = CURRENT_TYPE_PRIORITY; // ["K","A","C","P"]

  const maxScore = Math.max.apply(null, types.map((t) => totals[t]));
  const topTypes = sortByPriority(
    types.filter((t) => totals[t] === maxScore),
    CURRENT_TYPE_PRIORITY
  );

  if (topTypes.length >= 2) {
    // 1位が同点 → ミックスタイプ
    const isProvisionalMix = topTypes.length >= 3; // 3タイプ以上の同点は文章未登録のため仮対応
    // PROVISIONAL: 3タイプ以上の同点時は、優先順位の上位2タイプで「強み文章」を代表させる。
    // （業務選定は topTypes をそのまま使うため、3タイプ分を正しく反映できる）
    const mixTypesForText = topTypes.slice(0, 2);
    return {
      main: topTypes[0],
      sub: null,
      isMix: true,
      mixTypes: mixTypesForText,
      tiedTypes: topTypes,
      isProvisionalMix: isProvisionalMix,
      totals: totals,
    };
  }

  const main = topTypes[0];
  const rest = types.filter((t) => t !== main);
  const secondScore = Math.max.apply(null, rest.map((t) => totals[t]));
  const secondCandidates = sortByPriority(
    rest.filter((t) => totals[t] === secondScore),
    CURRENT_TYPE_PRIORITY
  );

  const ratioOk = totals[main] > 0 && secondScore >= totals[main] * CURRENT_TYPE_RULES.subDisplayRatio;
  const diffOk = totals[main] - secondScore <= CURRENT_TYPE_RULES.subDisplayMaxDiff;
  const showSub = ratioOk || diffOk;

  return {
    main: main,
    // PROVISIONAL: サブ候補が複数同点の場合は、優先順位の最上位を1つ表示する。
    sub: showSub ? secondCandidates[0] : null,
    isMix: false,
    mixTypes: null,
    tiedTypes: [main],
    isProvisionalMix: false,
    totals: totals,
    subTiedCandidates: showSub ? secondCandidates : [],
  };
}

function computeCareerTotals(answers, currentTotals) {
  const totals = {};
  Object.keys(CAREER_BASE).forEach((careerType) => {
    const [t1, t2] = CAREER_BASE[careerType];
    let score = currentTotals[t1] + currentTotals[t2];
    const bonusRules = CAREER_BONUS_RULES[careerType] || [];
    bonusRules.forEach((rule) => {
      const answerLetter = answers[rule.question];
      if (rule.answers.indexOf(answerLetter) !== -1) {
        score += rule.points;
      }
    });
    totals[careerType] = score;
  });
  return totals;
}

/**
 * 未来のキャリアタイプを判定する。
 * 戻り値: { main, ties, second, totals }
 * - ties: 1位が同点の場合、同点のタイプをすべて優先順位順で含む配列（通常は[main]のみ）
 * - second: 1位が単独で、2位との差が1点以内の場合の「もう一つの可能性」タイプ（なければnull）
 */
function determineCareerType(answers, currentTotals) {
  const totals = computeCareerTotals(answers, currentTotals);
  const types = CAREER_TYPE_PRIORITY;

  const maxScore = Math.max.apply(null, types.map((t) => totals[t]));
  const topTypes = sortByPriority(
    types.filter((t) => totals[t] === maxScore),
    CAREER_TYPE_PRIORITY
  );

  if (topTypes.length >= 2) {
    return { main: topTypes[0], ties: topTypes, second: null, totals: totals };
  }

  const main = topTypes[0];
  const rest = types.filter((t) => t !== main);
  const secondScore = Math.max.apply(null, rest.map((t) => totals[t]));
  const secondCandidates = sortByPriority(
    rest.filter((t) => totals[t] === secondScore),
    CAREER_TYPE_PRIORITY
  );
  const diffOk = maxScore - secondScore <= CAREER_RULES.secondPlaceMaxDiff;

  return {
    main: main,
    ties: [main],
    // PROVISIONAL: 2位候補が複数同点の場合は、優先順位の最上位を1つ「もう一つの可能性」とする。
    second: diffOk ? secondCandidates[0] : null,
    totals: totals,
  };
}

/**
 * 追加質問（Q6）が必要かどうかと、表示する選択肢（タイプID、優先順位順）を判定する。
 * 通常の5問の回答のみを見て判定し、配点・判定ロジックには一切影響しない。
 * 現在の強みタイプ・未来のキャリアタイプのいずれかで1位同点（2タイプ以上）が
 * 発生した場合のみ必要と判定する（2位以下の同点は対象外）（2026-12-09改訂）。
 */
function planExtraQuestion(answers) {
  const currentPrelim = determineCurrentType(answers);
  const careerPrelim = determineCareerType(answers, currentPrelim.totals);
  const currentNeedsExtra = currentPrelim.isMix;
  const careerNeedsExtra = careerPrelim.ties.length >= 2;
  const needsExtra = currentNeedsExtra || careerNeedsExtra;

  // 現在の強みタイプの絞り込みが必要な場合は、同点になったタイプのみを選択肢にする
  // （2〜4択）。未来のキャリアタイプのみ絞り込みが必要な場合は、4タイプすべてを
  // 選択肢にする（この場合、回答は現在の強みタイプの判定には使用しない）。
  const optionTypeIds = !needsExtra
    ? []
    : currentNeedsExtra
    ? sortByPriority(currentPrelim.tiedTypes, CURRENT_TYPE_PRIORITY)
    : CURRENT_TYPE_PRIORITY.slice();

  return {
    needsExtra: needsExtra,
    currentNeedsExtra: currentNeedsExtra,
    careerNeedsExtra: careerNeedsExtra,
    optionTypeIds: optionTypeIds,
  };
}

// 追加質問Q6の回答（typeId）から、現在の強みタイプを1つに確定する。
// 選んだ回答に対応するタイプにCURRENT_TYPE_EXTRA_POINT点を加算し（通常の5問の
// 合計点そのものは変更せず、絞り込みの比較にのみ使用する）、最も点数が高い
// タイプを最終的なメインタイプとする。サブタイプ・ミックスタイプの判定は行わない
// （2026-12-09改訂）。
function resolveCurrentWithExtra(currentPrelim, extraTypeId) {
  const boosted = Object.assign({}, currentPrelim.totals);
  boosted[extraTypeId] = (boosted[extraTypeId] || 0) + CURRENT_TYPE_EXTRA_POINT;
  const maxScore = Math.max.apply(null, CURRENT_TYPE_PRIORITY.map((t) => boosted[t]));
  const main = sortByPriority(
    CURRENT_TYPE_PRIORITY.filter((t) => boosted[t] === maxScore),
    CURRENT_TYPE_PRIORITY
  )[0];
  return {
    main: main,
    sub: null,
    isMix: false,
    mixTypes: null,
    tiedTypes: [main],
    isProvisionalMix: false,
    totals: currentPrelim.totals,
    subTiedCandidates: [],
  };
}

// 追加質問Q6の回答（typeId）から、未来のキャリアタイプを1つに確定する。
// 通常の5問で同点になったタイプ（careerPrelim.ties）の中だけで、回答に対応する
// CAREER_EXTRA_POINTSの配点を比較し、最も高いタイプを最終結果とする（通常の5問の
// 合計点には加算しない。各選択肢の配点はすべて異なる値のため、同点候補が2〜4タイプ
// のいずれでも必ず1タイプに絞り込める）。除外したタイプは「もう一つの可能性」として
// 再表示しないため、secondは常にnullにする（2026-12-09改訂）。
function resolveCareerWithExtra(careerPrelim, extraTypeId) {
  const bonusRow = CAREER_EXTRA_POINTS[extraTypeId];
  const maxBonus = Math.max.apply(null, careerPrelim.ties.map((t) => bonusRow[t]));
  const winner = sortByPriority(
    careerPrelim.ties.filter((t) => bonusRow[t] === maxBonus),
    CAREER_TYPE_PRIORITY
  )[0];
  return {
    main: winner,
    ties: [winner],
    second: null,
    totals: careerPrelim.totals,
  };
}

function rankJobs(typeCode, answers) {
  const list = JOBS[typeCode].items;
  return list
    .map((job, index) => {
      const rel = job.relevantAnswer;
      const point = answers[rel.question] === rel.answer ? 1 : 0;
      const jobWithType = Object.assign({ type: typeCode }, job);
      return { job: jobWithType, point: point, index: index };
    })
    .sort((a, b) => {
      if (b.point !== a.point) return b.point - a.point;
      return a.index - b.index; // あらかじめ登録した業務の優先順位（PDF記載順）
    });
}

/**
 * おすすめオンライン秘書業務を3件選定する。
 * currentResult: determineCurrentType() の戻り値
 */
function selectJobs(currentResult, answers) {
  if (currentResult.isMix) {
    const tied = currentResult.tiedTypes;
    if (tied.length === 2) {
      const rankedA = rankJobs(tied[0], answers);
      const rankedB = rankJobs(tied[1], answers);
      const sumA = rankedA[0].point + rankedA[1].point;
      const sumB = rankedB[0].point + rankedB[1].point;
      let highType, lowType, rankedHigh, rankedLow;
      if (sumA > sumB) {
        highType = tied[0]; lowType = tied[1]; rankedHigh = rankedA; rankedLow = rankedB;
      } else if (sumB > sumA) {
        highType = tied[1]; lowType = tied[0]; rankedHigh = rankedB; rankedLow = rankedA;
      } else {
        // 合計点も同点 → 現在タイプの優先順位に従う
        const ordered = sortByPriority(tied, CURRENT_TYPE_PRIORITY);
        highType = ordered[0]; lowType = ordered[1];
        rankedHigh = highType === tied[0] ? rankedA : rankedB;
        rankedLow = lowType === tied[0] ? rankedA : rankedB;
      }
      return [rankedHigh[0].job, rankedHigh[1].job, rankedLow[0].job];
    }
    // 3タイプ以上の同点：各タイプから1種類（4タイプ同点時は優先順位の上位3タイプを使用）
    const typesForJobs = tied.length >= 3 ? sortByPriority(tied, CURRENT_TYPE_PRIORITY).slice(0, 3) : tied;
    return typesForJobs.map((t) => rankJobs(t, answers)[0].job);
  }

  if (currentResult.sub) {
    const rankedMain = rankJobs(currentResult.main, answers);
    const rankedSub = rankJobs(currentResult.sub, answers);
    return [rankedMain[0].job, rankedMain[1].job, rankedSub[0].job];
  }

  const rankedMain = rankJobs(currentResult.main, answers);
  return [rankedMain[0].job, rankedMain[1].job, rankedMain[2].job];
}

/**
 * 診断結果一式をまとめて計算する。
 * extraTypeId：追加質問（Q6）で選んだ選択肢のタイプID（未回答・不要な場合はnull/undefined）。
 * 現在の強みタイプ・未来のキャリアタイプのどちらかが1位同点（2タイプ以上）の場合のみ
 * 使用し、同点でない場合はextraTypeIdを渡しても判定結果に影響しない。
 * 現在の強みタイプ・未来のキャリアタイプは、同点の有無にかかわらず常に1タイプのみに
 * 確定する（サブタイプ・ミックスタイプ・「もう一つの可能性」は表示しない）
 * （2026-12-09改訂：必ず1タイプのみ表示する仕様への変更）。
 */
function runDiagnosis(answers, extraTypeId) {
  const currentPrelim = determineCurrentType(answers);
  const careerPrelim = determineCareerType(answers, currentPrelim.totals);
  const currentNeedsExtra = currentPrelim.isMix;
  const careerNeedsExtra = careerPrelim.ties.length >= 2;

  const current =
    currentNeedsExtra && extraTypeId
      ? resolveCurrentWithExtra(currentPrelim, extraTypeId)
      : {
          main: currentPrelim.main,
          sub: null,
          isMix: false,
          mixTypes: null,
          tiedTypes: [currentPrelim.main],
          isProvisionalMix: false,
          totals: currentPrelim.totals,
          subTiedCandidates: [],
        };
  const career =
    careerNeedsExtra && extraTypeId
      ? resolveCareerWithExtra(careerPrelim, extraTypeId)
      : { main: careerPrelim.main, ties: [careerPrelim.main], second: null, totals: careerPrelim.totals };

  const jobs = selectJobs(current, answers);
  return { current: current, career: career, jobs: jobs };
}
