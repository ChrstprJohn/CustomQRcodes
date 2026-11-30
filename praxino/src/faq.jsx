import React from 'react'
import { faqQuestions } from '../../src/faq-questions'

const midpoint = Math.ceil(faqQuestions.length / 2)
const columns = [faqQuestions.slice(0, midpoint), faqQuestions.slice(midpoint)]

export function Faq() {
  return <section className="brand-faq" aria-labelledby="faq-title">
    <header className="brand-section-heading faq-heading" id="faq">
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
