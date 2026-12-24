# H.Y.D.R.A 画像素材パック v1.0

公開中の H.Y.D.R.A Hangar Prototype（格納庫・機体構成・出撃・製造ライン・素材抽選・整備/強化・保管庫・戦術図鑑・取引所）を確認し、画面で使われている機体名・装備名・素材名・怪獣名に合わせて制作したオリジナルの静止画像素材集。

## 1. 導入方法
1. ZIPを展開する。
2. ゲーム側の既存フォルダを確認して、`public/assets/` をプロジェクト内の対応するフォルダに配置する。既存ファイルの上書きは事前に確認する。
3. `asset_manifest.json` と本READMEをAIエージェントに読ませ、各画面の表示を変更する。
4. GitHub Pages の公開URLで画像が表示されることを確認する。
5. `source_art/` は原画・素材再分割用の資料なので、公開用ビルドに入れる必要はない。

**注意：** GitHub Pages の公開先が `/HYDRA/` の場合、`/assets/...` のようなドメイン直下の絶対パスは404になることがある。Viteを使用しているなら、たとえば `import.meta.env.BASE_URL + 'assets/backgrounds/hangar_background.webp'` のようにプロジェクトのbase設定を利用する。実際の構成はリポジトリで確認する。

## 2. 最優先の画面改善
| 画面 | 使う素材 | 推奨の配置 |
|---|---|---|
| 格納庫 | backgrounds/hangar_background.webp、robots/aegis01_full.png | 背景を広く表示。機体を中央に大きく置き、ステータスと操作を半透明HUDとして重ねる |
| 機体構成 | robots/aegis01_full.png、blueprints/aegis01_blueprint.png、parts/ 以下 | 機体は中央、スロットに部品サムネイル、選択パーツを右側で拡大 |
| 出撃 | backgrounds/dust_basin.webp、missions/ 以下 | DUST BASINを現在地域の画像に、4つのモードカードに対応する画像を使用 |
| 製造ライン | backgrounds/fabrication_background.webp、parts/、props/unknown_schematic.png | 工場背景、製造ジョブとレシピにパーツサムネイル |
| 素材抽選 | backgrounds/supply_depot.webp、props/supply_crate.png、materials/、currency/ | 補給コンテナを大きく表示し、獲得素材カードと通貨に個別画像を使用 |
| 整備・強化 | backgrounds/maintenance_deck.webp、parts/、materials/ | 選択パーツの大きな画像、消費素材・状態・レベルを重ねる |
| 保管庫・取引所 | parts/、materials/、currency/ | リストの抽象記号を個体・素材サムネイルに変更 |
| 戦術図鑑 | monsters/、blueprints/、parts/、materials/ | 怪獣の姿、三面参考図、パーツ・素材詳細。未発見個体はunknown_signal |
| 戦闘/訓練 | backgrounds/battle_plains.webp、battle_city.webp、dust_basin.webp、training_zone.webp、props/training_target.png | 任務選択・ロード画面・2Dプレビュー向け。実際の3D戦闘空間は別制作 |

図鑑、ランク、通貨、装備レアリティなどの文字やバッジを画像に焼き込まず、実際のゲームデータをUIに表示する。

## 3. パーツ対応表
全パーツ画像は背景透過PNG。既存サイトに実際に表示される名前に合わせている。
| 表示名 | public/assets/からの相対パス |
|---|---|
| Aegis Crown | parts/head/aegis_crown.png |
| Bastion Core | parts/chest/bastion_core.png |
| Ion Fist Mk.II | parts/right_arm/ion_fist_mk2.png |
| Valkyrie Guard | parts/left_arm/valkyrie_guard.png |
| Strider R | parts/right_leg/strider_r.png |
| Strider L | parts/left_leg/strider_l.png |
| Helios Reactor | parts/engine/helios_reactor.png |
| Vanguard Plating Mk.I（Vanguard Plating） | parts/chest/vanguard_plating_mk1.png |
| Ion Fist Mk.III | parts/right_arm/ion_fist_mk3.png |
| Helios Reactor / B | parts/engine/helios_reactor_b.png |
| 汎用関節（追加提案） | parts/common/articulated_joint.png |

左・右は機体自身の左右。カード用のサムネイルなので全身画像と同じ座標・拡大率には揃えていない。

## 4. 素材・通貨対応表
| 表示名 | public/assets/からの相対パス |
|---|---|
| 鉄材 | materials/iron_ingot.png |
| 銅線 | materials/copper_wire.png |
| 強化ボルト | materials/reinforced_bolt.png |
| チタン装甲片 | materials/titanium_armor_fragment.png |
| 高密度結晶 | materials/high_density_crystal.png |
| 怪獣性特殊物質 | materials/monster_matter.png |
| コイン | currency/coin.png |
| 不思議な石 | currency/mysterious_stone.png |

## 5. 怪獣・モード・特殊素材
| 名称 | public/assets/からの相対パス |
|---|---|
| ORE-EATER / TYPE-01 | monsters/ore_eater_type01.png |
| THERMAL PREDATOR / TYPE-02 | monsters/thermal_predator_type02.png |
| UNKNOWN SIGNAL | monsters/unknown_signal.png |
| ORE-EATER 三面コンセプト | blueprints/ore_eater_blueprint.png |
| THERMAL PREDATOR 三面コンセプト | blueprints/thermal_predator_blueprint.png |
| AEGIS-01 三面コンセプト | blueprints/aegis01_blueprint.png |
| 模擬戦闘 | missions/training.webp |
| ストーリー・平原迎撃 | missions/story.webp |
| 最大4人協力 | missions/coop.webp |
| PvP | missions/pvp.webp |
| 補給ボックス | props/supply_crate.png |
| トレーニングターゲット | props/training_target.png |
| 未発見レシピ | props/unknown_schematic.png |

## 6. 画像仕様・留意点
- WebP：背景・任務カード用。全画面向け主要背景は約1672×941、4分割素材は約834×468。小〜中型カードとスマホ向け。原画像はsource_artに収録。
- PNG：背景透過の全身機体、パーツ、怪獣、素材、通貨、オブジェクト。カード用はそれぞれ独立ファイルに分割済み。設計図は背景付きPNG。
- 全素材は静止2Dイラスト。GLB、FBX、Blenderデータ、UV、骨格、アニメーション、当たり判定、切替可能な3Dメッシュ、ゲームコードは含まない。
- 三面図はオリジナル外観のモデリング参考で、厳密なCAD図面・設計仕様ではない。AEGIS-01に記載された全高や重量はコンセプト案であり、ゲームの確定ステータスとして扱わない。
- 画像の発光色・塗装色は初期デザイン。リアルタイム着色や交換は3Dモデルのマテリアルや別スプライトを制作して実装。各部品アイコンをそのまま連結すると全身の形に完全一致するわけではない。
- 模擬戦闘背景にはターゲットが描かれている。3Dターゲットを別途設置する場合は背景画像をロード画面用にして、実際の訓練場は別の空間として作る。
- 管理・ランキング・フレンド・設定等は既存の文字・UIアイコンで機能を保ち、背景やアートを過剰に追加しない方針。
- 既存プロジェクトのソース・公開ページは一切変更していない。

## 7. AIエージェントに渡す指示例
「現在のH.Y.D.R.Aのリポジトリを確認し、この素材パックのREADMEとasset_manifest.jsonに沿って画像を表示してほしい。格納庫を大きな背景＋中央の機体に変更し、機体構成・出撃・素材抽選・製造・図鑑・取引所等に対応する画像を適用したい。既存機能を壊さず、GitHub Pagesのbaseパスを確認してから、変更予定ファイルと差分を提示して。まずは静止画像のUI改善とし、3Dモデル・アニメーションは別工程。素材の勝手な追加生成、不要なファイル作成や変更はしないこと。」
