import React, { useState } from 'react';
import { CopyButton } from './ui';

type Lang = 'curl' | 'python' | 'javascript' | 'php' | 'json' | 'kotlin' | 'swift' | 'reactnative' | 'flutter';
const NAMES: Record<string, string> = { curl: 'cURL', python: 'Python', javascript: 'JavaScript', php: 'PHP', json: 'JSON', kotlin: 'Android', swift: 'iPhone', reactnative: 'React Native', flutter: 'Flutter' };

const STRING = '"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'';
const APP = `(?<c>\\/\\/[^\\n]*)|(?<s>${STRING})|(?<k>\\b(?:class|object|override|fun|func|private|val|var|let|const|final|if|else|return|import|from|export|await|async|true|false|null|nil|in|self|this)\\b)|(?<n>\\b\\d+\\b)|(?<p>[A-Za-z_]+(?=\\())`;
const RULES: Record<Lang, string> = {
  kotlin: APP, swift: APP, reactnative: APP, flutter: APP,
  curl: `(?<c>(?<=^|\\n)#[^\\n]*)|(?<s>${STRING})|(?<k>\\b(?:curl|POST|GET|PUT|PATCH|DELETE)\\b)|(?<p>(?<=\\s)-{1,2}[A-Za-z]+)`,
  python: `(?<c>#[^\\n]*)|(?<s>f?(?:${STRING}))|(?<k>\\b(?:import|from|def|return|if|else|while|for|in|True|False|None|not|break)\\b)|(?<n>\\b\\d+(?:\\.\\d+)?\\b)|(?<p>[A-Za-z_]+(?=\\())`,
  javascript: `(?<c>\\/\\/[^\\n]*)|(?<s>${STRING}|\`[^\`]*\`)|(?<k>\\b(?:const|let|async|await|return|import|from|if|else|while|for|of|new|throw|true|false)\\b)|(?<n>\\b\\d+\\b)|(?<p>[A-Za-z_]+(?=\\())`,
  php: `(?<c>(?:#|\\/\\/)[^\\n]*)|(?<s>${STRING})|(?<k><\\?php|\\b(?:echo|exit|if|fn|return|true|false)\\b)|(?<p>\\$[A-Za-z_]+)|(?<n>\\b\\d+\\b)`,
  json: `(?<p>"(?:\\\\.|[^"\\\\])*"(?=\\s*:))|(?<s>"(?:\\\\.|[^"\\\\])*")|(?<k>\\b(?:true|false|null)\\b)|(?<n>-?\\b\\d+(?:\\.\\d+)?\\b)`,
};

/** Colours code in one pass, as text nodes, so a sample can never be read as HTML. */
export const Highlight: React.FC<{ code: string; lang: Lang }> = ({ code, lang }) => {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const match of code.matchAll(new RegExp(RULES[lang], 'g'))) {
    if (match.index > at) out.push(code.slice(at, match.index));
    const kind = Object.entries(match.groups ?? {}).find(([, text]) => text !== undefined)?.[0];
    out.push(<span key={match.index} className={`t-${kind}`}>{match[0]}</span>);
    at = match.index + match[0].length;
  }
  out.push(code.slice(at));
  return <code>{out}</code>;
};

/** A sample in several languages. The chosen language is remembered across every sample on the page. */
const LanguageContext = React.createContext<[string, (lang: string) => void]>(['curl', () => {}]);
export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem('dev_docs_lang') || 'curl');
  const choose = (next: string) => { setLang(next); localStorage.setItem('dev_docs_lang', next); };
  return <LanguageContext.Provider value={[lang, choose]}>{children}</LanguageContext.Provider>;
};

export const CodeBlock: React.FC<{ code: Partial<Record<Lang, string>> }> = ({ code }) => {
  const [chosen, choose] = React.useContext(LanguageContext);
  const langs = Object.keys(code) as Lang[];
  const lang = (langs.includes(chosen as Lang) ? chosen : langs[0]) as Lang;
  const text = code[lang] ?? '';
  return (
    <div className="code">
      <div className="code-h">
        <div className="langs">
          {langs.map((name) => (
            <button key={name} type="button" aria-pressed={lang === name} onClick={() => choose(name)}>{NAMES[name]}</button>
          ))}
        </div>
        <CopyButton text={text} what="this code" />
      </div>
      <pre tabIndex={0}><Highlight code={text} lang={lang} /></pre>
    </div>
  );
};

export const JSONBlock: React.FC<{ obj: object; label?: string }> = ({ obj, label = 'Response' }) => {
  const text = JSON.stringify(obj, null, 2);
  return (
    <div className="code">
      <div className="code-h"><span>{label}</span><CopyButton text={text} what="this response" /></div>
      <pre tabIndex={0}><Highlight code={text} lang="json" /></pre>
    </div>
  );
};
