# IMPLEMENTATION_LOG.md

2026-12-31

- 21画面の JSX の style 構文を修正。src/Play.tsx と src/play.css に登録・装備・出撃・結果画面を実装した。
- backend/game に Bay、Flight、マイグレーション、セッション認証・装備・出撃・精算APIとテストを追加した。
- UnityHydra の Front.cs、Hangar.cs、Hydra.jslib、Browser.html を変更。WebGL を再ビルドした。
- play.py と HYDRA PLAY.cmd でローカル PostgreSQL と Django を起動する。既存の HYDRA WEB.cmd は維持した。
- .gitignore でローカルDB、鍵、Pythonキャッシュを除外。既存差分との混在を避けるためコミットは作成していない。
