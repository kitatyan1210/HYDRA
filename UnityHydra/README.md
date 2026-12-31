# H.Y.D.R.A | BAY 07

移行元は Three.js 版 fc03b2b。旧版は Git 履歴に保管。レビュー対象はWindowsの1対1ローカル戦。01〜08の世界観、装備、戦闘仕様を維持し、03・07・08の技術選定と実装順は今回の責任者指示に基づきWindowsネイティブ優先へ変更した。

## Unity 版の確認

[画面一覧・試遊データ・オンライン未接続の範囲](FRONTEND.md) に現状を記載。以下の旧検証版に関する記述は移行前の記録です。

**起動ファイルは [Windows/HYDRA.exe](Windows/HYDRA.exe)**。旧検証版の Build/HYDRA.exe は描画が異なる。

[Bay 07 の変更前後と撮影条件](Review/Bay07.md) に地上戦、空中戦、機体接写、追従視点を収録。Unity Hub でこのフォルダを開き、Assets/Bay07.unity を再生する。ゲーム中は F1 で一時停止、Enter で再出撃。

## 旧 Windows 検証版（raylib）

Windows検証版ZIPを展開し、同梱ファイルを移動せず HYDRA.exe を起動。Windows x64、.NET Framework 4.x、OpenGL 3.3対応ドライバ、1920×1080推奨。無署名。ブラウザ、Unity、ネット接続は不要。起動直後に10分の迎撃任務が始まる。HPが尽きる前にORE-EATERを倒す。赤い射線から横移動で離れ、警告が消える直前に回避する。連射すると100°Cで停止、54°C未満で復帰。推力枯渇後は45%まで再充電が必要。

| キー | 操作 |
|---|---|
| WASD・J・R/F | 移動・ジャンプ・上昇/降下 |
| 左Shift・Space・G | ブースト・回避・防御 |
| 左/右クリック、Q/E | 機関砲/重砲 |
| M・V | 誘導ミサイル・近接 |
| C・マウス | 自動追尾と自由照準を切替、自由時に視線を操作 |
| F1、1〜7、Enter | 一時停止、各部位の標準/重装を切替、設定を適用して再出撃 |
| Esc | 終了 |

数字は頭、胸、右腕、左腕、右脚、左脚、エンジンの順。装備変更はメニュー中または戦闘終了後。Enterは戦闘中にもリスタートする。進行は保存しない。

## Unity版の導入

Unity 6000.0.85f2 で Bay07 の再生とゲーム画面の表示を確認済み。Windows x64 通常版は Windows/HYDRA.exe から起動できる。HYDRA_Data などの同梱ファイルは同じ場所に置く。検証版は同じ Battle.cs、Presentation.cs、District.bytes を使い、Tools/Preview.cs と Ray.cs が raylib 5.5 で描画と入力を担当する。Unity版の製品ビルドは Windows/HYDRA.exe に分離。

1. [公式の導入手順](https://docs.unity.com/en-us/engine/6000.0/manual/get-started/install-and-upgrade/getting-started-installing-unity) に従いUnity Hubを導入する。[ライセンス管理](https://docs.unity.com/en-us/hub/manage-license)で本人の利用条件に合うライセンスを有効化する。課金契約は未実施。
2. Hubまたは[公式アーカイブ](https://unity.com/releases/editor/archive)からUnity 6000.0.85f2を導入。Windows x64 Monoでビルドする。IL2CPPへ移す際はWindows Build Support (IL2CPP)、Visual StudioのC++デスクトップ開発とWindows SDKも用意する。現構成では別途dotnet CLIは不要。
3. Hubで Assets、Packages、ProjectSettings があるフォルダを追加。初回はオンラインでURP 17.0.4、Input System 1.11.2、Cinemachine 3.1.3を復元。入力の有効化を求められたら許可し再起動。HYDRA → Prepare Bay 07 でパイプラインを作成し、必要に応じて再起動。PlayerのActive Input HandlingがBothまたはInput Systemであることを確認。
4. Assets/Bay07.unityを開きPlay。実行時に戦場を生成する。F2で影を切替。HYDRA → Build Windows x64 で出力。ログにエラーが出た場合はUnityでの受入前に解消する。検証版の数値はUnity版に転用しない。
5. ライセンス有効化済みのEditorで初期設定後に一括ビルドする場合は次を実行。

```powershell
& "C:\Program Files\Unity\Hub\Editor\6000.0.85f2\Editor\Unity.exe" -batchmode -quit -projectPath "$pwd" -executeMethod SliceBuild.Build -logFile "$pwd\Build.log"
```

## 技術移行と受入状況

| 対象 | 状態 |
|---|---|
| FR-02、04 | 初期装備を戦闘単位で付与。7スロットに標準/重装の係数、装甲色、スケール、重量、部位耐久を反映。独立した14種類の専用造形、永続付与、所持品、ランク検査は未実装 |
| FR-17 | src/combat.js、tactics.js、flight.js、city.jsの操作を共通C#へ再構成。移動、上昇、回避、4武器、遮蔽、屋上、ビル崩壊、ロック、過熱、シールド、部位破壊、敵の追跡・射線予告・突進。数値は暫定。敵は1体で標的切替、衝撃波、従来の全反撃処理は未移植 |
| FR-19 | Unity 版で敵追従照準、7部位の損傷、方位、速度、高度、HP、熱、推力、装填、レーダー、警告を表示 |
| FR-20 | 勝敗、戦闘内損傷と機能停止。修理・報酬・DB更新は未実装 |
| 03、05、07 | ローカル戦のみ。旧セーブにアクセスしない。サーバー権威、協力、PvP、認証、経済、製造、セーブ移行、切断代行は今後の工程 |
| 画質と操作 | Unity用Controls、Instruments、Sortieを分割。URP用HLSLと手続き的な関節駆動を使用。Shader Graph、Animator、音響、スマホ操作と各OSの実機検証は未完了 |

## 造形と課題

Python 3.11、bpy 4.3.0、NumPy 1.26、Pillow で再生成可能。Tools/Bake.py は Tools/Foundry.py と Tools/Finish.py を実行して District.bytes と Tools/Source/Bay07.blend を出力する。Tools/Surface.py は 1024 × 1024 の線形 RGBA データ Weather.bytes を生成する。各チャンネルは順に岩の高さ、亀裂、粒状の汚れ、塗膜の傷を保持する。再生成すると同名のファイルを上書きするため、手作業で編集する場合は別名で保存する。

制作元はHYDRA既存のBlender製district-seven.glbと湾岸背景。Tools/SourceにGLBを収録。Tools/Bake.pyがBlender 4.3のbpyで外装を読み、フレーム、下顎、爪、胸甲、舗装、塔、瓦礫などを加え、位置・法線・頂点色をAssets/Resources/District.bytesへ保存。共通モデルを両レンダラーで利用。Tools/Models.pyがレビュー用の静止GLBを出力。ボーンやアニメーションクリップは含まない。

コンセプトに合わせた低い視点、青灰色の積層装甲、巨大な敵、冷色と橙の対比を確認。初回は自機が大きく切れたため高度に応じてカメラの高さを変更し、建物際では視点を横にずらす。胸部発光や車両、窓の明度も調整した。試験画像では硬い関節、反復する窓、地面の単純な影が残る。映画的な最終品質の受入は保留。

| 追加素材案 | 必要工程 |
|---|---|
| Assets/Art/AEGIS01.fbx | 交換ソケットと銃口、足裏IK、膝、腰、指のリグ、Animator用の歩行・反動・ガード・撃破、干渉確認 |
| Assets/Art/OreEater.fbx | スカルプト、リトポロジー、指と顎のウェイト調整、筋肉変形、破断面、LOD。現状は分割面に継ぎ目が出る |
| Assets/Art/Surface/ | 2K〜4Kの専用UV、塗装剥離、AO、法線、金属度、粗さ、亀裂発光のベイク。現状は頂点色とシェーダーで近似 |
| Assets/Art/Bay/ | 崩落フロア、破損車両、HDRI、路面反射、煙と爆炎の透過アトラス、空間音響。両描画系で効果の差が残る |

## 検証の再現

- Review/Ground.png、Warning.png、Air.pngはWindows検証版の実レンダリング。テストモードではウィンドウを非表示にし、入力を自動化して撮影。標準装備で横移動・上昇・射撃・シールド・回避。無敵化やHP補充なし。通常時60FPS上限、測定時90FPS上限。画面提示、遅延、実際の手動操作の検査は別途必要。
- レビューZIPでは Build/HYDRA.exe bench で65秒計測。結果はBuild/timing.txt。シミュレーションは1フレーム最大50msのため実時間と差が出る。ハードウェアはRTX 3050搭載機、GPU使用率は未測定。
- [raylib 5.5](https://github.com/raysan5/raylib/releases/tag/5.5) の公式Windows x64 MinGW配布DLLを使用。zlib/libpngライセンス原文はTools/Raylib-LICENSE.txt。再構築時はDLLをToolsに置き、Tools/BuildPreview.ps1のコマンドを実行。Unityパッケージは同梱していない。
- Python 3.11仮想環境にbpy==4.3.0とnumpy==1.26.4を導入し、python Tools/Bake.py、python Tools/Models.pyで素材を再生成できる。
- 共通処理の試験は次の通り。全24項目はReview/Tests.txtを参照。

```powershell
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /out:Check.exe Tools\Tests.cs Assets\Scripts\Battle.cs Assets\Scripts\Presentation.cs
.\Check.exe
```

