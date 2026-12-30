// UI dictionary. P0: English + Japanese. Malay (ms) is P1: same keys, falls back to English.
export const DICT = {
  en: {
    banner: 'DEMO / SYNTHETIC DATA / NO LIVE API / NOT CERTIFICATION DECISION',
    bannerSub: 'Fictional companies and documents only. Do not enter real customer data. Data stays in this browser (localStorage) and is not a secure store.',
    title: 'Onboarding Studio', version: 'v0.1 prototype',
    operator: 'Demo Operator (simulator): acting as', org: 'Organisation', reset: 'Reset demo data', resetConfirm: 'Click again to confirm reset',
    nav: { 'UI-01': 'Welcome / Company & Facility', 'UI-02': 'Data Discovery', 'UI-03': 'Import Center', 'UI-04': 'Classify & Extract', 'UI-05': 'Data Quality Review', 'UI-06': 'Relationship Mapping', 'UI-07': 'Publish & Activate', 'UI-08': 'Migration Console' },
    where: 'You are here', next: 'Next step', open: 'Open items', why: 'Why you cannot continue', fix: 'How to fix',
    save: 'Save draft', confirm: 'Confirm', saved: 'Saved', approve: 'Approve', reason: 'Reason', required: 'required',
    legalName: 'Legal name (fictional)', category: 'Business category', contact: 'Onboarding contact', language: 'Working language',
    facilities: 'Facilities', facName: 'Facility name', facType: 'Facility type', address: 'Address (fictional)', addFacility: 'Add facility', status: 'Status',
    resumeNote: 'Progress is saved automatically. You can leave at any time and resume here.', lastSaved: 'Last saved',
    sources: 'Where is the data kept?', kinds: 'Which data first?', owners: 'Data owners (people)', range: 'Range (e.g. active suppliers only)', firstScope: 'First migration scope',
    simulated: 'SIMULATED', simulatedNote: 'No live connection. Drive / Dropbox are simulated in v0.1 (no OAuth).',
    approveScope: 'Approve scope (Org Admin)', simulateSync: 'Simulate folder sync', simulateFail: 'Simulate a sync failure',
    upload: 'Upload CSV / XLSX', uploadHint: 'Allowed: .csv (UTF-8), .xlsx without macros. Max 2 MB CSV / 5 MB XLSX. Synthetic data only.',
    useSample: 'Import built-in sample CSV', dlCsv: 'Download sample CSV', dlXlsx: 'Download sample XLSX',
    pdfSamples: 'PDF samples (simulated extraction)', pdfNote: 'Text of fictional sample PDFs is read by simple rules. No OCR, no AI. Uploaded PDFs are not parsed in v0.1.', runExtract: 'Run simulated extraction',
    manual: 'Manual entry', entityType: 'Record type', addManual: 'Add as staged record',
    jobs: 'Import jobs', reimportOf: 'Re-import of (optional)', reimportReason: 'Reason for re-import',
    mapping: 'Field mapping', sourceHeader: 'Source column', target: 'MERANTI field', unmapped: '(ignore)', confirmMapping: 'Confirm mapping and stage records',
    selectJob: 'Job', noJobs: 'No import jobs yet. Start in Import Center.',
    field: 'Field', value: 'Value', source: 'Source', method: 'Method', uncertainty: 'Uncertainty', edit: 'Edit', saveEdit: 'Save change',
    original: 'Original (source row / page)', issues: 'Issues', verify: 'QA verify', reject: 'Reject', defer: 'Defer', reopen: 'Reopen',
    filter: 'Show', all: 'All', resolveAs: 'Decide', location: 'Where in the source?',
    rel: 'Relationships', from: 'From', to: 'To', skuCoverage: 'SKU BOM coverage', ingredients: 'Ingredients', apps: 'Applications', coverage: 'Coverage', confirmComplete: 'Confirm BOM is complete',
    unknownNote: '"Unknown" means we do not have enough BOM data. It never means "no impact".',
    diff: 'Diff preview by dependency group', heApprove: 'HE approve', heApproveAll: 'HE approve all QA-verified', publish: 'Publish', publishNote: 'Publishes HE-approved records to the fixture domain (not the main MERANTI store). Each dependency group is all-or-nothing.',
    tasks: 'Tasks', completeTask: 'Complete task', activated: 'Onboarding Activated', notActivated: 'Not activated yet: complete the first task.', firstValue: 'First Value recorded',
    simulateFailure: 'Simulate a write failure in the next publish', notReady: 'Not ready',
    history: 'Job history', retry: 'Retry', cancel: 'Cancel job', runs: 'Publish runs', changes: 'Change events', reversals: 'Reversals', requestReversal: 'Request reversal', approveReversal: 'Approve reversal',
    published: 'Published records', export: 'Export certificates (CSV)', audit: 'Audit log (browser, not tamper-proof)', verifyChain: 'Verify hash chain', reimport: 'Re-import',
    denied: 'Not allowed', yourRole: 'Your role here',
    none: 'None', count: 'Count', go: 'Go',
  },
  ja: {
    banner: 'DEMO / SYNTHETIC DATA / NO LIVE API / NOT CERTIFICATION DECISION',
    bannerSub: '架空の企業・文書のみです。実顧客データは入力しないでください。データはこのブラウザ（localStorage）にのみ保存され、安全な保管庫ではありません。',
    title: 'Onboarding Studio', version: 'v0.1 プロトタイプ',
    operator: 'Demo Operator（シミュレーター）: 操作中の架空ユーザー', org: '組織', reset: 'デモデータをリセット', resetConfirm: 'もう一度押すとリセットします',
    nav: { 'UI-01': 'ようこそ / 会社・施設', 'UI-02': 'データ棚卸し', 'UI-03': '取込センター', 'UI-04': '分類・抽出', 'UI-05': 'データ品質レビュー', 'UI-06': '関係マッピング', 'UI-07': '公開・有効化', 'UI-08': '移行コンソール' },
    where: '現在位置', next: '次の一手', open: '未対応件数', why: '進めない理由', fix: '修正方法',
    save: '下書き保存', confirm: '確定', saved: '保存しました', approve: '承認', reason: '理由', required: '必須',
    legalName: '正式名称（架空）', category: '事業区分', contact: 'オンボーディング担当者', language: '作業言語',
    facilities: '施設', facName: '施設名', facType: '施設種別', address: '所在地（架空）', addFacility: '施設を追加', status: '状態',
    resumeNote: '進捗は自動保存されます。いつでも離れて、ここから再開できます。', lastSaved: '最終保存',
    sources: 'データの保管元', kinds: '最初に移すデータ', owners: 'データ担当者', range: '対象範囲（例：取引中のサプライヤーのみ）', firstScope: '初回移行スコープ',
    simulated: 'シミュレーション', simulatedNote: '実接続はありません。v0.1 の Drive / Dropbox は模擬です（OAuthなし）。',
    approveScope: 'スコープを承認（Org Admin）', simulateSync: 'フォルダ同期を模擬実行', simulateFail: '同期失敗を模擬する',
    upload: 'CSV / XLSX をアップロード', uploadHint: '許可：.csv（UTF-8）、マクロなし .xlsx。上限 CSV 2MB / XLSX 5MB。架空データのみ。',
    useSample: '内蔵サンプルCSVを取り込む', dlCsv: 'サンプルCSVをダウンロード', dlXlsx: 'サンプルXLSXをダウンロード',
    pdfSamples: 'PDFサンプル（抽出は模擬）', pdfNote: '架空サンプルPDFのテキストを単純なルールで読み取ります。OCR・AIは使いません。v0.1ではアップロードしたPDFは解析しません。', runExtract: '模擬抽出を実行',
    manual: '手入力', entityType: 'レコード種別', addManual: 'Staging に追加',
    jobs: '取込ジョブ', reimportOf: '再取込の元ジョブ（任意）', reimportReason: '再取込の理由',
    mapping: '項目マッピング', sourceHeader: '元の列', target: 'MERANTI項目', unmapped: '（取り込まない）', confirmMapping: 'マッピングを確定して Staging へ',
    selectJob: 'ジョブ', noJobs: 'まだ取込ジョブがありません。取込センターから始めてください。',
    field: '項目', value: '値', source: '出典', method: '抽出方法', uncertainty: '不確実性', edit: '修正', saveEdit: '修正を保存',
    original: '原本（元の行 / ページ）', issues: '検出事項', verify: 'QA検証', reject: '却下', defer: '保留', reopen: '再オープン',
    filter: '表示', all: 'すべて', resolveAs: '判断', location: '原本のどこにありますか？',
    rel: '関係', from: '起点', to: '対象', skuCoverage: 'SKUのBOM網羅状況', ingredients: '原材料', apps: '申請', coverage: '網羅', confirmComplete: 'BOMが網羅済みと確認',
    unknownNote: '「Unknown」はBOMデータが足りないという意味です。「影響なし」ではありません。',
    diff: '依存グループ別の差分プレビュー', heApprove: 'HE承認', heApproveAll: 'QA検証済みをすべてHE承認', publish: '公開（Publish）', publishNote: 'HE承認済みレコードをFixture Domainへ反映します（MERANTI本体のStoreではありません）。依存グループ単位で全部成功か全部取消です。',
    tasks: 'タスク', completeTask: 'タスクを完了', activated: 'オンボーディング有効化済み', notActivated: '未有効化：最初のタスクを完了してください。', firstValue: 'First Value 記録',
    simulateFailure: '次の公開で書込失敗を模擬する', notReady: '未準備',
    history: 'ジョブ履歴', retry: '再試行', cancel: 'ジョブ取消', runs: '公開履歴', changes: '変更イベント', reversals: '取消（Reversal）', requestReversal: '取消を申請', approveReversal: '取消を承認',
    published: '公開済みレコード', export: '証明書をCSV出力', audit: '監査ログ（ブラウザ内・改ざん防止ではありません）', verifyChain: 'ハッシュ連鎖を検証', reimport: '再取込',
    denied: '権限がありません', yourRole: 'この組織でのロール',
    none: 'なし', count: '件数', go: '移動',
  },
  ms: { /* P1: Malay UI. Keys fall back to English until translated. */ nav: {} },
};

export const STATUS_LABELS = {
  ja: {
    draft: '下書き', confirmed: '確定', created: '作成', uploaded: 'アップロード済', parsing: '解析中', parsed: '解析済（マッピング待ち）', staged: 'Staging済', needs_review: '要レビュー', ready_to_publish: '公開準備完了', published: '公開済', partially_published: '一部公開', failed: '失敗', cancelled: '取消', superseded: '置換済',
    validation_pending: '検証待ち', needs_correction: '要修正', needs_human_review: '要判断', qa_verified: 'QA検証済', he_approved: 'HE承認済', rejected: '却下', deferred: '保留', merged: '統合済',
    verified: 'Verified', proposed: '提案', unresolved: 'Unresolved', unknown: 'Unknown', reversed: '取消済', active: '有効', reversal_requested: '取消申請中', open: '未完了', done: '完了', impacted: '影響あり', not_impacted: '影響なし（網羅確認済）',
    approved_for_use: '使用承認', re_evaluation_required: '再評価が必要', confirmed_complete: '網羅確認済', valid: '有効', expired_retained: '期限切れ（記録として保持）', requested: '申請中',
  },
};

export const ROLE_LABELS = {
  en: { org_admin: 'Organization Admin', procurement: 'Procurement / R&D', qa: 'QA / Halal Operations', he: 'Halal Executive (HE)', supplier_qa: 'Supplier QA (P1)' },
  ja: { org_admin: '組織管理者', procurement: '調達 / R&D', qa: 'QA / ハラール業務', he: 'ハラール・エグゼクティブ（HE）', supplier_qa: 'サプライヤーQA（P1）' },
};

export const ISSUE_JA = {
  REQUIRED_MISSING: '必須項目が空です', DATE_INVALID: '日付が不正です', DATE_RANGE_INVALID: '開始日が終了日より後です', CERT_EXPIRED: '証明書の期限切れ（有効な証拠としては使えません）',
  CERT_EXPIRING_SOON: '60日以内に期限切れ', PROVENANCE_MISSING: '出典（原本上の位置）が未確認', INSTRUCTION_LIKE_TEXT: '文書内に命令のような文があります（データとして扱い、何も実行していません）',
  DUPLICATE_IN_JOB: '同じ取込内の重複候補', DUPLICATE_MASTER: '既存のマスターに登録済み', FUZZY_MATCH: '名前が似ている候補', REVISION_CANDIDATE: '既存証明書の改訂候補', MATCHES_REVERSED: '取消済みレコードと一致',
  SUPPLIER_PRODUCT_MISMATCH: 'サプライヤーと製品が一致しません', SKU_UNKNOWN: '製品マスターにないSKU', BOM_INGREDIENT_MISSING: 'BOMの原材料が存在しません', XLSX_FORMULA_NOT_EVALUATED: '数式セルは評価していません',
};

export const RESOLUTION_LABELS = {
  en: { merge_into: 'Merge into the other record', merge_into_existing: 'Merge into existing master record', keep_distinct: 'Keep as different', treat_as_revision: 'Treat as new version (re-evaluate)', acknowledge_expired: 'Keep as expired evidence (not valid)', source_confirmed: 'I confirmed the source location' },
  ja: { merge_into: 'もう一方に統合', merge_into_existing: '既存マスターに統合', keep_distinct: '別物として扱う', treat_as_revision: '新しい版として扱う（再評価）', acknowledge_expired: '期限切れ証拠として保持（有効扱いしない）', source_confirmed: '原本上の位置を確認した' },
};

export const ERROR_JA = {
  NOT_A_MEMBER: 'この組織のメンバーではありません。', ROLE_NOT_PERMITTED: 'このロールでは実行できません。', OBJECT_OUTSIDE_TENANT: '他の組織のデータにはアクセスできません。', SEGREGATION_OF_DUTIES: '職務分離のため、同じ人は両方の操作を行えません。',
  OPERATOR_NOT_TENANT_USER: 'Demo Operator は組織データの権限を持ちません。', DUPLICATE_JOB: '同じファイルは取込済みです。意図的な場合は理由を付けて再取込してください。', PARSE_FAILED: 'ファイルを解析できませんでした。データは変更していません。',
  REASON_REQUIRED: '理由を入力してください。', BLOCKING_ISSUES: '未解決の検出事項があります。', NOT_QA_VERIFIED: 'QA検証が先に必要です。', HASH_MISMATCH: 'QA検証後にデータが変わっています。', NOTHING_TO_PUBLISH: '公開できるHE承認済みレコードがありません。',
  REVERSAL_BLOCKED: '依存しているレコードがあるため取消できません。', ITEMS_UNCHECKED: 'すべての項目を確認してください。', SCOPE_INCOMPLETE: '保管元とデータ種類を1つ以上選んでください。', MISSING_FIELDS: '必須項目が未入力です。',
  LOCATION_REQUIRED: '原本上の位置を入力してください。', CONNECTOR_FAILED: '同期失敗（模擬）。移行コンソールから再試行できます。', NEEDS_NEW_FILE: '修正したファイルを新しく取り込んでください。', BAD_STATE: 'この状態では実行できません。', MAPPING_INCOMPLETE: 'サプライヤー列か原材料列をマッピングしてください。', MAPPING_CONFLICT: '2つの列が同じ項目に割り当てられています。', NO_CHANGE: '変更がありません。',
};

export function makeT(lang) {
  const d = DICT[lang] || DICT.en;
  const t = (k) => k.split('.').reduce((o, p) => o?.[p], d) ?? k.split('.').reduce((o, p) => o?.[p], DICT.en) ?? k;
  t.status = (s) => (lang === 'ja' && STATUS_LABELS.ja[s]) || String(s || '').replace(/_/g, ' ');
  t.role = (r) => (ROLE_LABELS[lang] || ROLE_LABELS.en)[r] || r;
  t.issue = (code, desc) => (lang === 'ja' && ISSUE_JA[code] ? `${ISSUE_JA[code]}（${desc}）` : desc);
  t.resolution = (r) => (RESOLUTION_LABELS[lang] || RESOLUTION_LABELS.en)[r] || r;
  t.error = (res) => (lang === 'ja' && ERROR_JA[res.code] ? `${ERROR_JA[res.code]} [${res.code}]` : `${res.reason || res.code} [${res.code}]`);
  t.date = (iso) => { if (!iso) return '—'; const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso); return isNaN(d) ? iso : new Intl.DateTimeFormat(lang === 'ja' ? 'ja-JP' : 'en-GB', iso.length === 10 ? { dateStyle: 'medium', timeZone: 'UTC' } : { dateStyle: 'medium', timeStyle: 'short' }).format(d); };
  t.lang = lang;
  return t;
}
