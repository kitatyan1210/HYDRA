# HYDRA 統合試遊版

2026-12-31。Windows の HYDRA PLAY.cmd で起動。ローカル限定で http://127.0.0.1:8091/ を開く。以前の HYDRA WEB.cmd は Unity 単体版。両者のセーブは独立。

1. 「新規登録」で空白を含まない1〜12文字のパイロット名と試遊専用のパスワードを設定する。全角英数字は半角と同じ名前として扱う。パスワードは8〜128文字で、数字のみ、名前に似たもの、よく使われるものは使えない。迷ったら「パスワードを自動生成して表示」を押し、次回用に保管してから「登録して格納庫へ」を押す。
2. 格納庫で7部位を標準・重装から選ぶ。保存ボタンまたは出撃時に確定する。プレビューは既存の2D素材を使用。戦闘ではUnityの3D機体に装備値を渡す。
3. 地上進入を選ぶ。WASDで移動、Shiftでブースト、Vで近接攻撃、Qで射撃、Eで重撃、Mでミサイル、Gで防御。初期状態ではロック済み。F1で一時停止。撤退は画面下のボタンから行う。
4. 初勝利800、以後の勝利500、敗北100コイン。撤退は報酬なし。完全破損時は格納庫で無料修理が必要。戦闘中の再読み込みは同じ出撃の先頭から再開する。
5. 終了時はサーバーのウィンドウで Ctrl+C。PostgreSQL は再利用のため残る。停止する場合はプロジェクト直下の PowerShell で次を実行。

```powershell
& .local/node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe -D .local/pg stop
```

## 開発環境

新しいWindows x64環境では Node.js と Python 3.12 を用意し、npm ci と python -m pip install -r backend/requirements.txt を実行。初回起動で PostgreSQL 17.12 のバイナリを npm から取得する。データと鍵は .local に保存される。削除や共有を避ける。既存のDBを使う場合は POSTGRES_HOST、POSTGRES_PORT、POSTGRES_USER、POSTGRES_PASSWORD、POSTGRES_DB を設定する。起動時にマイグレーションを適用するため試遊専用DBを使う。

React の入口は src/main.tsx と src/Play.tsx。旧画面群は保持。Django の backend/game/loop.py が認証、装備、出撃ID、報酬を処理する。UnityHydra/Assets/Plugins/Hydra.jslib と Front.cs が結果を親画面へ返す。Unity 変更時は UnityHydra/Tools/BuildWeb.ps1 で再ビルドする。

## 動作確認

Windows と Edge で `npm run test:play` を実行すると、ビルド後に一時テストDBで登録、装備、ログイン、Unity実戦、帰還、再ログインまでを検証する。通常のセーブデータは使わない。`python play.py test game` で入力エラー、報酬の再送、損傷と修理などのAPIをテストできる。

## 制約

外部認証、複数任務、素材消費を伴う修理、サーバーによる戦闘シミュレーションは未実装。結果はクライアント申告のため公開・課金には使用しない。セーブはこのPCのDBに限る。旧Unity単体版の通貨を取り込まない。
