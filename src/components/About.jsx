export default function About() {
  return (
    <div className="card about">
      <h2>What FraudLens does</h2>
      <p>FraudLens helps people in Pakistan check suspicious SMS, WhatsApp and email messages. Paste the text or upload a screenshot and get a clear verdict, the warning signs, and what to do next, in English and Urdu.</p>

      <h2>How it works</h2>
      <ol className="steps">
        <li>You paste a message or upload a screenshot.</li>
        <li>Our server receives it (the secret key never reaches your browser).</li>
        <li>Google Gemini AI reads it and looks for scam warning signs.</li>
        <li>You see the result: verdict, risk score, red flags and advice.</li>
      </ol>

      <h2>Privacy</h2>
      <p>FraudLens does not store your messages or screenshots. They are sent to Google Gemini only for analysis. Do not submit passwords, PINs or full card numbers.</p>

      <h2>Disclaimer</h2>
      <p>FraudLens is an AI second opinion and can be wrong. Always verify using official numbers. Never share OTPs, PINs or codes with anyone.</p>
    </div>
  );
}
