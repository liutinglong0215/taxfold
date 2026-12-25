import { useI18n } from '../../i18n';

export function CommercialTerms() {
  const { lang } = useI18n();
  const zh = lang === 'zh';
  return (
    <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 text-sm space-y-3">
      <h2 className="font-semibold">{zh ? '价格与服务' : 'Pricing and service'}</h2>
      <div className="text-2xl font-bold">¥299 <span className="text-sm font-normal text-gray-500">/ {zh ? '年 · 单台电脑' : 'year · one computer'}</span></div>
      <p>{zh ? '免费试用 30 天。正式版包含全部已交付功能、授权期内的软件更新和使用支持。' : 'Try all delivered features for 30 days. The annual license includes delivered features, software updates and usage support.'}</p>
      <p>{zh ? '到期后仍可查看历史凭证、账簿、报表与导出完整账套；新增、修改和重新计算需续期。' : 'Historical vouchers, ledgers, reports and complete exports remain accessible after expiry. Adding, editing and recalculating require renewal.'}</p>
      <p>{zh ? '续期标准价 ¥299/年。换机可申请将剩余授权迁移到新电脑，原电脑授权同时终止。' : 'Renewal costs ¥299/year. The remaining license can be transferred to a replacement computer; the old device license ends.'}</p>
      <p>{zh ? '激活后 7 天内可申请退款，退款完成后授权终止。服务不包含代理记账、税务代申报或税务咨询。' : 'Refunds may be requested within 7 days of activation; a refunded license ends. Bookkeeping services, filing on your behalf and tax advice are not included.'}</p>
      <a className="inline-block text-blue-600 hover:underline" href="https://github.com/liutinglong0215/taxfold#价格与服务" target="_blank" rel="noreferrer">{zh ? '查看购买、续期和换机说明' : 'Purchase, renewal and device-transfer details'}</a>
    </section>
  );
}
