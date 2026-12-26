export type Scenario = {
  id: string; title: string; en: string; sourceA: string; sourceB: string; hint: string; hintEn: string;
  split: boolean; offset: boolean; dateDays: number; sampleA: string; sampleB: string;
};
const header = 'reference_id,transaction_date,amount\n';
export const scenarios: Scenario[] = [
  { id: 'orders', title: '订单与收款', en: 'Orders and payments', sourceA: '平台订单', sourceB: '收款流水',
    hint: '按订单关联号核对。示例含退款及 2 元差额；手续费须以结算单复核，不会自动忽略差额。',
    hintEn: 'Match order references. The sample includes a refund and a fee difference; differences remain visible for manual review.',
    split: false, offset: false, dateDays: 1,
    sampleA: header + 'ORDER-001,2026-03-10,100.00\nORDER-002,2026-03-11,200.00\nORDER-003,2026-03-12,-50.00\n',
    sampleB: header + 'ORDER-001,2026-03-10,100.00\nORDER-002,2026-03-11,198.00\nORDER-003,2026-03-12,-50.00\n' },
  { id: 'settlement', title: '结算与银行到账', en: 'Settlement and bank receipts', sourceA: '渠道结算明细', sourceB: '银行到账流水',
    hint: '双方映射同一结算批次号，启用组合匹配和 3 天日期容差。按实际净结算金额核对；跨月到账保留原始日期。',
    hintEn: 'Map a shared settlement reference. Split matching and a 3-day tolerance support batched and cross-month receipts. Compare net settlements.',
    split: true, offset: false, dateDays: 3,
    sampleA: header + 'PAYOUT-001,2026-03-31,60.00\nPAYOUT-001,2026-03-31,40.00\n',
    sampleB: header + 'PAYOUT-001,2026-04-01,100.00\n' },
  { id: 'invoices', title: '应收与客户付款', en: 'Receivables and customer payments', sourceA: '应收明细', sourceB: '客户付款',
    hint: '将合同号或应收单号映射为关联号。支持分次付款；同额付款不能仅凭金额认定，须核对客户与原始单据。',
    hintEn: 'Use a shared contract or receivable reference. Split payments are supported; confirm the customer and source documents, not just the amount.',
    split: true, offset: false, dateDays: 7,
    sampleA: header + 'RECEIVABLE-001,2026-03-10,300.00\n',
    sampleB: header + 'RECEIVABLE-001,2026-03-11,100.00\nRECEIVABLE-001,2026-03-13,200.00\n' },
];

export function scenarioRules(scenario: Scenario) {
  return { match_fields: ['reference_id'], strategy: 'exact', amount_tolerance: '0.00', date_tolerance_days: scenario.dateDays,
    case_sensitive: false, null_handling: 'exclude', amount_field: 'amount', date_field: 'transaction_date',
    split_matching: scenario.split, offset_matching: scenario.offset, fuzzy_candidates: false, fuzzy_threshold: 0.85 };
}
