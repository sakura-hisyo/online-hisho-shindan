/*
 * 画面遷移・ボタン操作・回答保持を担当するファイル
 *
 * ・質問データは questions.js
 * ・診断結果の組み立ては diagnosis.js（scoring.js / content-strengths.js /
 *   jobs.js / career.js / line-rewards.js を内部で使用）
 * ・イラストの出し分けは images.js
 * をそれぞれ参照する。このファイルは「画面をどう動かすか」のみを扱う。
 */

(function () {
  "use strict";

  const state = {
    currentQuestionIndex: 0,
    answers: new Array(QUESTIONS.length).fill(null), // 各要素: { questionId, label } | null
    // 追加質問（Q6）関連（2026-12-09の追加指示）。
    onExtraQuestion: false, // 追加質問の画面を表示中かどうか
    extraAnswer: null, // 追加質問で選んだ選択肢のタイプID（"K"|"A"|"C"|"P"） | null
  };

  const screens = {
    cover: document.getElementById("screen-cover"),
    intro: document.getElementById("screen-intro"),
    question: document.getElementById("screen-question"),
    result: document.getElementById("screen-result"),
  };

  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.add("is-hidden"));
    const target = screens[name];
    target.classList.remove("is-hidden");
    // 各画面は自身の中でスクロールするため、切り替え時はその画面の先頭を表示する
    target.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }

  function setImage(imgEl, screenKey) {
    const src = getImageSrc(screenKey);
    if (!src) {
      imgEl.style.display = "none";
      return;
    }
    imgEl.style.display = "";
    imgEl.src = src;
    imgEl.alt = getImageAlt(screenKey);
  }

  /* ---------------- 表紙・案内画面の初期化 ---------------- */
  function initStaticScreens() {
    setImage(document.getElementById("cover-image"), "cover");
    setImage(document.getElementById("intro-image"), "intro");
  }

  /* ---------------- 質問画面の描画 ---------------- */

  // 質問文・選択肢・補足説明欄の内容のみを描画する（サイズの統一は行わない）。
  // 全5問の最大サイズを計測するensureUniformQuestionLayout内でも使うため、
  // 「内容の描画」と「サイズの統一」を分けている。
  function renderQuestionContent(index) {
    const q = QUESTIONS[index];
    const total = QUESTIONS.length;

    document.getElementById("question-counter").textContent =
      "QUESTION " + String(q.id).padStart(2, "0") + " / " + String(total).padStart(2, "0");

    const progressPercent = Math.round((q.id / total) * 100);
    document.getElementById("progress-bar-fill").style.width = progressPercent + "%";

    // q.intro内の"\n"も、改行位置の指定（sp-break）。600px以上ではCSSで無効化される。
    document.getElementById("question-intro").innerHTML = q.intro ? withBreaks(q.intro, "sp-break") : "";
    document.getElementById("question-heading").textContent = q.heading;
    // q.body内の"\n"は、スマホ幅での改行位置の指定（sp-break）。600px以上ではCSSで無効化される。
    document.getElementById("question-body").innerHTML = withBreaks(q.body, "sp-break");
    // q.note内の"\n"も、改行位置の指定（sp-break）。600px以上ではCSSで無効化される。
    document.getElementById("question-note").innerHTML = withBreaks(q.note, "sp-break");
    setImage(document.getElementById("question-image"), q.imageKey);

    const optionsWrap = document.getElementById("question-options");
    optionsWrap.innerHTML = "";

    const currentAnswer = state.answers[index];

    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.setAttribute("role", "radio");
      btn.setAttribute("data-label", opt.label);

      const isSelected = currentAnswer && currentAnswer.label === opt.label;
      btn.setAttribute("aria-checked", isSelected ? "true" : "false");
      if (isSelected) btn.classList.add("is-selected");

      const letterSpan = document.createElement("span");
      letterSpan.className = "option-letter";
      letterSpan.textContent = opt.label;

      const textSpan = document.createElement("span");
      textSpan.className = "option-text";
      textSpan.innerHTML = withBreaks(opt.text, "sp-break");

      btn.appendChild(letterSpan);
      btn.appendChild(textSpan);

      btn.addEventListener("click", () => {
        state.answers[index] = { questionId: q.id, label: opt.label };
        renderQuestion();
      });

      optionsWrap.appendChild(btn);
    });

    const btnNext = document.getElementById("btn-next");
    btnNext.disabled = !currentAnswer;
    btnNext.textContent = q.buttonText;

    const btnPrev = document.getElementById("btn-prev");
    // 第1問は「戻る」ボタンを非表示にするが、visibility:hiddenなので左側の
    // 表示枠（幅）はそのまま保持され、「次の質問へ」は常に右側に表示される。
    btnPrev.style.visibility = index === 0 ? "hidden" : "visible";
  }

  // 質問1〜5のうち、最も文章量が多いものを基準に、質問文エリア・選択肢・
  // 補足説明欄の高さを統一するためのサイズを一度だけ計測してキャッシュする。
  // （質問が切り替わっても各要素の大きさ・表示位置が動かないようにするため）
  let questionLayoutSizes = null;

  function ensureUniformQuestionLayout() {
    if (questionLayoutSizes) return;

    const textBlock = document.getElementById("question-text-block");
    const optionsWrap = document.getElementById("question-options");
    const noteBubble = document.querySelector("#screen-question .note-bubble");
    const savedIndex = state.currentQuestionIndex;

    // 各質問を描画し、質問文エリア・選択肢・補足説明欄それぞれの最大の高さを測定する
    // （文字サイズは固定のまま変更しない＝前回の改行位置修正より前のサイズ感に戻す）。
    let maxTextBlock = 0;
    let maxOptions = 0;
    let maxOption = 0;
    let maxNote = 0;

    for (let i = 0; i < QUESTIONS.length; i++) {
      renderQuestionContent(i);

      maxTextBlock = Math.max(maxTextBlock, textBlock.offsetHeight);
      maxOptions = Math.max(maxOptions, optionsWrap.offsetHeight);
      optionsWrap.querySelectorAll(".option").forEach((opt) => {
        maxOption = Math.max(maxOption, opt.offsetHeight);
      });
      maxNote = Math.max(maxNote, noteBubble.offsetHeight);
    }

    questionLayoutSizes = {
      textBlock: maxTextBlock,
      options: maxOptions,
      option: maxOption,
      note: maxNote,
    };
    state.currentQuestionIndex = savedIndex;
  }

  function applyUniformQuestionLayout() {
    if (!questionLayoutSizes) return;
    document.getElementById("question-text-block").style.minHeight = questionLayoutSizes.textBlock + "px";
    document.getElementById("question-options").style.minHeight = questionLayoutSizes.options + "px";
    document.querySelectorAll("#question-options .option").forEach((opt) => {
      opt.style.minHeight = questionLayoutSizes.option + "px";
    });
    document.querySelector("#screen-question .note-bubble").style.minHeight = questionLayoutSizes.note + "px";
  }

  // 画面幅が変わると（スマホの回転など）各要素の必要な高さも変わるため、
  // 一旦キャッシュと適用済みのサイズをリセットし、次回描画時に測り直す。
  function resetUniformQuestionLayout() {
    questionLayoutSizes = null;
    const textBlock = document.getElementById("question-text-block");
    const optionsWrap = document.getElementById("question-options");
    const noteBubble = document.querySelector("#screen-question .note-bubble");
    if (textBlock) textBlock.style.minHeight = "";
    if (optionsWrap) optionsWrap.style.minHeight = "";
    if (noteBubble) noteBubble.style.minHeight = "";
    document.querySelectorAll("#question-options .option").forEach((opt) => {
      opt.style.minHeight = "";
    });
  }

  function renderQuestion() {
    ensureUniformQuestionLayout();
    renderQuestionContent(state.currentQuestionIndex);
    applyUniformQuestionLayout();
  }

  function goToQuestion(index) {
    state.onExtraQuestion = false;
    state.currentQuestionIndex = index;
    showScreen("question");
    renderQuestion();
  }

  /* ---------------- 追加質問（Q6）---------------- */
  // 2026-12-09の追加指示により新設。現在の強みタイプ・未来のキャリアタイプのどちらかが
  // 3タイプ以上で1位同点になった場合のみ表示する。通常のQ1〜Q5とは選択肢の数・内容が
  // 毎回変わるため、Q1〜Q5用のレイアウト統一（min-height）はQ6には適用しない
  // （適用すると、選択肢が3つの場合に4つ分の高さが残り、不自然な空白ができるため）。
  const EXTRA_OPTION_LETTERS = ["A", "B", "C", "D"];

  function getExtraQuestionPlan() {
    return planExtraQuestion(answersToMap(state.answers));
  }

  function goToExtraQuestion() {
    state.onExtraQuestion = true;
    showScreen("question");
    renderExtraQuestion();
  }

  function renderExtraQuestion() {
    resetUniformQuestionLayout();

    const plan = getExtraQuestionPlan();

    // 2026-12-10の追加指示により、「QUESTION 06 / 06」ではなく「追加の質問」と表示する
    // （表紙の「全5問」表記と矛盾しないようにするため）。文字の色・大きさ・配置は
    // Q1〜Q5と同じ要素（question-counter）をそのまま使うため、既存デザインのまま。
    document.getElementById("question-counter").textContent = "追加の質問";
    document.getElementById("progress-bar-fill").style.width = "100%";

    document.getElementById("question-intro").innerHTML = "";
    document.getElementById("question-heading").textContent = EXTRA_QUESTION.heading;
    document.getElementById("question-body").innerHTML = withBreaks(EXTRA_QUESTION.body, "sp-break");
    document.getElementById("question-note").innerHTML = withBreaks(EXTRA_QUESTION.note, "sp-break");
    setImage(document.getElementById("question-image"), EXTRA_QUESTION.imageKey);

    const optionsWrap = document.getElementById("question-options");
    optionsWrap.innerHTML = "";

    plan.optionTypeIds.forEach((typeId, i) => {
      const optionContent = EXTRA_QUESTION.options.filter((o) => o.typeId === typeId)[0];
      const letter = EXTRA_OPTION_LETTERS[i];

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.setAttribute("role", "radio");
      btn.setAttribute("data-type-id", typeId);

      const isSelected = state.extraAnswer === typeId;
      btn.setAttribute("aria-checked", isSelected ? "true" : "false");
      if (isSelected) btn.classList.add("is-selected");

      const letterSpan = document.createElement("span");
      letterSpan.className = "option-letter";
      letterSpan.textContent = letter;

      const textSpan = document.createElement("span");
      textSpan.className = "option-text";
      textSpan.innerHTML = withBreaks(optionContent.text, "sp-break");

      btn.appendChild(letterSpan);
      btn.appendChild(textSpan);

      btn.addEventListener("click", () => {
        state.extraAnswer = typeId;
        renderExtraQuestion();
      });

      optionsWrap.appendChild(btn);
    });

    const btnNext = document.getElementById("btn-next");
    btnNext.disabled = state.extraAnswer === null;
    btnNext.textContent = EXTRA_QUESTION.buttonText;

    // Q5から進んできた画面のため、常に「戻る」を表示する（Q5に戻る。回答は保持する）。
    document.getElementById("btn-prev").style.visibility = "visible";
  }

  function handleNext() {
    if (state.onExtraQuestion) {
      if (state.extraAnswer === null) return; // 未選択では進めない
      showScreen("result");
      renderResult();
      return;
    }

    const index = state.currentQuestionIndex;
    if (!state.answers[index]) return; // 未選択では進めない

    if (index < QUESTIONS.length - 1) {
      goToQuestion(index + 1);
    } else {
      // Q5の次：現在の強みタイプ・未来のキャリアタイプのどちらかが3タイプ以上で
      // 同点の場合のみ、追加質問（Q6）を表示する。対象タイプが変わった場合（戻って
      // Q1〜Q5の回答を変更した場合など）は、以前のQ6の回答を無効にする。
      const plan = getExtraQuestionPlan();
      if (!plan.needsExtra || plan.optionTypeIds.indexOf(state.extraAnswer) === -1) {
        state.extraAnswer = null;
      }

      if (plan.needsExtra) {
        goToExtraQuestion();
      } else {
        // 先に画面を表示してから内容を描画する（表示幅を使って1行表示の文字サイズを
        // 調整するfitTextToOneLineが、非表示要素では正しく測れないため）。
        showScreen("result");
        renderResult();
      }
    }
  }

  function handlePrev() {
    if (state.onExtraQuestion) {
      goToQuestion(QUESTIONS.length - 1); // Q5に戻る（Q1〜Q5の回答は保持する）
      return;
    }
    const index = state.currentQuestionIndex;
    if (index > 0) {
      goToQuestion(index - 1);
    }
  }

  /* ---------------- 診断結果画面の描画 ---------------- */
  function paragraphsToHtml(paragraphs) {
    return paragraphs.map((p) => "<p>" + escapeHtml(p) + "</p>").join("");
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // 文字列中の"\n"を<br>に変換して描画する（textContentでは改行が表示されないため）。
  // brClassを指定すると、その<br>だけにクラスを付与できる（スマホ限定の改行に使用）。
  function withBreaks(text, brClass) {
    const brTag = brClass ? '<br class="' + brClass + '">' : "<br>";
    return text.split("\n").map(escapeHtml).join(brTag);
  }

  // タイプ名称（メイン／サブ／ミックス／未来のキャリア）を、枠内に1行で収まるように
  // 必要な分だけ文字サイズを縮小する（同点などで文字数が長くなっても改行・はみ出しを防ぐ）。
  function fitTextToOneLine(el, minFontPx) {
    if (!el) return;
    el.style.fontSize = ""; // 前回の縮小結果をリセットし、CSS既定値から判定し直す
    const baseFontPx = parseFloat(window.getComputedStyle(el).fontSize);
    let fontPx = baseFontPx;
    let guard = 0;
    while (el.scrollWidth > el.clientWidth && fontPx > minFontPx && guard < 60) {
      fontPx -= 0.5;
      el.style.fontSize = fontPx + "px";
      guard++;
    }
  }

  // 同じ役割の見出しが複数並ぶ場合（ミックスタイプの各タイプ名、複数の未来タイプ名など）に、
  // 「タイプ名ごとに文字サイズが変わらない」ようにするための共通サイズ調整。
  // 最も文字数が多い要素が1行に収まるまで、グループ全体の文字サイズを同じだけ縮小する
  // （2026-12-05の追加指示：最も文字数が多いタイプ名を基準に共通のフォントサイズを設定する）。
  function fitGroupToOneLine(elements, minFontPx) {
    const els = Array.prototype.filter.call(elements, Boolean);
    if (!els.length) return;
    els.forEach((el) => {
      el.style.fontSize = "";
    });
    let fontPx = Math.max.apply(
      null,
      els.map((el) => parseFloat(window.getComputedStyle(el).fontSize))
    );
    const fitsAll = () => els.every((el) => el.scrollWidth <= el.clientWidth);
    let guard = 0;
    while (!fitsAll() && fontPx > minFontPx && guard < 60) {
      fontPx -= 0.5;
      els.forEach((el) => {
        el.style.fontSize = fontPx + "px";
      });
      guard++;
    }
  }

  // 「01 あなたのオンライン秘書適性診断結果」の型カードを描画する。
  // 単独タイプ：従来どおりnameEl（名称）とdescEl（説明文）に分けて1行・通常表示。
  // ミックスタイプ（2026-12-05の追加指示による変更）：
  // 「タイプ名 → その説明文 → × → 次のタイプ名 → その説明文 …」の順でnameEl1つに
  // まとめて描画し、descElは使わない（すべてピンクの枠内＝nameElの親要素に収まる）。
  function renderMainTypeCard(nameEl, descEl, section) {
    if (section.names) {
      nameEl.classList.add("type-card-name-desc-mix");
      nameEl.innerHTML = section.names
        .map(
          (name, i) =>
            '<span class="mix-type-name type-name-line fit-one-line">' +
            escapeHtml(name) +
            "</span>" +
            '<p class="mix-type-desc">' +
            withBreaks(section.descriptions[i], "sp-break") +
            "</p>"
        )
        .join('<span class="type-name-sep">×</span>');
      descEl.style.display = "none";
      descEl.textContent = "";
    } else {
      nameEl.classList.remove("type-card-name-desc-mix");
      nameEl.innerHTML = '<span class="fit-one-line">' + escapeHtml(section.name) + "</span>";
      descEl.style.display = "";
      descEl.innerHTML = withBreaks(section.description, "sp-break");
    }
  }

  function renderResult() {
    const result = diagnose(state.answers, state.extraAnswer);

    // 冒頭（1行目と2〜3行目の間だけ少し余白を空けて表示する）
    const introLines = result.intro.text.split("\n");
    const introTextEl = document.getElementById("result-intro-text");
    introTextEl.innerHTML =
      '<span class="result-intro-first-line">' + escapeHtml(introLines[0]) + "</span>" +
      introLines.slice(1).map(escapeHtml).join("<br>");
    // 2026-12-05の追加指示により、診断結果画面の一番上のイラストは表示しない
    // （元画像ファイル・images.jsの対応表自体は削除しない）。

    // ① タイプ（メインのみ／メイン＋サブ／ミックスタイプの3パターン）
    // 見出しは「あなたのオンライン秘書」の後で改行して2行表示する（常時・幅に関係なく）。
    document.getElementById("result-type-heading").innerHTML = withBreaks(result.typeSection.heading);
    document.getElementById("result-main-type-label").textContent = result.typeSection.main.label;
    // 2026-12-06のご指示により、現在の強みタイプが2〜3タイプで1位同点の場合のみ、
    // 「ミックスタイプ」の直下に同点メッセージを表示する（単独タイプ・メイン＋サブでは
    // tieMessageがundefinedになるため、空文字となり:emptyのCSSで非表示になる）。
    document.getElementById("result-tie-message").innerHTML = result.typeSection.main.tieMessage
      ? withBreaks(result.typeSection.main.tieMessage, "sp-break")
      : "";
    renderMainTypeCard(
      document.getElementById("result-main-type-name"),
      document.getElementById("result-main-type-desc"),
      result.typeSection.main
    );

    const subCard = document.getElementById("result-sub-type-card");
    if (result.typeSection.sub) {
      subCard.style.display = "";
      document.getElementById("result-sub-type-label").textContent = result.typeSection.sub.label;
      const subNameEl = document.getElementById("result-sub-type-name");
      subNameEl.textContent = result.typeSection.sub.name;
      subNameEl.classList.add("fit-one-line");
      document.getElementById("result-sub-type-desc").innerHTML = withBreaks(
        result.typeSection.sub.description,
        "sp-break"
      );
    } else {
      subCard.style.display = "none";
    }

    // ② 強み
    document.getElementById("result-strength-heading").textContent = result.strength.heading;
    document.getElementById("result-strength-paragraphs").innerHTML = paragraphsToHtml(result.strength.paragraphs);
    document.getElementById("result-strength-emphasis").textContent = result.strength.emphasis;
    setImage(document.getElementById("result-strength-image"), result.strength.imageKey);

    // ③ 注意点
    document.getElementById("result-caution-heading").textContent = result.caution.heading;
    document.getElementById("result-caution-paragraphs").innerHTML = paragraphsToHtml(result.caution.paragraphs);
    setImage(document.getElementById("result-caution-image"), result.caution.imageKey);

    // ④ 向いている業務
    document.getElementById("result-work-heading").innerHTML = withBreaks(result.recommendedWork.heading, "sp-break");
    const workImg = document.getElementById("result-work-image");
    const workImgWrap = document.getElementById("result-work-illustration-wrap");
    const workSrc = getImageSrc(result.recommendedWork.imageKey);
    if (workSrc) {
      workImgWrap.style.display = "";
      setImage(workImg, result.recommendedWork.imageKey);
    } else {
      workImgWrap.style.display = "none";
    }

    const workItemsWrap = document.getElementById("result-work-items");
    workItemsWrap.innerHTML = "";
    result.recommendedWork.items.forEach((item) => {
      const itemEl = document.createElement("div");
      itemEl.className = "work-item";
      itemEl.innerHTML =
        '<div class="work-item-icon">' + escapeHtml(item.icon || "📝") + "</div>" +
        '<div class="work-item-content">' +
        '<p class="work-item-number">' + escapeHtml(item.number) + "</p>" +
        '<p class="work-item-title">' + escapeHtml(item.title) + "</p>" +
        '<p class="work-item-text">' + escapeHtml(item.text) + "</p>" +
        "</div>";
      workItemsWrap.appendChild(itemEl);
    });

    // ⑤ キャリアヒント（1位同点の場合は複数タイプを併記する仮レイアウト）
    document.getElementById("result-career-heading").textContent = result.careerHint.heading;
    const careerFlowWrap = document.getElementById("result-career-flow");
    const futureBoxesHtml = result.careerHint.futureEntries
      .map(
        (entry) =>
          '<div class="career-flow-box career-flow-box--future">' +
          '<p class="career-flow-label">' + escapeHtml(result.careerHint.futureLabel) + "</p>" +
          '<p class="career-flow-type fit-one-line">' + escapeHtml(entry.label) + "</p>" +
          "</div>"
      )
      .join("");
    // 「今のあなた」は、ミックスタイプの場合はタイプ名ごとに改行し「×」を独立した行で
    // 挟む（01の表示と同じルール）。未来のキャリアタイプ名は引き続き1行で表示する。
    const currentTypeHtml = Array.isArray(result.careerHint.currentType)
      ? result.careerHint.currentType
          .map((n) => '<span class="type-name-line fit-one-line">' + escapeHtml(n) + "</span>")
          .join('<span class="type-name-sep">×</span>')
      : '<span class="fit-one-line">' + escapeHtml(result.careerHint.currentType) + "</span>";
    const currentTypeClass =
      "career-flow-type" + (Array.isArray(result.careerHint.currentType) ? " career-flow-type--mix" : "");
    careerFlowWrap.innerHTML =
      '<div class="career-flow-box career-flow-box--current">' +
      '<p class="career-flow-label">' + escapeHtml(result.careerHint.currentLabel) + "</p>" +
      '<p class="' + currentTypeClass + '">' + currentTypeHtml + "</p>" +
      "</div>" +
      '<div class="career-flow-arrow">↓</div>' +
      futureBoxesHtml;

    const careerParasWrap = document.getElementById("result-career-paragraphs");
    let careerHtml = result.careerHint.futureEntries
      .map((entry) => {
        const imageSrc = getCareerImageSrc(entry.type);
        const imageHtml = imageSrc
          ? '<div class="career-type-illustration"><img src="' + escapeHtml(imageSrc) + '" alt="' +
            escapeHtml(getCareerImageAlt(entry.type)) + '" /></div>'
          : "";
        // 2026-12-05の追加指示により、見出し→画像→説明文の順に統一し、
        // 未来タイプが1件のみの場合も見出しを表示する。
        const heading = '<p class="career-entry-heading fit-one-line">【' + escapeHtml(entry.label) + "】</p>";
        return '<div class="career-type-entry">' + heading + imageHtml + paragraphsToHtml(entry.text.split("\n\n")) + "</div>";
      })
      .join("");
    if (result.careerHint.secondPossibility) {
      careerHtml +=
        '<p class="career-second-possibility">もう一つの可能性：<strong>' +
        escapeHtml(result.careerHint.secondPossibility.label) +
        "</strong></p>";
    }
    careerParasWrap.innerHTML = careerHtml;

    // ⑥ 最初の一歩（特典名のリンクをクリックすると、該当の資料・動画へ別タブで直接移動する）
    // 未来タイプが1位同点の場合は、同点のタイプの数だけ特典・チャレンジを繰り返し表示する。
    document.getElementById("result-firststep-heading").innerHTML = withBreaks(result.firstStep.heading, "sp-break");
    document.getElementById("result-firststep-lead").textContent = result.firstStep.leadText;
    document.getElementById("result-challenge-note").textContent = result.firstStep.challengeNote;
    setImage(document.getElementById("result-firststep-image"), result.firstStep.imageKey);

    document.getElementById("result-firststep-items").innerHTML = result.firstStep.items
      .map((item) => {
        const giftLinkHtml = item.giftUrl
          ? '<a class="gift-name" href="' +
            escapeHtml(item.giftUrl) +
            '" target="_blank" rel="noopener">' +
            escapeHtml(item.giftName) +
            "</a>"
          : // URLが未確認のため、確認が取れるまでリンクを無効化する（href属性なし）。
            '<a class="gift-name is-disabled" aria-disabled="true">' + escapeHtml(item.giftName) + "</a>";
        return (
          '<div class="firststep-item">' +
          '<div class="gift-card">' +
          '<p class="gift-label">' +
          escapeHtml(item.giftLabel) +
          "</p>" +
          giftLinkHtml +
          "</div>" +
          '<div class="result-card-text">' +
          '<p class="challenge-heading">' +
          escapeHtml(item.challengeHeading) +
          "</p>" +
          "<p>" +
          escapeHtml(item.challengeText) +
          "</p>" +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    // ⑦ 最後のメッセージ
    document.getElementById("result-message-paragraphs").innerHTML = paragraphsToHtml(result.finalMessage.paragraphs);
    setImage(document.getElementById("result-message-image"), result.finalMessage.imageKey);
    document.getElementById("btn-retry").textContent = result.finalMessage.retryButtonText;

    // タイプ名称の1行表示調整は、実際の表示幅で測る必要があるため描画完了後に行う
    requestAnimationFrame(applyResultFontFitting);
  }

  // 診断結果画面の「1行に収める」見出し群のフォントサイズを調整する。
  // 同じ役割の見出しが複数並ぶ場所（01のミックスタイプ名、05の「今のあなた」
  // ミックスタイプ名、複数の未来タイプ名、各キャリアの見出し）は、グループ内で
  // 最も文字数が多いものを基準に共通のフォントサイズへ揃える（2026-12-05の追加指示）。
  function applyResultFontFitting() {
    // 01：メインタイプ名（単独なら1つ、ミックスならタイプ数ぶん）
    fitGroupToOneLine(document.getElementById("result-main-type-name").querySelectorAll(".fit-one-line"), 10);

    // 01：サブタイプ名（常に単独表示）
    const subNameEl = document.getElementById("result-sub-type-name");
    if (subNameEl) fitTextToOneLine(subNameEl, 10);

    // 05：「今のあなた」（単独なら1つ、ミックスならタイプ数ぶん）
    fitGroupToOneLine(
      document.querySelectorAll("#result-career-flow .career-flow-box--current .fit-one-line"),
      10
    );

    // 05：「強みを育てた先の未来」のタイプ名（複数表示される場合は同じグループで統一）
    fitGroupToOneLine(
      document.querySelectorAll("#result-career-flow .career-flow-box--future .fit-one-line"),
      10
    );

    // 05：各キャリアの説明文に付いているタイプ名の見出し（複数表示される場合は同じグループで統一）
    fitGroupToOneLine(document.querySelectorAll("#result-career-paragraphs .career-entry-heading"), 10);
  }

  /* ---------------- リセット ---------------- */
  function resetAndGoToCover() {
    state.currentQuestionIndex = 0;
    state.answers = new Array(QUESTIONS.length).fill(null);
    // 追加質問（Q6）の回答・表示状態もリセットする（2026-12-09の追加指示）。
    state.onExtraQuestion = false;
    state.extraAnswer = null;
    showScreen("cover");
  }

  /* ---------------- イベント登録 ---------------- */
  function bindEvents() {
    document.getElementById("btn-start").addEventListener("click", () => {
      showScreen("intro");
    });

    document.getElementById("btn-to-question").addEventListener("click", () => {
      goToQuestion(0);
    });

    document.getElementById("btn-next").addEventListener("click", handleNext);
    document.getElementById("btn-prev").addEventListener("click", handlePrev);

    document.getElementById("btn-retry").addEventListener("click", resetAndGoToCover);

    window.addEventListener("resize", () => {
      resetUniformQuestionLayout();
      if (!screens.question.classList.contains("is-hidden")) {
        if (state.onExtraQuestion) {
          renderExtraQuestion();
        } else {
          renderQuestion();
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initStaticScreens();
    bindEvents();
    showScreen("cover");
  });
})();
