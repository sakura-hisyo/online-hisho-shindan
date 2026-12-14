/*
 * おすすめオンライン秘書業務・選定ルール
 *
 * 業務名・表示文章は「診断結果後のメッセージ.pdf」の正式版30種類をそのまま使用しています
 * （文章は変更していません）。
 *
 * 【重要・仮案】既存資料に「業務と質問・選択肢の関連づけ」のルールが見つからなかったため、
 * 2026-12-05の確認回答に基づき、以下の仮ルールで実装しています（最終確認後に変更可能）。
 *
 * 仮ルールの考え方：
 * 1. 各タイプの「各設問で2点になる選択肢（1設問につき1つ）」をまず各業務に1つずつ割り当てる
 *    （業務の内容と設問のテーマが近いものを対応づけ）。
 * 2. 設問数（5問）より業務数が多いタイプ（調整サポート型・先回り提案型は8種類）は、
 *    残りの業務に「各設問で1点になる選択肢」を割り当てる。
 * 3. 利用者の回答がこの「関連する選択肢」と一致するたびに、その業務の優先点を1点加算する
 *    （1業務につき関連づけは1つなので、優先点は0点か1点）。
 * 4. 優先点が同点の場合は、下記の表に並んでいる順（＝PDF記載順）を優先順位として採用する。
 *
 * relevantAnswer: { question: "Q1"〜"Q5", answer: "A"〜"D" } 1件のみ。
 */

const JOBS = {
  K: {
    typeLabel: "コツコツ事務型",
    items: [
      {
        name: "データ入力",
        text: "必要な情報を表などに入力するお仕事。丁寧に確認しながら進める力を生かせます。",
        relevantAnswer: { question: "Q1", answer: "C" },
      },
      {
        name: "資料修正",
        text: "資料の文字や数字、見た目などを整えるお仕事。細かいところまで気づける力が役立ちます。",
        relevantAnswer: { question: "Q4", answer: "D" },
      },
      {
        name: "請求・経費処理補助",
        text: "請求書や領収書などを確認し、金額をまとめるお仕事。コツコツ丁寧に取り組める力を生かせます。",
        relevantAnswer: { question: "Q5", answer: "B" },
      },
      {
        name: "顧客情報管理",
        text: "お客様の情報を分かりやすくまとめるお仕事。情報を正確に管理する力が役立ちます。",
        relevantAnswer: { question: "Q3", answer: "D" },
      },
      {
        name: "EC商品登録",
        text: "ネットショップに商品の写真や説明を登録するお仕事。抜けがないよう丁寧に進める力を生かせます。",
        relevantAnswer: { question: "Q2", answer: "B" },
      },
      {
        name: "リサーチ結果の整理",
        text: "調べた情報を見やすくまとめるお仕事。必要な情報を整理する力が役立ちます。",
        relevantAnswer: { question: "Q1", answer: "D" },
      },
      {
        name: "議事録作成",
        text: "打ち合わせで話した内容を分かりやすくまとめるお仕事。大切な情報を丁寧に残す力を生かせます。",
        relevantAnswer: { question: "Q5", answer: "D" },
      },
    ],
  },
  A: {
    typeLabel: "調整サポート型",
    items: [
      {
        name: "スケジュール管理",
        text: "仕事や打ち合わせの予定を管理するお仕事。予定を組み合わせたり、段取りを考えたりする力を生かせます。",
        relevantAnswer: { question: "Q3", answer: "A" },
      },
      {
        name: "タスク・進捗管理",
        text: "やることや仕事の進み具合を確認するお仕事。何から始めるとスムーズに進むかを考える力が役立ちます。",
        relevantAnswer: { question: "Q2", answer: "C" },
      },
      {
        name: "予約の日程調整",
        text: "お客様や関係者の予定を合わせるお仕事。みんなが動きやすいように調整する力を生かせます。",
        relevantAnswer: { question: "Q1", answer: "D" },
      },
      {
        name: "セミナー運営",
        text: "セミナーの準備や当日の進行をサポートするお仕事。全体の流れを考える力が役立ちます。",
        relevantAnswer: { question: "Q4", answer: "B" },
      },
      {
        name: "出張・予約手配",
        text: "交通手段やホテルなどを調べて予約するお仕事。予定に合わせて準備する力を生かせます。",
        relevantAnswer: { question: "Q5", answer: "D" },
      },
      {
        name: "講座運営",
        text: "講座の日程や準備、受講生への案内をサポートするお仕事。周りの人が動きやすいように支える力が役立ちます。",
        relevantAnswer: { question: "Q3", answer: "B" },
      },
      {
        name: "SNS投稿スケジュール管理",
        text: "SNSに投稿する内容や日程を管理するお仕事。計画を立てて進める力を生かせます。",
        relevantAnswer: { question: "Q3", answer: "D" },
      },
      {
        name: "顧客の初期案内",
        text: "新しいお客様がスムーズにサービスを利用できるよう案内するお仕事。必要な準備や段取りを考える力が役立ちます。",
        relevantAnswer: { question: "Q1", answer: "A" },
      },
    ],
  },
  C: {
    typeLabel: "コミュニケーション型",
    items: [
      {
        name: "メール・チャット対応",
        text: "経営者や担当者に代わって、メールやメッセージに対応するお仕事。丁寧なやり取りができる力を生かせます。",
        relevantAnswer: { question: "Q2", answer: "D" },
      },
      {
        name: "カスタマーサポート",
        text: "お客様からの質問や困りごとに対応するお仕事。相手の話を聞き、安心感を届ける力が役立ちます。",
        relevantAnswer: { question: "Q1", answer: "A" },
      },
      {
        name: "コミュニティ運営",
        text: "メンバーへの案内や交流をサポートするお仕事。周りの人への気配りや、相手に寄り添う力を生かせます。",
        relevantAnswer: { question: "Q3", answer: "B" },
      },
      {
        name: "SNSのコメント・DM対応",
        text: "SNSに届いたコメントやメッセージに返信するお仕事。相手の気持ちを考えながら対応する力が役立ちます。",
        relevantAnswer: { question: "Q5", answer: "A" },
      },
      {
        name: "セミナー参加者対応",
        text: "セミナーに参加する方への案内や質問対応をするお仕事。相手が安心して参加できるように支える力を生かせます。",
        relevantAnswer: { question: "Q4", answer: "C" },
      },
      {
        name: "営業フォロー",
        text: "お客様への連絡など、営業活動をサポートするお仕事。相手の希望を聞き、丁寧にやり取りする力が役立ちます。",
        relevantAnswer: { question: "Q1", answer: "B" },
      },
      {
        name: "Zoomの発行・連絡",
        text: "オンラインでの打ち合わせに必要なURLを作成し、案内するお仕事。必要なことを分かりやすく伝える力を生かせます。",
        relevantAnswer: { question: "Q2", answer: "A" },
      },
    ],
  },
  P: {
    typeLabel: "先回り提案型",
    items: [
      {
        name: "リサーチ・比較資料作成",
        text: "必要な情報を調べ、比べやすいようにまとめるお仕事。相手が必要とする情報を考える力が役立ちます。",
        relevantAnswer: { question: "Q3", answer: "C" },
      },
      {
        name: "業務改善",
        text: "今の作業をもっとラクに進める方法を考えるお仕事。ちょっとした工夫やアイデアを生かせます。",
        relevantAnswer: { question: "Q1", answer: "B" },
      },
      {
        name: "マニュアル・テンプレート作成",
        text: "誰でも迷わず作業できるように、手順やひな形を作るお仕事。次に使う人のことを考える力が役立ちます。",
        relevantAnswer: { question: "Q4", answer: "D" },
      },
      {
        name: "AI活用",
        text: "ChatGPTなどを使って文章作成や情報整理をラクにするお仕事。新しい方法を試す力を生かせます。",
        relevantAnswer: { question: "Q4", answer: "A" },
      },
      {
        name: "レポート作成",
        text: "仕事の結果や必要な情報を分かりやすくまとめるお仕事。相手が知りたいことを考える力が役立ちます。",
        relevantAnswer: { question: "Q5", answer: "C" },
      },
      {
        name: "営業資料作成",
        text: "商品やサービスの魅力が伝わる資料を作るお仕事。相手の目線で考える力を生かせます。",
        relevantAnswer: { question: "Q2", answer: "A" },
      },
      {
        name: "コンテンツ企画",
        text: "SNSやブログなどで発信する内容を考えるお仕事。相手に喜ばれるアイデアを考える力が役立ちます。",
        relevantAnswer: { question: "Q2", answer: "C" },
      },
      {
        name: "経営者・担当者の業務整理",
        text: "経営者や担当者が抱えている仕事をまとめ、進めやすくするお仕事。一歩先のことを考える力を生かせます。",
        relevantAnswer: { question: "Q3", answer: "A" },
      },
    ],
  },
};
