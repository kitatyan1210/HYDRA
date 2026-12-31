# H.Y.D.R.A | BAY 07

## 統合試遊版

Windows で [HYDRA PLAY.cmd](HYDRA%20PLAY.cmd) を起動。初回は「新規登録」から始める。装備・戦績・通貨はこのPCのPostgreSQLに保存される。[起動手順と制約](PLAY.md)

## Unity 単体版をブラウザで遊ぶ

Windows で「HYDRA WEB.cmd」をダブルクリック。Unity Editor は不要です。ローカルの Python 3 で Web 版を配信し、この PC の既定ブラウザで開きます。標準のアドレスは http://127.0.0.1:8077/ です。再起動後はもう一度同じファイルを開きます。

1. 初回は「はじめる」でパイロット名とエンブレムを登録。格納庫の「機体構成」で 7 部位の試着・装着ができます。
2. 「出撃準備」でストーリーかトレーニングを選択。地上進入、空中降下、近距離強襲の 3 任務は順番に解放されます。訓練は自由に選択できます。
3. 戦闘中は F1 で一時停止し、H で格納庫に戻ります。Enter で再出撃。最後に出撃した装備とルートは同じブラウザの同じアドレスに保存されます。

[全画面とローカル試遊の範囲](UnityHydra/FRONTEND.md) を参照してください。詳しい操作は [Unity 版の説明](UnityHydra/README.md) を参照してください。Web 版を再生成するときは Unity 6000.7.1f1 と Web Build Support のある環境で UnityHydra/Tools/BuildWeb.ps1 を実行します。作業コピーには別の Unity バージョンを使用します。

## Unity で開発する

現在の開発対象は Windows 向けの [Unity 版](UnityHydra/README.md) です。Unity Hub で `UnityHydra` を開き、Unity 6000.0.85f2 で `Assets/Bay07.unity` を再生します。初回は HYDRA → Prepare Bay 07 を実行してください。

企画書・設計書（01〜08）には旧ブラウザ版の記述が残っています。旧版のソース、素材、テスト、開発ステータスは Git コミット `fc03b2b` にあります。

## 開発資料

[企画・設計・開発記録の一覧](docs/README.md) ・ [描画更新版の起動と制作手順](docs/quality07/README.md) ・ [開発報告](MORNING_REPORT.md) ・ [試験結果](TEST_RESULTS.md)
