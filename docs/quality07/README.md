# 湾岸第七区　描画更新の検証手順

## ローカル起動

このPCではリポジトリ直下から下記を実行し、ブラウザで http://127.0.0.1:8092/ を開く。終了は Ctrl+C。通常の HYDRA PLAY.cmd が使う dist と UnityHydra/Web は置換しない。両方の起動方法が同じローカルDBとブラウザCookieを使うため、検証には別ブラウザプロファイルと試験専用アカウントを推奨する。実際の出撃は戦績に残る。

    powershell -ExecutionPolicy Bypass -File UnityHydra/Tools/PlayReview.ps1

格納庫ではドラッグで回転、ホイールで拡大。戦闘は Shift で加速、WASD で移動、R/F で昇降、V で近接。F2 は影の切替。

## ビルドの分離

Unity の Editor 本体は Hub の標準パスを使用する。元の ProjectVersion.txt は 6000.0.85f2。Stage.ps1 は存在しない作業先に Assets、Packages、ProjectSettings のコピーを作る。出力先を省略すると TEMP に一意の名前を作る。作業先に build.log と実際に解決された Packages/packages-lock.json が残る。

    powershell -ExecutionPolicy Bypass -File UnityHydra/Tools/Stage.ps1 Windows
    powershell -ExecutionPolicy Bypass -File UnityHydra/Tools/Stage.ps1 WebGL

- Windows は 6000.0.85f2、URP 17.0.4、Input System 1.11.2、Cinemachine 3.1.3、Mono x64。出力は Windows/HYDRA.exe。
- WebGL は従来の別環境 6000.7.1f1 と Web Build Support、URP 17.7.0、Input System と Cinemachine 6.7.0。変換対象はビルド用コピーだけ。出力は Web。両ターゲットともビルド用コピーでは未使用の Editor AI パッケージを除外する。元の Editor に WebGL モジュールを追加し同一版で再検証するまでバージョンは統一しない。
- 新しい作業環境では依存関係を導入し、テスト用に初期化済みのローカルDBを使用する。空の .local/quality07/release に Web フォルダをコピーし、npm run build -- --outDir .local/quality07/release/dist でクライアントを作る。既に成果物がある場所には上書きしない。
- Windows の計測は新規ビルドで HYDRA.exe -hydraReview -screen-fullscreen 0 -screen-width 1920 -screen-height 1080 を実行する。空中は -air を追加。通常操作が有効で自動操縦は行わない。装備ビット5の一時パイロットを使用し、12秒後に終了。Review に画像と平均更新回数が残る。再測定前に同名の画像を退避し、ウィンドウを表示したまま測定する。これは表示フレームの厳密な GPU 計測ではない。

## モデル制作

原本は Tools/Source/Bay07.blend。Bake.py は Foundry.py と Finish.py を含む既存工程で原本や District.bytes を書き出すため、元の作業場所では実行しない。既存環境の bpy 4.3.0 と NumPy を使用する。以下は UnityHydra 内で未使用の出力名を指定する例。

    & "$env:TEMP/hydraBpy/Scripts/python.exe" Tools/RigBake.py ../.local/art-r2
    & "$env:TEMP/hydraBpy/Scripts/python.exe" Tools/RigMotion.py ../.local/art-r2/BayRig.blend ../.local/art-r2/MotionStudy.blend
    python Tools/CheckRig.py

RigBake は材質と UV を持つ編集用中間ファイル、二つの GLB、遠景用 Range.bytes を作る。CheckRig は配備したファイルの接続名、頂点属性、三角形数、テクスチャ参照を照合する。編集は機体を分離配置した MotionStudy.blend で行う。30 fps のタイムラインで 1、31、61、91、121 フレームから歩行、飛行、着地、攻撃、被弾の動作案を確認できる。敵には接地歩行、顎と鉤爪の攻撃、被弾の動作案を付けた。これらのキーは GLB と Unity には未転送。

装備ビット 0〜6 は head、chest、rightArm、leftArm、rightLeg、leftLeg、engine。各 Mount の kit_bit が対応する。左右の Mantle は同側の腕、Thigh は脚と同時交換。Blender の (x,y,z) を Unity の (x,z,y) に対応させ、既存メッシュは共通原点のまま親関節と子の逆オフセットで回転させる。交換品は同じ原点、単位、名称で重ね、全身の干渉を確認する。重装は現在色と寸法の変化で、交換用の独立した造形が必要。

Unity は District.bytes と Armor.shader を使用し、遠距離の敵だけ Range.bytes を使う。距離43超で切り替え、36未満で復帰。React は public/assembly/aegis-rig.glb を使用する。GLB は頂点色と生成した粗さ・金属度マップを使用する。自動 UV の島間隔、法線の継ぎ目、装甲断面、摩耗と泥の手描き、頭部や手指の可動、脚の接地補正、敵の岩盤割れと筋繊維、遠景でのシルエットを接写で再審査する必要がある。

追加素材を委託する場合は AEGIS の標準・重装7部位と破断面、ORE の口腔、四肢、露出核を別オブジェクトで受領する。推奨納品物は高密度原型、低密度メッシュ、重複のない UV、4K の Base Color、接空間 Normal、AO・Roughness・Metallic、発光マスク、アニメーション付き FBX と編集可能な blend。商用ゲームへの組み込み、改変、WebGL 配信の許諾とクレジット要件を確認し、契約書と原作者・由来・版を素材台帳に保存する。第三者素材は今回未導入。

## サーバー権威化の設計

現在の finish はクライアント申告に依存する。公開・課金には使用しない。

1. launch 時にサーバーが所有者、装備、機体補正、地形シード、戦闘ルール版を固定し、進行中の出撃を一意にする。
2. クライアントから送れる情報を連番付き操縦入力に限定する。サーバー側で本人、順序、入力範囲、時間窓を検証し、固定刻みで移動、衝突、弾数、被弾、部位破壊、終了条件を更新する。Unity は予測表示と確定状態との差分補正を担う。
3. 勝敗と破損マスクはサーバーが生成する。報酬台帳の flight_id に一意制約を設け、出撃行と残高行を同じトランザクションでロックして確定する。再送には確定済み結果を返す。切断時は猶予時間を設け、再接続時に最後の確定入力番号と状態を送る。
4. 同じ入力列を現行 Battle とサーバー実装に与えて差異を記録する。遅延、重複、順序逆転、切断、同時撤退、二重精算、権限分離、負荷試験を通した後に限り、別の検証環境で段階的に切り替える。
