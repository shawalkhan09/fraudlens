import { useState } from 'react';

const VERDICT = {
  SAFE: { cls: 'safe', label: 'SAFE' },
  SUSPICIOUS: { cls: 'suspicious', label: 'SUSPICIOUS' },
  SCAM: { cls: 'scam', label: 'SCAM' },
  UNCLEAR: { cls: 'unclear', label: 'UNCLEAR' },
};

// Highlights the quoted words inside the reason context. We show the quote as a highlighted mark.
function Highlight({ quote }) {
  return <mark>{quote}</mark>;
}

export default function ResultCard({ result }) {
  const [lang, setLang] = useState('en');
  const [copied, setCopied] = useState(false);
  const v = VERDICT[result.verdict] || VERDICT.UNCLEAR;
  const score = Math.max(0, Math.min(100, result.risk_score ?? 0));

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.report_draft || '');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = result.report_draft || '';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="card result" id="result">
      <div className={`badge ${v.cls}`}>{v.label}</div>

      <div className="score">
        <div className="score-head"><span>Risk score</span><strong>{score}/100</strong></div>
        <div className="bar" role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}>
          <div className={`bar-fill ${v.cls}`} style={{ width: `${score}%` }} />
        </div>
      </div>

      {result.scam_type && <p className="scam-type"><strong>Type:</strong> {result.scam_type}</p>}

      {result.red_flags?.length > 0 && (
        <>
          <h3>Red flags</h3>
          <ul className="flags">
            {result.red_flags.map((f, i) => (
              <li key={i}>
                <div className="quote">“<Highlight quote={f.quote} />”</div>
                <div className="reason">{f.reason}</div>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Explanation</h3>
      <div className="toggle">
        <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>English</button>
        <button className={lang === 'ur' ? 'on' : ''} onClick={() => setLang('ur')}>اردو</button>
      </div>
      {lang === 'en' ? (
        <p className="explain">{result.explanation_en}</p>
      ) : (
        <p className="explain urdu" dir="rtl" lang="ur">{result.explanation_ur}</p>
      )}

      {result.actions?.length > 0 && (
        <>
          <h3>What to do now</h3>
          <ul className="checklist">
            {result.actions.map((a, i) => (
              <li key={i}><label><input type="checkbox" /> <span>{a}</span></label></li>
            ))}
          </ul>
        </>
      )}

      {result.report_draft && (
        <>
          <h3>Report draft</h3>
          <div className="report">{result.report_draft}</div>
          <button className="secondary" onClick={copy}>{copied ? '✓ Copied' : 'Copy'}</button>
        </>
      )}

      <p className="disclaimer">FraudLens is an AI second opinion and can be wrong. Always verify using official numbers.</p>
    </div>
  );
}
