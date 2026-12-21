import { useEffect, useState } from 'react';

export default function Quiz() {
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState('');
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);

  async function load() {
    setQuestions(null);
    setError('');
    setI(0);
    setPicked(null);
    setScore(0);
    try {
      const res = await fetch('/api/quiz', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.questions)) throw new Error();
      setQuestions(data.questions);
    } catch {
      setError('Could not load the quiz. Please try again.');
    }
  }

  useEffect(() => { load(); }, []);

  if (error) return <div className="card"><div className="error">{error}</div><button className="primary" onClick={load}>Try again</button></div>;
  if (!questions) return <div className="card center"><span className="spinner dark" /> Loading questions…</div>;

  const done = i >= questions.length;
  if (done) {
    return (
      <div className="card center">
        <h2>Your score</h2>
        <div className="big-score">{score} / {questions.length}</div>
        <p>{score === questions.length ? 'Excellent! You spot scams very well.' : score >= 3 ? 'Good job! Keep practising.' : 'Stay careful. Try again to learn more.'}</p>
        <button className="primary" onClick={load}>Play again</button>
      </div>
    );
  }

  const q = questions[i];
  const correct = picked && picked === q.answer;

  function choose(a) {
    if (picked) return;
    setPicked(a);
    if (a === q.answer) setScore((s) => s + 1);
  }

  return (
    <div className="card">
      <div className="progress">Question {i + 1} of {questions.length}</div>
      <div className="msg-bubble">{q.message}</div>
      <p className="label">Is this message a scam?</p>
      <div className="row">
        <button className="choice scam" disabled={!!picked} onClick={() => choose('SCAM')}>🚫 SCAM</button>
        <button className="choice safe" disabled={!!picked} onClick={() => choose('SAFE')}>✅ SAFE</button>
      </div>
      {picked && (
        <div className={correct ? 'feedback good' : 'feedback bad'}>
          <strong>{correct ? '✓ Correct!' : `✗ Wrong. It is ${q.answer}.`}</strong>
          <p>{q.explanation}</p>
          <button className="primary" onClick={() => { setI(i + 1); setPicked(null); }}>
            {i + 1 === questions.length ? 'See score' : 'Next question'}
          </button>
        </div>
      )}
    </div>
  );
}
