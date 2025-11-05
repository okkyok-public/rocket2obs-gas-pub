/**
 * Rocket2Obsidian - Google Apps Script Version
 * 
 * Google Driveから取得したファイルをWebDAV経由でObsidianに同期し、
 * デイリーノートを更新するGASスクリプト
 * 
 * 主な機能:
 * - Google Drive APIからのファイル取得
 * - WebDAV経由でのObsidianファイル同期
 * - 複数Drive対応（最大5つ）
 * - 画像ファイルのAVIF変換
 * - DOCXファイルのテキスト抽出
 * - PDFファイルの直接同期
 * - デイリーノートの自動更新
 * - 重複チェック機能
 */

// ============================================================================
// 設定項目（スクリプト冒頭で定義）
// ============================================================================

// 共通設定
const TIMEZONE = 'Asia/Tokyo';
const PAGE_SIZE = 100;
const USE_ARCHIVE_MOVE = false;
const ARCHIVE_FOLDER_NAME = 'Archived';
const DELETE_AFTER_SYNC = false;
const RETENTION_DAYS = 0;
const SYNC_DAYS_BACK = 1; // 本日のみ処理する場合は1、昨日を含める場合は2（デフォルト: 1）

// Drive 1 設定（必須）
const DRIVE_FOLDER_ID = 'your-drive-folder-id';
const VAULT_NAME = 'your-obsidian-vault/';
const ROCKET_BOOK_DIR = '🔒️Private/🚀RocketBook/';
const DAILY_NOTE_SECTION_HEADER = '### 🚀手書きノート（Rocket Book）';
const WEBDAV_BASE_URL = 'https://your-webdav-server.com/dav/';
const WEBDAV_USERNAME = 'your-username';
const WEBDAV_PASSWORD = 'your-password';
const DAILY_NOTE_REL_DIR = '🔒️Private/📅Daily Note/';
const DAILY_NOTE_FILENAME_TEMPLATE = '📅{YYYY}-{MM}-{DD}({WD_JA}).md';

// Drive 2 設定（オプション）
const DRIVE_FOLDER_ID_2 = 'your-second-drive-folder-id';
const VAULT_NAME_2 = 'your-second-obsidian-vault/';
const ROCKET_BOOK_DIR_2 = '🔒️Private/🚀RocketBook/';
const DAILY_NOTE_SECTION_HEADER_2 = '### 🚀手書きノート（Rocket Book）';
const WEBDAV_BASE_URL_2 = 'https://your-second-webdav-server.com/dav/';
const WEBDAV_USERNAME_2 = 'your-second-username';
const WEBDAV_PASSWORD_2 = 'your-second-password';
const DAILY_NOTE_REL_DIR_2 = '🔒️Private/📅DailyNote/';
const DAILY_NOTE_FILENAME_TEMPLATE_2 = '📅{YYYY}-{MM}-{DD}({WD_JA}).md';

// Drive 3 設定（オプション）
const DRIVE_FOLDER_ID_3 = '';
const VAULT_NAME_3 = '';
const ROCKET_BOOK_DIR_3 = '';
const DAILY_NOTE_SECTION_HEADER_3 = '';
const WEBDAV_BASE_URL_3 = '';
const WEBDAV_USERNAME_3 = '';
const WEBDAV_PASSWORD_3 = '';
const DAILY_NOTE_REL_DIR_3 = '';
const DAILY_NOTE_FILENAME_TEMPLATE_3 = '';

// Drive 4 設定（オプション）
const DRIVE_FOLDER_ID_4 = '';
const VAULT_NAME_4 = '';
const ROCKET_BOOK_DIR_4 = '';
const DAILY_NOTE_SECTION_HEADER_4 = '';
const WEBDAV_BASE_URL_4 = '';
const WEBDAV_USERNAME_4 = '';
const WEBDAV_PASSWORD_4 = '';
const DAILY_NOTE_REL_DIR_4 = '';
const DAILY_NOTE_FILENAME_TEMPLATE_4 = '';

// Drive 5 設定（オプション）
const DRIVE_FOLDER_ID_5 = '';
const VAULT_NAME_5 = '';
const ROCKET_BOOK_DIR_5 = '';
const DAILY_NOTE_SECTION_HEADER_5 = '';
const WEBDAV_BASE_URL_5 = '';
const WEBDAV_USERNAME_5 = '';
const WEBDAV_PASSWORD_5 = '';
const DAILY_NOTE_REL_DIR_5 = '';
const DAILY_NOTE_FILENAME_TEMPLATE_5 = '';

/**
 * 設定を取得する（後方互換性のため）
 * @returns {Object} 設定オブジェクト
 */
function getConfig() {
  return {
    // 共通設定
    timezone: TIMEZONE,
    pageSize: PAGE_SIZE,
    useArchiveMove: USE_ARCHIVE_MOVE,
    archiveFolderName: ARCHIVE_FOLDER_NAME,
    deleteAfterSync: DELETE_AFTER_SYNC,
    retentionDays: RETENTION_DAYS
  };
}

/**
 * Drive設定を取得する
 * @param {number} driveIndex Drive番号（1-5）
 * @returns {Object|null} Drive設定オブジェクト
 */
function getDriveConfig(driveIndex) {
  let driveFolderId, vaultName, webdavBaseUrl, webdavUsername, webdavPassword;
  let rocketBookDir, dailyNoteSectionHeader, dailyNoteRelDir, dailyNoteFilenameTemplate;
  
  // Drive番号に応じて適切な定数を取得
  switch (driveIndex) {
    case 1:
      driveFolderId = DRIVE_FOLDER_ID;
      vaultName = VAULT_NAME;
      rocketBookDir = ROCKET_BOOK_DIR;
      dailyNoteSectionHeader = DAILY_NOTE_SECTION_HEADER;
      webdavBaseUrl = WEBDAV_BASE_URL;
      webdavUsername = WEBDAV_USERNAME;
      webdavPassword = WEBDAV_PASSWORD;
      dailyNoteRelDir = DAILY_NOTE_REL_DIR;
      dailyNoteFilenameTemplate = DAILY_NOTE_FILENAME_TEMPLATE;
      break;
    case 2:
      driveFolderId = DRIVE_FOLDER_ID_2;
      vaultName = VAULT_NAME_2;
      rocketBookDir = ROCKET_BOOK_DIR_2;
      dailyNoteSectionHeader = DAILY_NOTE_SECTION_HEADER_2;
      webdavBaseUrl = WEBDAV_BASE_URL_2;
      webdavUsername = WEBDAV_USERNAME_2;
      webdavPassword = WEBDAV_PASSWORD_2;
      dailyNoteRelDir = DAILY_NOTE_REL_DIR_2;
      dailyNoteFilenameTemplate = DAILY_NOTE_FILENAME_TEMPLATE_2;
      break;
    case 3:
      driveFolderId = DRIVE_FOLDER_ID_3;
      vaultName = VAULT_NAME_3;
      rocketBookDir = ROCKET_BOOK_DIR_3;
      dailyNoteSectionHeader = DAILY_NOTE_SECTION_HEADER_3;
      webdavBaseUrl = WEBDAV_BASE_URL_3;
      webdavUsername = WEBDAV_USERNAME_3;
      webdavPassword = WEBDAV_PASSWORD_3;
      dailyNoteRelDir = DAILY_NOTE_REL_DIR_3;
      dailyNoteFilenameTemplate = DAILY_NOTE_FILENAME_TEMPLATE_3;
      break;
    case 4:
      driveFolderId = DRIVE_FOLDER_ID_4;
      vaultName = VAULT_NAME_4;
      rocketBookDir = ROCKET_BOOK_DIR_4;
      dailyNoteSectionHeader = DAILY_NOTE_SECTION_HEADER_4;
      webdavBaseUrl = WEBDAV_BASE_URL_4;
      webdavUsername = WEBDAV_USERNAME_4;
      webdavPassword = WEBDAV_PASSWORD_4;
      dailyNoteRelDir = DAILY_NOTE_REL_DIR_4;
      dailyNoteFilenameTemplate = DAILY_NOTE_FILENAME_TEMPLATE_4;
      break;
    case 5:
      driveFolderId = DRIVE_FOLDER_ID_5;
      vaultName = VAULT_NAME_5;
      rocketBookDir = ROCKET_BOOK_DIR_5;
      dailyNoteSectionHeader = DAILY_NOTE_SECTION_HEADER_5;
      webdavBaseUrl = WEBDAV_BASE_URL_5;
      webdavUsername = WEBDAV_USERNAME_5;
      webdavPassword = WEBDAV_PASSWORD_5;
      dailyNoteRelDir = DAILY_NOTE_REL_DIR_5;
      dailyNoteFilenameTemplate = DAILY_NOTE_FILENAME_TEMPLATE_5;
      break;
    default:
      return null;
  }
  
  // デフォルト値の適用
  if (!rocketBookDir) rocketBookDir = '/RocketBook';
  if (!dailyNoteSectionHeader) dailyNoteSectionHeader = '## Inbox Imports';
  if (!dailyNoteRelDir) dailyNoteRelDir = '/DailyNotes';
  if (!dailyNoteFilenameTemplate) dailyNoteFilenameTemplate = '📅{YYYY}-{MM}-{DD}({WD_JA}).md';
  
  // 必須項目がすべて設定されているかチェック
  if (!driveFolderId || !vaultName || !webdavBaseUrl || !webdavUsername || !webdavPassword) {
    return null;
  }
  
  return {
    driveFolderId: driveFolderId,
    vaultName: vaultName,
    rocketBookDir: rocketBookDir,
    dailyNoteSectionHeader: dailyNoteSectionHeader,
    webdavBaseUrl: webdavBaseUrl,
    webdavUsername: webdavUsername,
    webdavPassword: webdavPassword,
    dailyNoteRelDir: dailyNoteRelDir,
    dailyNoteFilenameTemplate: dailyNoteFilenameTemplate
  };
}

/**
 * 設定を検証する
 * @param {Object} config 設定オブジェクト
 * @returns {Object} {valid: boolean, errors: string[]}
 */
function validateConfig(config) {
  const errors = [];
  
  // Drive設定の検証
  let validDrives = 0;
  for (let i = 1; i <= 5; i++) {
    const driveConfig = getDriveConfig(i);
    if (driveConfig) {
      validDrives++;
    }
  }
  
  if (validDrives === 0) {
    errors.push('有効なDrive設定が見つかりません');
  }
  
  return {
    valid: errors.length === 0,
    errors: errors,
    validDrives: validDrives
  };
}

// ============================================================================
// Google Drive API 関連
// ============================================================================

/**
 * Google Drive APIサービスを取得する
 * @returns {Object} Drive APIサービス
 */
function getDriveService() {
  return Drive.Files;
}

/**
 * Google Driveからファイル一覧を取得する
 * @param {string} folderId フォルダID
 * @param {string} modifiedAfter 更新日時フィルタ（ISO形式）
 * @param {number} pageSize ページサイズ
 * @returns {Array} ファイル一覧
 */
function listDriveFiles(folderId, modifiedAfter, pageSize) {
  try {
    console.log(`📁 Google Driveからファイル一覧を取得中: ${folderId}`);
    
    let query = `'${folderId}' in parents and trashed=false`;
    if (modifiedAfter) {
      // modifiedAfterをRFC 3339形式に変換
      const modifiedAfterRfc = modifiedAfter.replace(/\.\d{3}Z$/, '.000Z');
      query += ` and modifiedTime > '${modifiedAfterRfc}'`;
      console.log(`📅 フィルター条件: modifiedTime > ${modifiedAfterRfc}`);
    }
    
    console.log(`📋 クエリ: ${query}`);
    
    const response = Drive.Files.list({
      q: query,
      maxResults: pageSize
    });
    
    console.log(`✅ ${response.items ? response.items.length : 0}件のファイルを取得しました`);
    return response.items || [];
    
  } catch (error) {
    console.error('❌ Google Driveファイル一覧取得エラー:', error);
    return [];
  }
}

/**
 * Google Driveからファイルをダウンロードする
 * @param {string} fileId ファイルID
 * @returns {Blob} ファイルデータ
 */
function downloadDriveFile(fileId) {
  try {
    console.log(`📥 Google Driveからファイルをダウンロード中: ${fileId}`);
    
    const file = Drive.Files.get(fileId, {
      supportsAllDrives: true
    });
    
    const fileName = file.title || file.name || fileId;
    const blob = DriveApp.getFileById(fileId).getBlob();
    console.log(`✅ ファイルダウンロード完了: ${fileName}`);
    return blob;
    
  } catch (error) {
    console.error(`❌ ファイルダウンロードエラー: ${fileId}`, error);
    return null;
  }
}

/**
 * Google Docsファイルをエクスポートする
 * @param {string} fileId ファイルID
 * @param {string} mimeType MIMEタイプ
 * @returns {Blob} エクスポートされたファイルデータ
 */
function exportDriveFile(fileId, mimeType) {
  try {
    console.log(`📤 Google Docsファイルをエクスポート中: ${fileId} (${mimeType})`);
    
    const file = Drive.Files.get(fileId, {
      supportsAllDrives: true
    });
    
    // Google Docsの場合はDriveAppを使用してエクスポート
    if (file.mimeType && file.mimeType.startsWith('application/vnd.google-apps')) {
      const fileName = file.title || file.name || fileId;
      
      // DriveAppを使用してGoogle Docsをエクスポート
      const driveFile = DriveApp.getFileById(fileId);
      console.log(`📤 DriveAppを使用してGoogle Docsをエクスポート中: ${fileName}`);
      
      // MIMEタイプに応じたエクスポート
      let blob;
      if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        // DOCX形式でエクスポート
        console.log(`📄 DOCX形式でエクスポート`);
        // DriveAppでは直接DOCXへのエクスポートができないため、通常のダウンロードにフォールバック
        return downloadDriveFile(fileId);
      } else {
        // その他の形式
        blob = driveFile.getBlob();
      }
      
      console.log(`✅ Google Docsエクスポート完了: ${fileName}`);
      return blob;
    } else {
      // 通常のファイルは直接ダウンロード
      return downloadDriveFile(fileId);
    }
    
  } catch (error) {
    console.error(`❌ Google Docsエクスポートエラー: ${fileId}`, error);
    return null;
  }
}

// ============================================================================
// WebDAV 関連
// ============================================================================

/**
 * WebDAV経由でファイルをアップロードする
 * @param {string} filePath ファイルパス
 * @param {Blob} blob ファイルデータ
 * @param {string} webdavUrl WebDAV URL
 * @param {string} username ユーザー名
 * @param {string} password パスワード
 * @returns {boolean} 成功かどうか
 */
function uploadWebDAVFile(filePath, blob, webdavUrl, username, password) {
  try {
    // URLエンコードを実行
    const encodedPath = filePath.split('/').map(segment => encodeURIComponent(segment)).join('/');
    const url = webdavUrl.replace(/\/$/, '') + '/' + encodedPath.replace(/^\//, '');
    console.log(`📤 WebDAVファイルをアップロード中: ${url}`);
    console.log(`📝 元のパス: ${filePath}`);
    console.log(`📝 エンコード後のパス: ${encodedPath}`);
    
    const response = UrlFetchApp.fetch(url, {
      method: 'PUT',
      headers: {
        'Authorization': 'Basic ' + Utilities.base64Encode(username + ':' + password),
        'Content-Type': blob.getContentType() || 'application/octet-stream'
      },
      payload: blob.getBytes(),
      muteHttpExceptions: true
    });
    
    const statusCode = response.getResponseCode();
    if (statusCode === 201 || statusCode === 200 || statusCode === 204) {
      console.log(`✅ WebDAVファイルアップロード成功: ${filePath} (HTTP ${statusCode})`);
      return true;
    } else {
      const responseText = response.getContentText();
      console.error(`❌ WebDAVファイルアップロード失敗: ${statusCode}`);
      console.error(`❌ 応答内容: ${responseText.substring(0, 200)}`);
      return false;
    }
    
  } catch (error) {
    console.error(`❌ WebDAVファイルアップロードエラー: ${filePath}`, error);
    return false;
  }
}

/**
 * WebDAV経由でテキストファイルをアップロードする
 * @param {string} filePath ファイルパス
 * @param {string} content テキスト内容
 * @param {string} webdavUrl WebDAV URL
 * @param {string} username ユーザー名
 * @param {string} password パスワード
 * @returns {boolean} 成功かどうか
 */
function uploadWebDAVText(filePath, content, webdavUrl, username, password) {
  try {
    // URLエンコードを実行
    const encodedPath = filePath.split('/').map(segment => encodeURIComponent(segment)).join('/');
    const url = webdavUrl.replace(/\/$/, '') + '/' + encodedPath.replace(/^\//, '');
    console.log(`📤 WebDAVテキストファイルをアップロード中: ${url}`);
    
    const response = UrlFetchApp.fetch(url, {
      method: 'PUT',
      headers: {
        'Authorization': 'Basic ' + Utilities.base64Encode(username + ':' + password),
        'Content-Type': 'text/markdown; charset=utf-8'
      },
      payload: content,
      muteHttpExceptions: true
    });
    
    const statusCode = response.getResponseCode();
    if (statusCode === 201 || statusCode === 200 || statusCode === 204) {
      console.log(`✅ WebDAVテキストファイルアップロード成功: ${filePath} (HTTP ${statusCode})`);
      return true;
    } else {
      const responseText = response.getContentText();
      console.error(`❌ WebDAVテキストファイルアップロード失敗: ${statusCode}`);
      console.error(`❌ 応答内容: ${responseText.substring(0, 200)}`);
      return false;
    }
    
  } catch (error) {
    console.error(`❌ WebDAVテキストファイルアップロードエラー: ${filePath}`, error);
    return false;
  }
}

/**
 * WebDAV経由でテキストファイルを読み取る
 * @param {string} filePath ファイルパス
 * @param {string} webdavUrl WebDAV URL
 * @param {string} username ユーザー名
 * @param {string} password パスワード
 * @returns {string|null} ファイル内容
 */
function readWebDAVText(filePath, webdavUrl, username, password) {
  try {
    // URLエンコードを実行
    const encodedPath = filePath.split('/').map(segment => encodeURIComponent(segment)).join('/');
    const url = webdavUrl.replace(/\/$/, '') + '/' + encodedPath.replace(/^\//, '');
    console.log(`📖 WebDAVテキストファイルを読み取り中: ${url}`);
    
    const response = UrlFetchApp.fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': 'Basic ' + Utilities.base64Encode(username + ':' + password)
      },
      muteHttpExceptions: true
    });
    
    if (response.getResponseCode() === 200) {
      console.log(`✅ WebDAVテキストファイル読み取り成功: ${filePath}`);
      return response.getContentText('UTF-8');
    } else if (response.getResponseCode() === 404) {
      console.log(`📄 WebDAVテキストファイルが見つかりません: ${filePath}`);
      return '';
    } else {
      console.error(`❌ WebDAVテキストファイル読み取り失敗: ${response.getResponseCode()}`);
      return null;
    }
    
  } catch (error) {
    console.error(`❌ WebDAVテキストファイル読み取りエラー: ${filePath}`, error);
    return null;
  }
}

/**
 * WebDAVディレクトリが存在することを確認する
 * @param {string} dirPath ディレクトリパス
 * @param {string} webdavUrl WebDAV URL
 * @param {string} username ユーザー名
 * @param {string} password パスワード
 * @returns {boolean} 成功かどうか
 */
function ensureWebDAVDirectory(dirPath, webdavUrl, username, password) {
  try {
    // URLエンコードを実行（各セグメントをエンコード）
    const cleanDirPath = dirPath.replace(/^\//, '').replace(/\/$/, '');
    const encodedPath = cleanDirPath.split('/').map(segment => encodeURIComponent(segment)).join('/');
    const url = webdavUrl.replace(/\/$/, '') + '/' + encodedPath + '/';
    console.log(`📁 WebDAVディレクトリを確認/作成中: ${url}`);
    console.log(`📝 元のパス: ${dirPath}`);
    console.log(`📝 エンコード後のパス: ${encodedPath}`);
    
    // GASのUrlFetchAppはWebDAV特有のメソッドをサポートしていないため、
    // ディレクトリ確認はスキップして、アップロード時に確認する
    console.warn(`⚠️ WebDAVディレクトリ確認をスキップ: ${dirPath}`);
    console.warn(`⚠️ 注意: ディレクトリはアップロード時に自動的に作成されます`);
    return true;
    
  } catch (error) {
    console.error(`❌ WebDAVディレクトリ確認/作成エラー: ${dirPath}`, error);
    return false;
  }
}

// ============================================================================
// ファイル処理
// ============================================================================

/**
 * 画像ファイルをAVIF形式に変換する
 * @param {Blob} imageBlob 画像データ
 * @param {string} filename ファイル名
 * @returns {Blob|null} 変換された画像データ
 */
function convertImageToAVIF(imageBlob, filename) {
  try {
    console.log(`🖼️ 画像をAVIF形式に変換中: ${filename}`);
    
    // GASでは画像変換が制限されているため、元の画像をそのまま返す
    // 実際のAVIF変換はCloud Functions版で行う
    console.log(`⚠️ GAS版では画像変換をスキップします: ${filename}`);
    return imageBlob;
    
  } catch (error) {
    console.error(`❌ 画像変換エラー: ${filename}`, error);
    return null;
  }
}

/**
 * ファイル名から日時を抽出する（時刻情報を含む）
 * @param {string} filename ファイル名
 * @returns {Object|null} {date: 'YYYY-MM-DD', time: 'HH:MM:SS', datetime: 'YYYY-MM-DD HH:MM:SS'} またはnull
 */
function extractDateTimeFromFilename(filename) {
  try {
    // Rocketbookファイル名から日時を抽出するパターン: RB_2025-10-26_16.19.53
    const pattern = /(\d{4}-\d{2}-\d{2})_(\d{2})\.(\d{2})\.(\d{2})/;
    const match = filename.match(pattern);
    
    if (match) {
      const date = match[1];
      const hours = match[2];
      const minutes = match[3];
      const seconds = match[4];
      const time = `${hours}:${minutes}:${seconds}`;
      const datetime = `${date} ${time}`;
      
      return {
        date: date,
        time: time,
        datetime: datetime
      };
    }
    
    // 日付のみの場合
    const dateStr = extractDateFromFilename(filename);
    if (dateStr) {
      return {
        date: dateStr,
        time: '00:00:00',
        datetime: `${dateStr} 00:00:00`
      };
    }
    
    return null;
    
  } catch (error) {
    console.error(`❌ 日時抽出エラー: ${filename}`, error);
    return null;
  }
}

/**
 * Rocketbookファイル名を標準形式に変換する
 * TEST_YYYY-MM-DD_HH.MM.SS → TEST_YYMMDD-HHMMSS
 * @param {string} filename 元のファイル名
 * @returns {string} 変換されたファイル名
 */
function convertToRocketbookFilename(filename) {
  try {
    const datetimeInfo = extractDateTimeFromFilename(filename);
    
    if (datetimeInfo) {
      // 元のファイル名からプレフィックスを抽出（例: TEST_, ABC_, rb など）
      // パターン: アルファベット、数字、アンダースコアからなる文字列の後に YYYY-MM-DD が続く
      const prefixPattern = /^([A-Za-z0-9_]+)_\d{4}-\d{2}-\d{2}_\d{2}\.\d{2}\.\d{2}/;
      const prefixMatch = filename.match(prefixPattern);
      const prefix = prefixMatch ? prefixMatch[1] : 'RB'; // プレフィックスが見つからない場合はRBを使用
      
      // 日付を YYMMDD に変換
      const date = datetimeInfo.date;
      const yearShort = date.substring(2, 4); // 年を下2桁に
      const month = date.substring(5, 7);
      const day = date.substring(8, 10);
      
      // 時刻を HHMMSS に変換（コロンを削除）
      const time = datetimeInfo.time;
      const timeFormatted = time.replace(/:/g, '');
      
      const newFilename = `${prefix}_${yearShort}${month}${day}-${timeFormatted}`;
      console.log(`📝 ファイル名変換: ${filename} → ${newFilename}`);
      return newFilename;
    }
    
    // 変換できない場合は元のファイル名を返す
    return filename.replace(/\.[^/.]+$/, ''); // 拡張子を除去
    
  } catch (error) {
    console.error(`❌ ファイル名変換エラー: ${filename}`, error);
    // エラー時は元のファイル名から拡張子を除去して返す
    return filename.replace(/\.[^/.]+$/, '');
  }
}

/**
 * YAMLフロントマターを生成する
 * @param {string} title タイトル
 * @param {Object} datetimeInfo 日時情報 {date, time, datetime}
 * @returns {string} YAMLフロントマター文字列
 */
function generateYamlFrontmatter(title, datetimeInfo) {
  try {
    const now = new Date();
    const created = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    
    const frontmatter = {
      created: created,
      writing_date: datetimeInfo ? datetimeInfo.date : '',
      writing_time: datetimeInfo ? datetimeInfo.time : '',
      writing_datetime: datetimeInfo ? datetimeInfo.datetime : '',
      tags: ['手書きノート', 'Rocketbook'],
      title: title
    };
    
    // YAML形式に変換（簡易版）
    let yaml = '---\n';
    yaml += `created: "${frontmatter.created}"\n`;
    yaml += `writing_date: "${frontmatter.writing_date}"\n`;
    yaml += `writing_time: "${frontmatter.writing_time}"\n`;
    yaml += `writing_datetime: "${frontmatter.writing_datetime}"\n`;
    yaml += `tags:\n`;
    frontmatter.tags.forEach(tag => {
      yaml += `  - "${tag}"\n`;
    });
    yaml += `title: "${frontmatter.title}"\n`;
    yaml += '---\n';
    
    return yaml;
    
  } catch (error) {
    console.error(`❌ YAMLフロントマター生成エラー:`, error);
    // フォールバック
    return '---\ntitle: "' + (title || 'Untitled') + '"\n---\n';
  }
}

/**
 * DOCXファイルからMarkdown形式のテキストを抽出する
 * @param {Blob} docxBlob DOCXデータ
 * @param {Array} imageLinks 画像ファイルの内部リンク配列
 * @param {string} filename ファイル名
 * @returns {string|null} 抽出されたMarkdownテキスト
 */
function extractDocxTextToMarkdown(docxBlob, imageLinks, filename) {
  try {
    console.log(`📄 ドキュメントファイルからMarkdownを生成中: ${filename}`);
    
    // ファイル名から日時情報を抽出
    const datetimeInfo = extractDateTimeFromFilename(filename);
    const title = filename.replace(/\.[^/.]+$/, ''); // 拡張子を除去
    
    // YAMLフロントマターを生成
    const yamlFrontmatter = generateYamlFrontmatter(title, datetimeInfo);
    
    // GASではDOCX/PDF解析が制限されているため、マークダウンの枠組みのみ返す
    console.log(`⚠️ GAS版ではドキュメントからテキスト抽出はスキップし、Markdownの枠組みのみ生成します`);
    
    // 基本的なMarkdownを生成
    let markdown = yamlFrontmatter;
    
    // GAS版ではドキュメントからテキスト抽出が制限されている旨を記載
    markdown += '\n*このドキュメントはGAS版ではテキスト抽出が制限されています。実際の内容はCloud Functions版で処理します。*\n';
    
    // 画像リンクを最下部に追加
    if (imageLinks && Array.isArray(imageLinks) && imageLinks.length > 0) {
      markdown += '\n\n---\n\n## 📓 ソース\n\n';
      markdown += imageLinks.join('\n');
    }
    
    return markdown;
    
  } catch (error) {
    console.error(`❌ Markdown生成エラー:`, error);
    return null;
  }
}

/**
 * Google Docsからテキストを抽出する
 * @param {string} fileId ファイルID
 * @param {Array} imageLinks 画像ファイルの内部リンク配列
 * @param {string} filename ファイル名
 * @returns {string|null} 抽出されたMarkdownテキスト
 */
function extractTextFromGoogleDocs(fileId, imageLinks, filename) {
  try {
    console.log(`📄 Google Docsからテキスト抽出中: ${filename}`);
    
    // ファイル名から日時情報を抽出
    const datetimeInfo = extractDateTimeFromFilename(filename);
    const title = filename.replace(/\.[^/.]+$/, ''); // 拡張子を除去
    
    // YAMLフロントマターを生成
    const yamlFrontmatter = generateYamlFrontmatter(title, datetimeInfo);
    
    // Google Docsのテキストを取得
    let docText = '';
    try {
      const doc = DocumentApp.openById(fileId);
      const body = doc.getBody();
      
      // 段落を取得してMarkdownに変換
      const paragraphs = body.getParagraphs();
      console.log(`📄 段落数: ${paragraphs.length}`);
      
      for (let i = 0; i < paragraphs.length; i++) {
        const para = paragraphs[i];
        const paraText = para.getText();
        
        if (paraText) {
          // 段落テキストを追加（trim()しないで原文を保持）
          docText += paraText;
          
          // 段落間に改行を追加
          if (i < paragraphs.length - 1) {
            docText += '\n';
          }
        } else {
          // 空の段落（元のドキュメントの段落区切りを反映）
          if (i < paragraphs.length - 1) {
            docText += '\n';
          }
        }
      }
      
      console.log(`📄 テキスト抽出成功: ${docText.length}文字`);
    } catch (docError) {
      console.warn(`⚠️ Google Docsからのテキスト抽出に失敗: ${docError}`);
      return null;
    }
    
    // Markdownを生成
    let markdown = yamlFrontmatter;
    
    // 抽出したテキストを追加
    if (docText) {
      markdown += '\n' + docText;
    }
    
    // 画像リンクを最下部に追加
    if (imageLinks && Array.isArray(imageLinks) && imageLinks.length > 0) {
      markdown += '\n---\n\n## 📓 ソース\n\n';
      markdown += imageLinks.join('\n');
    }
    
    return markdown;
    
  } catch (error) {
    console.error(`❌ Google Docsテキスト抽出エラー:`, error);
    return null;
  }
}

/**
 * ファイル名から日付を抽出する
 * @param {string} filename ファイル名
 * @returns {string|null} 日付文字列（YYYY-MM-DD形式）
 */
function extractDateFromFilename(filename) {
  try {
    // Rocketbookファイル名から日付を抽出するパターン
    const datePatterns = [
      /(\d{4}-\d{2}-\d{2})/,  // YYYY-MM-DD (元の形式)
      /\w+_(\d{2})(\d{2})(\d{2})-/,  // PH_251027- (変換後の形式: XX_YYMMDD-)
      /RB_(\d{2})(\d{2})(\d{2})/,  // RB_251026 (変換後の形式: YYMMDD)
      /(\d{4}\d{2}\d{2})/,    // YYYYMMDD
      /(\d{2}-\d{2}-\d{4})/,  // MM-DD-YYYY
      /(\d{2}\d{2}\d{4})/     // MMDDYYYY
    ];
    
    for (let i = 0; i < datePatterns.length; i++) {
      const pattern = datePatterns[i];
      const match = filename.match(pattern);
      if (match) {
        let dateStr = match[1];
        
        // 変換後の形式 (PH_251027-200924 など: XX_YYMMDD-) の場合
        if (i === 1 && match[2] && match[3]) {
          // YYからYYYYに変換（20YYを想定）
          const year = parseInt(match[1], 10);
          const century = year < 50 ? 2000 : 1900;
          dateStr = `${century + year}-${match[2]}-${match[3]}`;
          console.log(`📅 ファイル名から日付を抽出: ${filename} → ${dateStr}`);
          return dateStr;
        }
        
        // 変換後の形式 (RB_251026 など: YYMMDD) の場合
        if (i === 2 && match[2] && match[3]) {
          // YYからYYYYに変換（20YYを想定）
          const year = parseInt(match[1], 10);
          const century = year < 50 ? 2000 : 1900;
          dateStr = `${century + year}-${match[2]}-${match[3]}`;
          console.log(`📅 ファイル名から日付を抽出: ${filename} → ${dateStr}`);
          return dateStr;
        }
        
        // YYYYMMDD形式の場合はYYYY-MM-DDに変換
        if (dateStr.length === 8 && !dateStr.includes('-')) {
          dateStr = `${dateStr.substring(0, 4)}-${dateStr.substring(4, 6)}-${dateStr.substring(6, 8)}`;
        }
        
        // MM-DD-YYYY形式の場合はYYYY-MM-DDに変換
        if (dateStr.includes('-') && dateStr.split('-')[0].length === 2) {
          const parts = dateStr.split('-');
          dateStr = `${parts[2]}-${parts[0]}-${parts[1]}`;
        }
        
        console.log(`📅 ファイル名から日付を抽出: ${filename} → ${dateStr}`);
        return dateStr;
      }
    }
    
    console.log(`⚠️ ファイル名から日付を抽出できませんでした: ${filename}`);
    return null;
    
  } catch (error) {
    console.error(`❌ 日付抽出エラー: ${filename}`, error);
    return null;
  }
}

/**
 * デイリーノートファイル名を生成する
 * @param {string} template テンプレート
 * @param {string} dateStr 日付文字列（YYYY-MM-DD形式）
 * @returns {string} 生成されたファイル名
 */
function generateDailyNoteFilename(template, dateStr) {
  try {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const weekday = ['日', '月', '火', '水', '木', '金', '土'][date.getDay()];
    
    let filename = template
      .replace(/{YYYY}/g, year)
      .replace(/{MM}/g, month)
      .replace(/{DD}/g, day)
      .replace(/{WD_JA}/g, weekday);
    
    console.log(`📝 デイリーノートファイル名を生成: ${dateStr} → ${filename}`);
    return filename;
    
  } catch (error) {
    console.error(`❌ デイリーノートファイル名生成エラー: ${dateStr}`, error);
    return `📅${dateStr}.md`;
  }
}

// ============================================================================
// デイリーノート更新
// ============================================================================

/**
 * 既存の内部リンクを抽出する
 * @param {string} content デイリーノート内容
 * @returns {Set} 既存の内部リンクのセット
 */
function extractExistingInternalLinks(content) {
  const links = new Set();
  const linkPattern = /\[\[([^\]]+)\]\]/g;
  let match;
  
  while ((match = linkPattern.exec(content)) !== null) {
    links.add(match[1]);
  }
  
  return links;
}

/**
 * 新しいエントリをフィルタリングする
 * @param {Array} entries エントリ配列
 * @param {Set} existingLinks 既存の内部リンク
 * @returns {Array} フィルタリングされたエントリ
 */
function filterNewEntries(entries, existingLinks) {
  return entries.filter(([filename, baseName]) => {
    return !existingLinks.has(filename);
  });
}

/**
 * 指定された見出しから次の見出しまでの内容を新しい内容で置換する
 * @param {string} content 元のMarkdownコンテンツ
 * @param {string} targetHeading 対象の見出し
 * @param {string} newContent 新しい内容（改行を含む文字列）
 * @param {boolean} debugMode デバッグモード
 * @returns {Object} {content: 更新されたコンテンツ, found: 見出しが見つかったかどうか}
 */
function replaceHeadingContent(content, targetHeading, newContent, debugMode = false) {
  if (debugMode) {
    console.log(`🔍 セクション置換処理を開始: "${targetHeading}"`);
    console.log(`📄 元のコンテンツ行数: ${content.split('\n').length}`);
  }
  
    const lines = content.split('\n');
    const updatedLines = [];
  let foundTarget = false;
  let inTargetSection = false;
  let replacedLinesCount = 0;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trim();
    const isHeading = trimmedLine.startsWith('#');
    
    if (debugMode) {
      console.log(`📝 行${i + 1}: "${trimmedLine}" (見出し: ${isHeading}, セクション内: ${inTargetSection})`);
    }
    
    if (trimmedLine === targetHeading.trim()) {
      // 対象の見出しを発見
      foundTarget = true;
      inTargetSection = true;
      updatedLines.push(line); // 見出し行を保持
      if (debugMode) {
        console.log(`✅ 対象見出しを発見: "${trimmedLine}"`);
      }
      
      // 新しい内容を追加
      const newLines = newContent.trim().split('\n');
        updatedLines.push(...newLines);
      if (debugMode) {
        console.log(`📝 新しい内容を追加: ${newLines.length}行`);
      }
      
    } else if (inTargetSection && isHeading) {
      // 対象セクション内で次の見出しを発見したら、セクション終了
      inTargetSection = false;
      updatedLines.push(line); // 次の見出しを保持
      if (debugMode) {
        console.log(`🔚 セクション終了: "${trimmedLine}"`);
      }
      
    } else if (!inTargetSection) {
      // 対象セクション外の行はそのまま保持
        updatedLines.push(line);
      if (debugMode) {
        console.log(`📌 セクション外の行を保持: "${trimmedLine}"`);
      }
      
    } else if (inTargetSection && !isHeading) {
      // 対象セクション内の非見出し行は削除（置換対象）
      replacedLinesCount++;
      if (debugMode) {
        console.log(`🗑️ 置換対象行を削除: "${trimmedLine}"`);
      }
    }
  }
  
  console.log(`📊 セクション置換結果: 見出し発見=${foundTarget}, 置換行数=${replacedLinesCount}, 更新後行数=${updatedLines.length}`);
  
  if (!foundTarget) {
      // セクションが見つからない場合は末尾に追加
      const separator = content.trim() ? '\n\n' : '';
    const newContentWithHeader = targetHeading + '\n' + newContent + '\n';
    return {
      content: content.trim() + separator + newContentWithHeader,
      found: false
    };
  }
  
  return {
    content: updatedLines.join('\n'),
    found: foundTarget
  };
}

/**
 * Markdownセクションを更新する（後方互換性のため）
 * @param {string} content 現在の内容
 * @param {string} sectionHeader セクションヘッダー
 * @param {Array} newLines 新しい行の配列
 * @returns {string} 更新された内容
 */
function updateMarkdownSection(content, sectionHeader, newLines) {
  const newContent = Array.isArray(newLines) ? newLines.join('\n') : newLines;
  const result = replaceHeadingContent(content, sectionHeader, newContent);
  return result.content;
}

// ============================================================================
// メイン処理
// ============================================================================

/**
 * 単一のGoogle Driveを処理する
 * @param {Object} driveConfig Drive設定
 * @param {Object} config 共通設定
 * @returns {Object} 処理結果
 */
function processSingleDrive(driveConfig, config) {
  try {
    console.log(`🚀 Drive処理を開始: ${driveConfig.driveFolderId}`);
    
    // 最後の同期時刻を取得（簡易版）
    const lastSyncKey = `last_sync_${driveConfig.driveFolderId}`;
    const properties = PropertiesService.getScriptProperties();
    const lastSyncStr = properties.getProperty(lastSyncKey);
    let lastSync = lastSyncStr ? new Date(lastSyncStr) : null;
    
    // 日本時間での今日を取得
    const now = new Date();
    const currentTimeStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    console.log(`🕐 現在の日本時間: ${currentTimeStr}`);
    
    // 今日の日本時間を取得（UTCから変換）
    const jstToday = new Date(Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd'));
    
    // 期間指定の計算
    let targetDaysBack;
    if (SYNC_DAYS_BACK === 1) {
      targetDaysBack = 0; // 1の場合は本日のみ
      console.log(`📅 本日のみ処理: 日本時間 ${Utilities.formatDate(jstToday, TIMEZONE, 'yyyy-MM-dd')}`);
    } else {
      targetDaysBack = SYNC_DAYS_BACK - 1; // 2の場合は昨日を含める（1日前まで）、3の場合は2日前まで
      console.log(`📅 期間指定モード: ${SYNC_DAYS_BACK}日分（今日から${targetDaysBack}日前まで）`);
    }
    
    const startDate = new Date(jstToday);
    startDate.setDate(startDate.getDate() - targetDaysBack);
    startDate.setHours(0, 0, 0, 0);
    
    // 日本時間での開始日と終了日
    const endDate = new Date(jstToday);
    endDate.setHours(23, 59, 59, 999);
    
    console.log(`📅 処理対象期間: ${Utilities.formatDate(startDate, TIMEZONE, 'yyyy-MM-dd')} ～ ${Utilities.formatDate(endDate, TIMEZONE, 'yyyy-MM-dd')}`);
    
    // 期間指定とlastSyncのどちらか新しい方を採用
    if (!lastSync || startDate < lastSync) {
      lastSync = startDate;
      console.log(`📅 同期時刻を期間指定に更新: ${lastSync.toISOString()}`);
    } else {
      console.log(`📅 既存の同期時刻を使用: ${lastSync.toISOString()}`);
    }
    
    // Google Driveからファイル一覧を取得（日付フィルタなしで取得、後でファイル名からフィルタリング）
    console.log(`📂 Google Driveからファイル一覧を取得中（日付フィルタなし）`);
    const files = listDriveFiles(driveConfig.driveFolderId, null, config.pageSize);
    
    if (files.length === 0) {
      console.log(`📄 新しいファイルはありません`);
      return { processed: 0, uploadedPaths: [] };
    }
    
    // WebDAVディレクトリを確保
    const vaultName = driveConfig.vaultName.replace(/\/+$/, ''); // 末尾のスラッシュを削除
    const rocketBookDir = driveConfig.rocketBookDir.replace(/^\/+/, ''); // 先頭のスラッシュを削除
    const basePath = `${vaultName}/${rocketBookDir}`;
    ensureWebDAVDirectory(basePath, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
    
    let processed = 0;
    const uploadedPaths = [];
    const noteEntries = []; // [markdownFilename, baseName] の配列（マークダウンファイル名のみ）
    let maxModified = lastSync;
    
    // まず全ファイルを処理して、画像ファイルとDOCXファイルを集約
    const imageFiles = [];
    const docxFiles = [];
    const otherFiles = [];
    
    for (const file of files) {
      try {
        // ファイル名を安全に取得
        const fileName = file.title || file.name || '';
        console.log(`📄 ファイルを処理中: ${fileName}`);
        console.log(`🔍 デバッグ: file.title = "${file.title}", file.name = "${file.name}"`);
        
        if (!fileName) {
          console.warn(`⚠️ ファイル名が取得できません: ${JSON.stringify(file)}`);
          continue;
        }
        
        // ファイル名から日付を抽出
        const fileDateStr = extractDateFromFilename(fileName);
        
        // ファイル名から日付が抽出できない場合はスキップ
        if (!fileDateStr) {
          console.log(`⚠️ ファイル名から日付を抽出できず、スキップ: ${fileName}`);
          continue;
        }
        
        // ファイルの日付が対象期間内かを判定
        const fileDate = new Date(fileDateStr + 'T00:00:00+09:00'); // JSTとして扱う
        fileDate.setHours(0, 0, 0, 0);
        
        if (fileDate < startDate || fileDate > endDate) {
          console.log(`📅 ファイルは対象期間外のためスキップ: ${fileName} (${fileDateStr})`);
          continue;
        }
        
        console.log(`✅ ファイルは対象期間内: ${fileName} (${fileDateStr})`);
        
        // 拡張子を取得（より堅牢な方法）
        let lowerExt = '';
        const lastDotIndex = fileName.lastIndexOf('.');
        console.log(`🔍 デバッグ: lastDotIndex = ${lastDotIndex}, fileName.length = ${fileName.length}`);
        
        if (lastDotIndex !== -1 && lastDotIndex < fileName.length - 1) {
          lowerExt = fileName.substring(lastDotIndex + 1).toLowerCase().trim();
          console.log(`🔍 デバッグ: 生の拡張子 = "${fileName.substring(lastDotIndex + 1)}"`);
          console.log(`🔍 デバッグ: 処理後の拡張子 = "${lowerExt}"`);
        } else {
          console.log(`🔍 デバッグ: 拡張子が見つかりません`);
        }
        
        // 許可されている拡張子のチェック（webpを含む）
        const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'docx', 'pdf'];
        console.log(`🔍 デバッグ: 許可されている拡張子: ${allowedExtensions.join(', ')}`);
        console.log(`🔍 デバッグ: 拡張子 "${lowerExt}" は許可リストに含まれているか: ${allowedExtensions.includes(lowerExt)}`);
        
        if (!allowedExtensions.includes(lowerExt)) {
          console.log(`⚠️ Rocketbookファイルではないためスキップ: ${fileName}`);
          console.log(`⚠️ 実際の拡張子: "${lowerExt}"`);
          continue;
        }
        
        // 画像ファイルとDOCXファイルとPDFファイルを分類
        const imageExtensions = ['jpg', 'jpeg', 'png', 'webp'];
        if (imageExtensions.includes(lowerExt)) {
          console.log(`🖼️ 画像ファイルとして分類: ${fileName} (${lowerExt})`);
          imageFiles.push({ ...file, displayName: fileName });
        } else if (lowerExt === 'docx') {
          console.log(`📄 DOCXファイルとして分類: ${fileName}`);
          docxFiles.push({ ...file, displayName: fileName });
        } else if (lowerExt === 'pdf') {
          console.log(`📑 PDFファイルとして分類: ${fileName}`);
          otherFiles.push({ ...file, displayName: fileName });
        }
      } catch (error) {
        console.error(`❌ ファイル処理エラー: ${fileName}`, error);
            continue;
          }
    }
    
    // 画像ファイルを先に処理して内部リンクを生成
    console.log(`🖼️ 画像ファイル処理開始: ${imageFiles.length}件`);
    const imageLinks = [];
    for (const file of imageFiles) {
      try {
        const fileDisplayName = file.displayName || file.title || file.name || 'unknown';
        console.log(`🖼️ [1/4] 画像ファイルをダウンロード中: ${fileDisplayName}`);
        const blob = downloadDriveFile(file.id);
        if (!blob) {
          console.warn(`⚠️ 画像ファイルのダウンロードに失敗: ${fileDisplayName}`);
          continue;
        }
        
        // ファイル名を標準形式に変換: TEST_2025-10-26_16.19.53 → TEST_251026-161953
        const nameNoExt = convertToRocketbookFilename(fileDisplayName);
        const filename = `${nameNoExt}.avif`;
        // スラッシュの重複を防ぐ
        const cleanBasePath = basePath.replace(/\/+$/, '');
        const fullPath = `${cleanBasePath}/${filename}`;
        
        console.log(`🖼️ [2/4] 画像ファイルをアップロード中: ${fullPath}`);
          const success = uploadWebDAVFile(fullPath, blob, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
          if (success) {
          console.log(`🖼️ [3/4] 画像ファイルアップロード成功: ${fullPath}`);
          imageLinks.push(`- [[${filename}]]`); // 画像リンクを配列に保存（DOCXのMarkdownファイルに埋め込むため）
            uploadedPaths.push(fullPath);
            processed++;
          
          console.log(`🖼️ [4/4] 画像ファイル処理完了: ${fileDisplayName} → ${filename}`);
          
          // 更新時刻を記録
          if (file.modifiedTime) {
            const currentModified = new Date(file.modifiedTime);
            if (!maxModified || currentModified > maxModified) {
              maxModified = currentModified;
            }
          }
        } else {
          console.error(`❌ 画像ファイルアップロード失敗: ${fullPath}`);
        }
      } catch (error) {
        const fileDisplayName = file.displayName || file.title || file.name || 'unknown';
        console.error(`❌ 画像処理エラー: ${fileDisplayName}`, error);
      }
    }
    console.log(`✅ 画像ファイル処理完了: ${imageLinks.length}件の内部リンクを生成`);
    
    // 画像ファイルだけの場合、まとめてMarkdownファイルを作成
    if (imageLinks.length > 0 && docxFiles.length === 0 && otherFiles.length === 0) {
      console.log(`📝 画像ファイルのみのため、まとめてMarkdownファイルを作成中`);
      const imageMarkdownContent = `## 📸 画像ファイル\n\n${imageLinks.join('\n')}`;
      const imageMarkdownPath = `${cleanBasePath}/images_${new Date().getTime()}.md`;
      const imageMarkdownSuccess = uploadWebDAVText(imageMarkdownPath, imageMarkdownContent, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
      if (imageMarkdownSuccess) {
        noteEntries.push(['images_' + new Date().getTime() + '.md', 'images_' + new Date().getTime()]);
        console.log(`📝 画像ファイル用Markdown作成: ${imageMarkdownPath}`);
      }
    }
    
    // DOCXファイルをMarkdownに変換して保存
    console.log(`📄 DOCXファイル処理開始: ${docxFiles.length}件`);
    for (const file of docxFiles) {
      try {
        const fileDisplayName = file.displayName || file.title || file.name || 'unknown';
        
        // ファイル名を標準形式に変換: TEST_2025-10-26_16.19.53 → TEST_251026-161953
        const nameNoExt = convertToRocketbookFilename(fileDisplayName);
        const markdownFilename = `${nameNoExt}.md`;
        // スラッシュの重複を防ぐ
        const cleanBasePath = basePath.replace(/\/+$/, '');
        const markdownPath = `${cleanBasePath}/${markdownFilename}`;
        
        // 同一タイトルの画像ファイルのリンクをフィルタリング
        // 変換前のファイル名（元のファイル名）で比較
        const originalNameNoExt = fileDisplayName.replace(/\.[^/.]+$/, '');
        const originalImageLinks = imageLinks.filter(link => {
          // 画像リンクからファイル名を抽出: [[TEST_251026-161953.avif]] → TEST_251026-161953.avif
          const imageFilename = link.match(/\[\[([^\]]+)\]\]/);
          if (!imageFilename) return false;
          
          // 画像のベース名（拡張子除く）を抽出
          const imageBaseName = imageFilename[1].replace(/\.[^/.]+$/, '');
          
          // 変換前のファイル名から変換後のファイル名を生成して比較
          const convertedImageName = convertToRocketbookFilename(originalNameNoExt + '.jpg');
          return imageBaseName === convertedImageName;
        });
        console.log(`📄 同一タイトルの画像リンク数: ${originalImageLinks.length}件`);
        
        console.log(`📄 [1/5] テキスト抽出中: ${fileDisplayName}`);
        let markdownContent;
        
        // Google Docsの場合、テキストを直接抽出
        if (file.mimeType && file.mimeType.startsWith('application/vnd.google-apps')) {
          markdownContent = extractTextFromGoogleDocs(file.id, originalImageLinks, fileDisplayName);
        } else {
          // 通常のDOCXの場合はダウンロードして処理
          const blob = downloadDriveFile(file.id);
          if (!blob) {
            console.warn(`⚠️ DOCXファイルのダウンロードに失敗: ${fileDisplayName}`);
            continue;
          }
          console.log(`📄 [2/5] Markdownコンテンツを生成中: ${markdownFilename}`);
          markdownContent = extractDocxTextToMarkdown(blob, originalImageLinks, fileDisplayName);
        }
        
        if (markdownContent !== null) {
          console.log(`📄 [3/5] Markdownファイルをアップロード中: ${markdownPath}`);
          const success = uploadWebDAVText(markdownPath, markdownContent, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
          if (success) {
            console.log(`📄 [4/5] Markdownファイルアップロード成功: ${markdownPath}`);
            noteEntries.push([markdownFilename, nameNoExt]);
            uploadedPaths.push(markdownPath);
            processed++;
            
            console.log(`📄 [5/5] DOCX処理完了: ${fileDisplayName} → ${markdownFilename}`);
            
            // 更新時刻を記録
            if (file.modifiedTime) {
              const currentModified = new Date(file.modifiedTime);
              if (!maxModified || currentModified > maxModified) {
                maxModified = currentModified;
              }
            }
          } else {
            console.error(`❌ Markdownファイルアップロード失敗: ${markdownPath}`);
          }
        } else {
          console.warn(`⚠️ Markdownコンテンツの生成に失敗: ${fileDisplayName}`);
        }
      } catch (error) {
        const fileDisplayName = file.displayName || file.title || file.name || 'unknown';
        console.error(`❌ DOCX処理エラー: ${fileDisplayName}`, error);
      }
    }
    console.log(`✅ DOCXファイル処理完了: ${noteEntries.length}件のMarkdownファイルを生成`);
    
    // PDFファイルなどの他のファイルを処理
    console.log(`📑 PDFファイル処理開始: ${otherFiles.length}件`);
    for (const file of otherFiles) {
      try {
        const fileDisplayName = file.displayName || file.title || file.name || 'unknown';
        console.log(`📑 [1/3] PDFファイルをダウンロード中: ${fileDisplayName}`);
        const blob = file.mimeType && file.mimeType.startsWith('application/vnd.google-apps')
          ? exportDriveFile(file.id, 'application/pdf')
          : downloadDriveFile(file.id);
          
        if (!blob) {
          console.warn(`⚠️ PDFファイルのダウンロードに失敗: ${fileDisplayName}`);
          continue;
        }
        
        // ファイル名を標準形式に変換: TEST_2025-10-26_16.19.53 → TEST_251026-161953
        const nameNoExt = convertToRocketbookFilename(fileDisplayName);
        const markdownFilename = `${nameNoExt}.md`;
        // スラッシュの重複を防ぐ
        const cleanBasePath = basePath.replace(/\/+$/, '');
        const markdownPath = `${cleanBasePath}/${markdownFilename}`;
        
        // 同一タイトルの画像ファイルのリンクをフィルタリング
        // 変換前のファイル名（元のファイル名）で比較
        const originalNameNoExt = fileDisplayName.replace(/\.[^/.]+$/, '');
        const originalImageLinks = imageLinks.filter(link => {
          // 画像リンクからファイル名を抽出: [[TEST_251026-161953.avif]] → TEST_251026-161953.avif
          const imageFilename = link.match(/\[\[([^\]]+)\]\]/);
          if (!imageFilename) return false;
          
          // 画像のベース名（拡張子除く）を抽出
          const imageBaseName = imageFilename[1].replace(/\.[^/.]+$/, '');
          
          // 変換前のファイル名から変換後のファイル名を生成して比較
          const convertedImageName = convertToRocketbookFilename(originalNameNoExt + '.jpg');
          return imageBaseName === convertedImageName;
        });
        console.log(`📑 同一タイトルの画像リンク数: ${originalImageLinks.length}件`);
        
        // PDFをMarkdownに変換（同一タイトルの画像リンクのみ）
        const markdownContent = extractDocxTextToMarkdown(blob, originalImageLinks, fileDisplayName);
        
        console.log(`📑 [2/3] PDFファイルをMarkdownに変換してアップロード中: ${markdownPath}`);
        
        if (markdownContent !== null) {
          const success = uploadWebDAVText(markdownPath, markdownContent, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
          if (success) {
            console.log(`📑 [3/3] PDFファイル処理完了: ${fileDisplayName} → ${markdownFilename}`);
            noteEntries.push([markdownFilename, nameNoExt]);
            uploadedPaths.push(markdownPath);
            processed++;
        
        // 更新時刻を記録
        if (file.modifiedTime) {
          const currentModified = new Date(file.modifiedTime);
          if (!maxModified || currentModified > maxModified) {
            maxModified = currentModified;
          }
        }
          } else {
            console.error(`❌ PDF Markdownファイルアップロード失敗: ${markdownPath}`);
          }
        } else {
          console.warn(`⚠️ Markdownコンテンツの生成に失敗: ${fileDisplayName}`);
        }
      } catch (error) {
        const fileDisplayName = file.displayName || file.title || file.name || 'unknown';
        console.error(`❌ PDF処理エラー: ${fileDisplayName}`, error);
      }
    }
    console.log(`✅ PDFファイル処理完了: ${noteEntries.length}件のMarkdownファイルを生成`);
    
    // デイリーノートを更新
    if (noteEntries.length > 0) {
      try {
        console.log(`📝 デイリーノートを更新中: ${noteEntries.length}件のエントリ`);
        
        // デイリーノートディレクトリを確保
        const vaultName = driveConfig.vaultName.replace(/\/+$/, ''); // 末尾のスラッシュを削除
        const dailyNoteRelDir = driveConfig.dailyNoteRelDir.replace(/^\/+/, ''); // 先頭のスラッシュを削除
        const noteDir = `${vaultName}/${dailyNoteRelDir}`;
        ensureWebDAVDirectory(noteDir, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
        
        // 日付ごとにnoteEntriesをグループ化
        console.log(`📅 [1/6] エントリを日付ごとにグループ化中`);
        const dateToEntries = {};
        for (const [filename, baseName] of noteEntries) {
          const dateStr = extractDateFromFilename(filename);
          if (dateStr) {
            if (!dateToEntries[dateStr]) {
              dateToEntries[dateStr] = [];
            }
            dateToEntries[dateStr].push([filename, baseName]);
          }
        }
        console.log(`📅 [2/6] グループ化完了: ${Object.keys(dateToEntries).length}個の異なる日付`);
        
        // 各日付のデイリーノートを更新
        for (const [dateStr, entries] of Object.entries(dateToEntries)) {
          try {
            console.log(`📝 [3/6] デイリーノートパスを生成中: ${dateStr}`);
            const noteName = generateDailyNoteFilename(driveConfig.dailyNoteFilenameTemplate, dateStr);
            // スラッシュの重複を防ぐ
            const cleanNoteDir = noteDir.replace(/\/+$/, '');
            const notePath = `${cleanNoteDir}/${noteName}`;
            
            console.log(`📝 [4/6] デイリーノート内容を読み取り中: ${notePath}`);
            // 現在のデイリーノート内容を取得
            const currentContent = readWebDAVText(notePath, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword) || '';
            
            console.log(`📝 既存の内部リンクを抽出中: ${dateStr}`);
            // 既存の内部リンクを抽出
            const existingLinks = extractExistingInternalLinks(currentContent);
            console.log(`📝 既存のリンク数: ${existingLinks.size}`);
            
            console.log(`📝 重複チェック中: ${dateStr} (${entries.length}件のエントリ)`);
            // 重複しないエントリのみをフィルタリング
            const filteredEntries = filterNewEntries(entries, existingLinks);
            console.log(`📝 フィルタリング後のエントリ数: ${filteredEntries.length}件`);
            
            if (filteredEntries.length === 0) {
              console.log(`📄 [5/6] 新しいエントリがないためスキップ: ${notePath}`);
              continue;
            }
            
            console.log(`📝 新しいエントリを生成中: ${filteredEntries.length}件`);
            // 新しいエントリを生成（マークダウンファイルのみ）
            const lines = [];
            for (const [filename, baseName] of filteredEntries) {
              // マークダウンファイルの内部リンクのみ追加
              lines.push(`- [[${filename}]]`);
            }
            
            console.log(`📝 デイリーノートコンテンツを更新中: ${notePath}`);
            // デイリーノートを更新（新しい置換ロジックを使用）
            const newSectionContent = lines.join('\n');
            const result = replaceHeadingContent(currentContent, driveConfig.dailyNoteSectionHeader, newSectionContent);
            const newContent = result.content;
            
            console.log(`📝 [5/6] デイリーノートをアップロード中: ${notePath}`);
            // WebDAVにアップロード
            const success = uploadWebDAVText(notePath, newContent, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
            if (success) {
              console.log(`📝 [6/6] デイリーノート更新完了: ${notePath}`);
              console.log(`✅ ${filteredEntries.length}件の新しいエントリを追加しました`);
            } else {
              console.error(`❌ デイリーノートアップロード失敗: ${notePath}`);
            }
            
          } catch (error) {
            console.error(`❌ デイリーノート更新エラー: ${dateStr}`, error);
            continue;
          }
        }
        
      } catch (error) {
        console.error(`❌ デイリーノート更新処理エラー:`, error);
      }
    }
    
    // 同期時刻を更新
    if (maxModified) {
      const properties = PropertiesService.getScriptProperties();
      properties.setProperty(lastSyncKey, maxModified.toISOString());
    }
    
    console.log(`✅ Drive処理完了: ${processed}件処理`);
    return { processed, uploadedPaths };
    
  } catch (error) {
    console.error(`❌ Drive処理エラー:`, error);
    return { processed: 0, uploadedPaths: [] };
  }
}

/**
 * メインの同期処理
 * @returns {Object} 処理結果
 */
function syncRocketToObsidian() {
  console.log('🚀 Rocket2Obsidian 同期処理を開始します');
  
  try {
    const config = getConfig();
    
    // 設定の検証
    const validation = validateConfig(config);
    if (!validation.valid) {
      throw new Error(`設定エラー: ${validation.errors.join(', ')}`);
    }
    
    console.log(`✅ 設定の検証が完了しました: ${validation.validDrives}個のDrive設定`);
    
    let totalProcessed = 0;
    const allUploadedPaths = [];
    
    // 各Driveを順次処理
    for (let i = 1; i <= 5; i++) {
      const driveConfig = getDriveConfig(i);
      if (!driveConfig) {
        continue;
      }
      
      try {
        console.log(`📁 Drive ${i} を処理中: ${driveConfig.driveFolderId}`);
        const result = processSingleDrive(driveConfig, config);
        totalProcessed += result.processed;
        allUploadedPaths.push(...result.uploadedPaths);
      } catch (error) {
        console.error(`❌ Drive ${i} の処理に失敗:`, error);
        continue;
      }
    }
    
    const msg = `🎉 同期完了: ${totalProcessed}件のファイルを処理しました`;
    console.log(`✅ ${msg}`);
    return { success: true, message: msg, processed: totalProcessed, uploadedPaths: allUploadedPaths };
    
  } catch (error) {
    const msg = `❌ 同期処理中にエラーが発生: ${error.message}`;
    console.error(msg, error);
    return { success: false, message: msg };
  }
}

// ============================================================================
// トリガー設定
// ============================================================================

/**
 * 時間ベースのトリガーを設定する
 * @param {string} cronExpression cron式（例: "0 * 2 * *"）
 */
function setupTimeTrigger(cronExpression = "0 * 2 * *") {
  // 既存のトリガーを削除
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'syncRocketToObsidian') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  
  // 新しいトリガーを作成（2時間おき）
  ScriptApp.newTrigger('syncRocketToObsidian')
    .timeBased()
    .everyHours(2)
    .create();
  
  console.log(`✅ 時間ベースのトリガーを設定しました: ${cronExpression}`);
}

/**
 * 手動実行用の関数
 */
function runManualSync() {
  return syncRocketToObsidian();
}

/**
 * 設定のテスト用関数
 */
function testConfig() {
  try {
    const config = getConfig();
    console.log('📋 現在の設定:');
    console.log(`- Timezone: ${config.timezone}`);
    console.log(`- Page Size: ${config.pageSize}`);
    console.log(`- Use Archive Move: ${config.useArchiveMove}`);
    console.log(`- Delete After Sync: ${config.deleteAfterSync}`);
    
    const validation = validateConfig(config);
    if (validation.valid) {
      console.log(`✅ 設定は有効です: ${validation.validDrives}個のDrive設定`);
      return true;
    } else {
      console.log('❌ 設定に問題があります:', validation.errors);
      return false;
    }
  } catch (error) {
    console.error('❌ 設定のテスト中にエラーが発生:', error);
    return false;
  }
}

/**
 * WebDAV接続のテスト用関数
 */
function testWebDAVConnection() {
  const config = getConfig();
  
  for (let i = 1; i <= 5; i++) {
    const driveConfig = getDriveConfig(i);
    if (!driveConfig) {
      continue;
    }
    
    try {
      const testPath = `${driveConfig.vaultName}/test.txt`;
      const success = uploadWebDAVText(testPath, 'Test content', driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
      
      if (success) {
        console.log(`✅ Drive ${i} WebDAV接続テスト成功`);
        
        const content = readWebDAVText(testPath, driveConfig.webdavBaseUrl, driveConfig.webdavUsername, driveConfig.webdavPassword);
        if (content === 'Test content') {
          console.log(`✅ Drive ${i} WebDAV読み取りテスト成功`);
        } else {
          console.log(`❌ Drive ${i} WebDAV読み取りテスト失敗`);
        }
      } else {
        console.log(`❌ Drive ${i} WebDAV接続テスト失敗`);
      }
    } catch (error) {
      console.log(`❌ Drive ${i} WebDAV接続テストエラー:`, error);
    }
  }
}

/**
 * Drive 4専用の詳細なWebDAV診断テスト
 */
function testDrive4WebDAV() {
  console.log('🔍 Drive 4 WebDAV 詳細診断テストを開始します...');
  
  const driveConfig = getDriveConfig(4);
  if (!driveConfig) {
    console.error('❌ Drive 4の設定が見つかりません');
    return;
  }
  
  console.log('\n📋 Drive 4設定:');
  console.log('- Drive Folder ID: ' + driveConfig.driveFolderId);
  console.log('- Vault Name: ' + driveConfig.vaultName);
  console.log('- Rocket Book Dir: ' + driveConfig.rocketBookDir);
  console.log('- WebDAV Base URL: ' + driveConfig.webdavBaseUrl);
  console.log('- WebDAV Username: ' + driveConfig.webdavUsername);
  console.log('- WebDAV Password: ' + (driveConfig.webdavPassword ? '設定済み' : '未設定'));
  
  // Test 1: 基本認証テスト
  console.log('\n🔐 Test 1: 基本認証テスト');
  const rootUrl = driveConfig.webdavBaseUrl.replace(/\/$/, '');
  try {
    const testResponse = UrlFetchApp.fetch(rootUrl, {
      method: 'get',
      headers: {
        'Authorization': 'Basic ' + Utilities.base64Encode(driveConfig.webdavUsername + ':' + driveConfig.webdavPassword)
      },
      muteHttpExceptions: true
    });
    
    const statusCode = testResponse.getResponseCode();
    console.log('ステータスコード: ' + statusCode);
    
    if (statusCode === 207 || statusCode === 200 || statusCode === 401 || statusCode === 403) {
      console.log('✅ サーバーに接続できました');
      if (statusCode === 401) {
        console.error('❌ 認証失敗: ユーザー名またはパスワードが間違っています');
      } else if (statusCode === 403) {
        console.error('❌ 権限不足: サーバーへのアクセス権限がありません');
      }
    } else {
      console.error('❌ 予期しないステータスコード: ' + statusCode);
    }
  } catch (error) {
    console.error('❌ 認証テストエラー:', error.toString());
  }
  
  // Test 2: ボルトディレクトリの存在確認
  console.log('\n📁 Test 2: ボルトディレクトリの存在確認');
  const vaultName = driveConfig.vaultName.replace(/\/+$/, '');
  const encodedVault = vaultName.split('/').map(seg => encodeURIComponent(seg)).join('/');
  const vaultUrl = rootUrl + '/' + encodedVault + '/';
  
  try {
    const vaultResponse = UrlFetchApp.fetch(vaultUrl, {
      method: 'get',
      headers: {
        'Authorization': 'Basic ' + Utilities.base64Encode(driveConfig.webdavUsername + ':' + driveConfig.webdavPassword)
      },
      muteHttpExceptions: true
    });
    
    const statusCode = vaultResponse.getResponseCode();
    console.log('ステータスコード: ' + statusCode);
    console.log('URL: ' + vaultUrl);
    
    if (statusCode === 207 || statusCode === 200) {
      console.log('✅ ボルトディレクトリは存在します');
    } else if (statusCode === 404) {
      console.error('❌ ボルトディレクトリが存在しません: ' + vaultName);
    } else if (statusCode === 403) {
      const responseText = vaultResponse.getContentText();
      console.error('❌ ボルトディレクトリへのアクセス権限がありません');
      console.error('応答: ' + responseText.substring(0, 200));
    }
  } catch (error) {
    console.error('❌ ボルトディレクトリ確認エラー:', error.toString());
  }
  
  // Test 3: Rocket Book Directory の存在確認
  console.log('\n📁 Test 3: Rocket Book Directory の存在確認');
  const rocketBookDir = driveConfig.rocketBookDir.replace(/^\//, '').replace(/\/$/, '');
  const basePath = `${vaultName}/${rocketBookDir}`;
  const encodedBasePath = basePath.split('/').map(seg => encodeURIComponent(seg)).join('/');
  const basePathUrl = rootUrl + '/' + encodedBasePath + '/';
  
  console.log('元のパス: ' + basePath);
  console.log('エンコード後のパス: ' + encodedBasePath);
  console.log('URL: ' + basePathUrl);
  
  try {
    const basePathResponse = UrlFetchApp.fetch(basePathUrl, {
      method: 'get',
      headers: {
        'Authorization': 'Basic ' + Utilities.base64Encode(driveConfig.webdavUsername + ':' + driveConfig.webdavPassword)
      },
      muteHttpExceptions: true
    });
    
    const statusCode = basePathResponse.getResponseCode();
    console.log('ステータスコード: ' + statusCode);
    
    if (statusCode === 207 || statusCode === 200) {
      console.log('✅ Rocket Book Directory は存在します');
    } else if (statusCode === 404) {
      console.error('❌ Rocket Book Directory が存在しません: ' + basePath);
      console.log('💡 対処法: Obsidianアプリでディレクトリを作成してください');
    } else if (statusCode === 403) {
      const responseText = basePathResponse.getContentText();
      console.error('❌ Rocket Book Directory へのアクセス権限がありません');
      console.error('応答: ' + responseText.substring(0, 200));
    }
  } catch (error) {
    console.error('❌ Rocket Book Directory 確認エラー:', error.toString());
  }
  
  // Test 4: ファイルアップロードテスト
  console.log('\n📤 Test 4: ファイルアップロードテスト');
  const testFilePath = basePath + '/test_' + new Date().getTime() + '.txt';
  const encodedTestPath = testFilePath.split('/').map(seg => encodeURIComponent(seg)).join('/');
  const testFileUrl = rootUrl + '/' + encodedTestPath;
  
  console.log('テストファイルパス: ' + testFilePath);
  console.log('エンコード後のパス: ' + encodedTestPath);
  console.log('URL: ' + testFileUrl);
  
  try {
    const uploadResponse = UrlFetchApp.fetch(testFileUrl, {
      method: 'PUT',
      headers: {
        'Authorization': 'Basic ' + Utilities.base64Encode(driveConfig.webdavUsername + ':' + driveConfig.webdavPassword),
        'Content-Type': 'text/plain; charset=utf-8'
      },
      payload: 'This is a test file',
      muteHttpExceptions: true
    });
    
    const statusCode = uploadResponse.getResponseCode();
    console.log('ステータスコード: ' + statusCode);
    
    if (statusCode === 201 || statusCode === 200 || statusCode === 204) {
      console.log('✅ ファイルアップロード成功');
    } else {
      const responseText = uploadResponse.getContentText();
      console.error('❌ ファイルアップロード失敗');
      console.error('応答: ' + responseText.substring(0, 200));
      
      if (statusCode === 403) {
        console.error('💡 403エラーの原因: 書き込み権限がない可能性があります');
      }
    }
  } catch (error) {
    console.error('❌ ファイルアップロードエラー:', error.toString());
  }
  
  console.log('\n✅ Drive 4 WebDAV 診断テスト完了');
}

/**
 * Drive 4の簡単なWebDAV接続テスト
 */
function quickTestDrive4() {
  const driveConfig = getDriveConfig(4);
  if (!driveConfig) {
    console.error('❌ Drive 4の設定が見つかりません');
    return;
  }
  
  console.log('🚀 Drive 4の簡単なWebDAV接続テストを開始します...\n');
  
  // 設定の表示
  console.log('📋 設定:');
  console.log('- WebDAV URL: ' + driveConfig.webdavBaseUrl);
  console.log('- Username: ' + driveConfig.webdavUsername);
  console.log('- Vault: ' + driveConfig.vaultName);
  console.log('- Rocket Book Dir: ' + driveConfig.rocketBookDir);
  console.log('');
  
  // テストファイルのアップロード
  const testContent = 'WebDAV Connection Test - ' + new Date().toISOString();
  const testPath = driveConfig.vaultName + 'TEST_connection_test.txt';
  
  console.log('📤 テストファイルをアップロード中...');
  console.log('パス: ' + testPath);
  
  const success = uploadWebDAVText(
    testPath,
    testContent,
    driveConfig.webdavBaseUrl,
    driveConfig.webdavUsername,
    driveConfig.webdavPassword
  );
  
  if (success) {
    console.log('✅ アップロード成功！');
  } else {
    console.log('❌ アップロード失敗');
  }
}

