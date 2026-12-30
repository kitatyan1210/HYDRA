# H.Y.D.R.A 戦闘素材と導入仕様

## 現在の構成

戦闘の基準画は `参考資料/コンセプト画像.png`。低い追従視点、雨の廃都市、青灰色の装甲、寒色の噴射、怪獣の発光する亀裂、橙色の警告を軸にする。機体設計の照合には既存の aegis01_blueprint.png と aegis01_full.png、敵には ore_eater_blueprint.png を使用する。参考画像そのものはゲーム素材に組み込まない。

既存の画像は正面や特定方向の形状と色を示す。背面の構造、関節の回転軸、干渉範囲、UV、頂点ウェイト、裏側の法線、部位別の衝突形状は含まれていない。湾岸第七区のAEGISとORE-EATERは部分GLBとThree.jsの既存フレームを組み合わせ、関節の回転とエフェクトはコードで制御する。怪獣の体表は読込時に7本の骨へバインドする。専用のアニメーション付き全身リグは未収録。

| 実装済み素材 | 用途 |
| --- | --- |
| public/models/district-seven.glb、district-local.js | 湾岸の標準装甲、怪獣の全身体表2段階、巡回車両。[制作方法と検証画像](graphics/README.md) |
| public/models/vesper.glb | 新規設計の敵支援機。左右のローターは Port / Starboard。HTTP配信時にGLTFLoaderで読み込む |
| public/models/vesper-local.js | 同一GLBをローカル起動用にBase64で保持 |
| public/vendor/gltf.min.js | Three.js r160のGLTFLoaderを同梱Three.jsに接続。ライセンスは three-LICENSE.txt |
| public/flight-textures.js、public/city-sky.js | 自作戦闘用の圧縮WebP。装甲、地面、採掘場と湾岸の背景 |
| public/assembly/ | 格納庫・パーツ比較用の透過WebP。標準型と重装型それぞれ7部位 |

## 本制作で必要な素材

表のファイルは制作推奨仕様。未制作のファイルを起動時に要求しない。1単位を1 m、上を+Yとし、AEGISはローカル−Zを正面にする。原点は接地中心。接続部のスケールは1で統一する。

| 推奨保存先と名前 | 形式と推奨解像度 | 用途・デザイン | リグ・アニメーション |
| --- | --- | --- | --- |
| public/models/aegis01.glb | GLB、LOD 0/1/2 で約80k/35k/10k三角形 | 身長約6 m。角を落とした青灰色の鋼板、段差、橙の注意線、背中の双発ノズル | Root、Pelvis、Spine、Head、左右肩・肘・手・股・膝・足首、背部噴射軸。Idle、Run、Strafe、Jump、Hover、Dash、Land、Fire、Guard、Strike、Stagger |
| public/models/parts/{slot}-{variant}.glb | GLB、各2k～15k三角形 | head、chest、rightArm、leftArm、rightLeg、leftLeg、engine。standardとheavyで端子を共有 | 胴体側ソケットと同名の固定点。Muzzle、MissileRail、Exhaust、ShieldEmitterを含め、基体のジョイントで駆動 |
| public/models/ore-eater.glb | GLB、LOD別120k/45k/12k三角形 | 岩板が重なる巨体、青く光る顎と弱点。胸の基準点は地上16.8 m | 体幹・顎・指・膝・尾・可動胸甲とCore。追跡、横歩き、溜め、突進、地面打撃、装甲破壊、撃破 |
| public/textures/aegis/{basecolor,normal,orm,emissive}.ktx2 | KTX2 各2048²、モバイル1024² | 装甲の塗装剥離、焼け、ボルト、排熱口。発光を分離 | 不要 |
| public/textures/ore-eater/{basecolor,normal,orm,emissive}.ktx2 | KTX2 各4096²、モバイル2048² | 玄武岩と亀裂、装甲破壊時の発光マスク | 不要 |
| public/models/city-block.glb | GLB、外壁アトラス2048² | 外壁・非常階段・路面・崩落後の瓦礫。現行の区画寸法に収める | 建物単位で Intact、Collapse、Rubble。衝突形状は別ノード |
| public/textures/fx/impact.ktx2 | KTX2 2048²、8×8コマ | 砂煙・爆炎・火花を独立した透過スプライトへ | 不要 |
| public/audio/{thruster,servo,cannon,shield-break,collapse}.ogg | Ogg Vorbis 48 kHz モノラル | 方向定位可能な専用効果音。噴射と駆動音はループ | 不要 |

BaseColor・EmissiveはsRGB、法線とORMは線形。ORMのR/G/Bは遮蔽・粗さ・金属度。現状はWebP圧縮で、KTX2のデコーダは未導入。音響はWeb Audioで生成する警報や射撃音。録音した専用音源、BGM、ボイスは未搭載。

## VESPERの再生成

ゲームの実行にはNode.js不要。素材を変更するときだけNode.js 22以降と three@0.160.0、esbuild を開発環境に用意し、プロジェクト直下で `node assets-src/build-vesper.mjs` を実行する。GLB、ローカル用JS、ローダーを同時更新する。HTTP配信とファイル直開きでローター、照準位置、遮蔽物との関係を確認する。

