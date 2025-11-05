# rocket2obs-gas - Rocket2Obsidian Sync

Google Driveから取得したファイルをWebDAV経由でObsidianに同期し、デイリーノートを更新するGoogle Apps Script (GAS) プロジェクトです。

## 🎯 概要

このプロジェクトは、元のGoogle Cloud Functions版 `rocket2obsidian` をGoogle Apps Scriptで完全に再現したものです。GAS版を使用することで、**月額 $3-8 のコストを $0 に削減**できます。

## 📁 プロジェクト構成

```
rocket2obs-gas-pub/
├── Code.gs              # メインのGASスクリプト
├── README.md            # このファイル
└── TROUBLESHOOTING.md   # トラブルシューティングガイド
```

## ✨ 主な機能

- **Google Drive API連携**: Rocketbookファイルを自動取得（ファイル名から日付を抽出）
- **WebDAV統合**: WebDAV経由でObsidianファイルを直接同期
- **複数Drive対応**: 最大5つのGoogle Driveで同時処理
- **画像ファイル処理**: JPG/JPEG/PNG/WebPファイルをAVIF形式で保存（GAS版では変換をスキップ）
- **DOCXファイル処理**: Google Docsからテキスト抽出、またはDOCXファイルをMarkdownに変換（GAS版では制限あり）
- **PDFファイル処理**: PDFファイルをMarkdownに変換して同期
- **デイリーノート更新**: 日付別のデイリーノート自動更新（セクション置換機能）
- **重複チェック**: 既存の内部リンクをチェックして重複を防止
- **ファイル名変換**: Rocketbook形式（TEST_YYYY-MM-DD_HH.MM.SS）を標準形式（TEST_YYMMDD-HHMMSS）に変換
- **エラーハンドリング**: 堅牢なエラー処理とログ出力
- **自動実行**: 時間ベースのトリガーで自動実行（2時間おき）

## 🚀 セットアップ手順

### 1. Google Apps Scriptプロジェクトの作成

1. [Google Apps Script](https://script.google.com/) にアクセス
2. 「新しいプロジェクト」をクリック
3. プロジェクト名を `rocket2obs-gas` に変更

### 2. スクリプトの配置

1. `Code.gs` ファイルの内容を削除
2. このリポジトリの `Code.gs` の内容をコピー&ペースト

### 3. Google Drive APIの有効化

1. スクリプトエディタで「サービス」をクリック
2. 「サービスを追加」をクリック
3. 「Google Drive API」を検索して追加

### 4. 設定の変更

`Code.gs`の冒頭で以下を設定（定数として直接定義）：

```javascript
// 共通設定
const TIMEZONE = 'Asia/Tokyo';
const PAGE_SIZE = 100;
const SYNC_DAYS_BACK = 1; // 本日のみ処理する場合は1、昨日を含める場合は2

// Drive 1 設定（必須）
const DRIVE_FOLDER_ID = 'YOUR_DRIVE_FOLDER_ID';
const VAULT_NAME = 'your-obsidian-vault/';
const ROCKET_BOOK_DIR = '🔒️Private/🚀RocketBook/';
const DAILY_NOTE_SECTION_HEADER = '### 🚀手書きノート（Rocket Book）';
const WEBDAV_BASE_URL = 'https://your-webdav-server.com/dav/';
const WEBDAV_USERNAME = 'your-username';
const WEBDAV_PASSWORD = 'your-password';
const DAILY_NOTE_REL_DIR = '🔒️Private/📅Daily Note/';
const DAILY_NOTE_FILENAME_TEMPLATE = '📅{YYYY}-{MM}-{DD}({WD_JA}).md';

// Drive 2-5 設定（オプション）
// 同様に設定2〜5を定義
```

### 5. 初回テスト実行

1. スクリプトエディタで `testConfig()` 関数を実行
2. 設定が正しく読み込まれることを確認
3. `testWebDAVConnection()` 関数を実行してWebDAV接続をテスト
4. `runManualSync()` 関数を実行して手動同期をテスト

### 6. 自動実行の設定

1. スクリプトエディタで「トリガー」をクリック
2. 「トリガーを追加」をクリック
3. 以下の設定を行う：
   - **実行する関数**: `syncRocketToObsidian`
   - **イベントソース**: `時間主導型`
   - **時間ベースのトリガーのタイプ**: `時間タイマー`
   - **時間間隔**: `2時間おき`

## 📝 出力形式

デイリーノートは以下の形式で更新されます：

**ファイル名:** `📅2024-01-15(月).md`

**内容:**
```markdown
# 2024年01月15日(月)

## Inbox Imports
- [[2024-01-15_meeting_notes.avif]]
- [[2024-01-15_project_doc.pdf]]
- [[2024-01-15_ideas.docx]]
```

## 🔧 カスタマイズ

### ファイル名テンプレートの変更

`DAILY_NOTE_FILENAME_TEMPLATE` プロパティでファイル名をカスタマイズできます：

```javascript
// 例: 2024-01-15-daily.md
DAILY_NOTE_FILENAME_TEMPLATE: "{YYYY}-{MM}-{DD}-daily.md"

// 例: 2024年1月15日_月曜日.md
DAILY_NOTE_FILENAME_TEMPLATE: "{YYYY}年{MM}月{DD}日_{WD_JA}曜日.md"
```

### セクションヘッダーの変更

`DAILY_NOTE_SECTION_HEADER` でセクションヘッダーを変更：

```javascript
// 例: ## 📥 インポート
DAILY_NOTE_SECTION_HEADER: "## 📥 インポート"

// 例: ## 🚀 Rocketbook Files
DAILY_NOTE_SECTION_HEADER: "## 🚀 Rocketbook Files"
```

### 複数Drive設定

最大5つのGoogle Driveを同時に処理できます：

```javascript
// Drive 1
DRIVE_FOLDER_ID: "1ABC123DEF456GHI789"
VAULT_NAME: "YourObsidianVault"
WEBDAV_BASE_URL: "https://dav.example.com/remote.php/dav/files/username/"

// Drive 2
DRIVE_FOLDER_ID_2: "2DEF456GHI789JKL012"
VAULT_NAME_2: "YourObsidianVault2"
WEBDAV_BASE_URL_2: "https://dav.example.com/remote.php/dav/files/username2/"
```

## 🛠️ 使用方法

### 手動実行

スクリプトエディタで `runManualSync()` 関数を実行：

```javascript
function runManualSync() {
  return syncRocketToObsidian();
}
```

### 自動実行

設定したトリガーにより、2時間おきに自動実行されます。

### 設定の確認

`testConfig()` 関数で現在の設定を確認できます：

```javascript
function testConfig() {
  // 設定の検証と表示
}
```

### WebDAV接続のテスト

`testWebDAVConnection()` 関数でWebDAV接続をテストできます：

```javascript
function testWebDAVConnection() {
  // WebDAV接続のテスト
}
```

## 📊 コスト比較

| 項目 | Cloud Functions版 | GAS版 | 削減効果 |
|------|------------------|-------|---------|
| **月額コスト** | $3-8 | **$0** | **100%削減** |
| **年間コスト** | $36-96 | **$0** | **$36-96削減** |
| **セットアップ** | 複雑（GCP設定必要） | **簡単（GASのみ）** | **大幅簡素化** |
| **認証** | サービスアカウント | **Googleアカウント** | **簡素化** |
| **スケジューリング** | Cloud Scheduler | **GASトリガー** | **統合管理** |
| **ログ** | Cloud Logging | **GASログ** | **一元管理** |

## ⚠️ GAS版の制限事項

### 画像変換の制限
- **Cloud Functions版**: PillowライブラリでAVIF変換
- **GAS版**: 画像変換をスキップ（元の画像をそのまま使用）

### DOCXテキスト抽出の制限
- **Cloud Functions版**: python-docxライブラリでテキスト抽出
- **GAS版**: テキスト抽出をスキップ（ファイルのみ同期）

### 実行時間の制限
- **最大実行時間**: 6分
- **大量ファイル**: 処理時間が長くなる可能性

## 🔍 トラブルシューティング

### よくある問題

#### 1. Google Drive APIエラー
- Google Drive APIが有効になっているか確認
- フォルダIDが正しいか確認
- アクセス権限があるか確認

#### 2. WebDAV接続エラー
- WebDAVのURL、ユーザー名、パスワードを確認
- WebDAVサーバーがアクセス可能か確認
- ネットワーク接続を確認

#### 3. 設定エラー
- スクリプトプロパティが正しく設定されているか確認
- 必須項目がすべて設定されているか確認

#### 4. ファイルが同期されない
- Google Driveフォルダにファイルが存在するか確認
- ファイル名がRocketbook形式か確認
- 実行ログでエラーがないか確認

### ログの確認

GASの実行ログは以下の手順で確認できます：

1. スクリプトエディタで「実行」をクリック
2. 「表示」→「ログ」をクリック
3. 実行ログを確認

### デバッグ方法

1. `testConfig()` 関数で設定を確認
2. `testWebDAVConnection()` 関数でWebDAV接続をテスト
3. `runManualSync()` 関数で手動実行
4. ログでエラーの詳細を確認

## 🔒 セキュリティ考慮事項

- WebDAVパスワードは強力なものを使用
- スクリプトプロパティは適切に管理
- Google Driveのアクセス権限を最小限に設定
- 必要に応じてGASスクリプトの実行権限を制限

## 📈 パフォーマンス

- **実行時間**: 通常2-5分以内
- **メモリ使用量**: 最小限
- **Google Drive API制限**: APIの制限内で動作
- **WebDAV制限**: WebDAVサーバーの制限内で動作

## 🆚 Cloud Functions版との比較

| 機能 | Cloud Functions版 | GAS版 |
|------|------------------|-------|
| **コスト** | 月額 $3-8 | **$0** |
| **セットアップ** | 複雑 | **簡単** |
| **認証** | サービスアカウント | **Googleアカウント** |
| **スケジューリング** | Cloud Scheduler | **GASトリガー** |
| **ログ** | Cloud Logging | **GASログ** |
| **メンテナンス** | GCP管理 | **GAS管理** |
| **画像変換** | AVIF変換 | **制限あり** |
| **DOCX抽出** | テキスト抽出 | **制限あり** |
| **複数Drive** | 対応 | **対応** |
| **重複チェック** | 対応 | **対応** |

## 📞 サポート

問題が発生した場合は、以下の情報を含めて報告してください：

- 実行した関数名
- エラーメッセージ
- 設定したスクリプトプロパティ（パスワード以外）
- 実行日時

## 📄 ライセンス

このプロジェクトはMITライセンスの下で公開されています。

## 🔄 更新履歴

- **v1.0.0** (2024-01-XX): 初回リリース
  - Cloud Functions版の基本機能を再現
  - WebDAV統合
  - 複数Drive対応
  - 重複チェック機能
  - 自動実行機能
  - 画像変換・DOCX抽出の制限事項を明記

---

**注意**: このGAS版は元のCloud Functions版の基本機能を提供し、コストを大幅に削減できます。ただし、画像変換とDOCXテキスト抽出については制限があります。移行を検討する際は、まず手動実行でテストを行い、問題がないことを確認してから自動実行を設定してください。

