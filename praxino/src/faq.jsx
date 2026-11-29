import React from 'react'
import { faqQuestions } from '../../src/faq-questions'

const columns = [faqQuestions.slice(0, 3), faqQuestions.slice(3, 6)]

export function Faq() {
  return <section className="brand-faq" id="faq" aria-labelledby="faq-title">
    <header className="brand-section-heading faq-heading">
      <h2 id="faq-title">Frequently asked questions</h2>
    </header>
    <div className="brand-faq-grid">
      {columns.map(questions => <div className="brand-faq-column" key={questions[0][0]}>
        {questions.map(([question, answer]) => <details key={question}>
          <summary>{question}<span aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>)}
      </div>)}
    </div>
  </section>
}
