import { Languages } from 'lucide-react';
import { useI18n } from '../i18n';

export function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <button
      onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
      className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md"
    >
      <Languages size={16} />
      {lang === 'zh' ? 'English' : '中文'}
    </button>
  );
}
