import { useDemo, demoMode } from '../demo'
import { useEffect, useState } from 'react'
import axios from 'axios'
import API_BASE from '../api'

export default function QuizDashboard() {
  const demo = useDemo()
  const [results, setQuiz] = useState(null)
  const quiz = demo ? demo.quiz : results
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (demoMode) return
    const controller = new AbortController()
    axios
      .get(API_BASE + '/api/quiz/analytics', { signal: controller.signal, timeout: 12000 })
      .then(({ data }) => setQuiz(Array.isArray(data?.topPerformers) ? data : false))
      .catch(() => {
        if (!controller.signal.aborted) setQuiz(false)
      })
    return () => controller.abort()
  }, [attempt])

  return (
    <div className="space-y-6">
      <header data-enter>
        <h1>Quiz results</h1>
        {!demo && <p>Demo quiz</p>}
      </header>
      {quiz === null ? (
        <p>Loading results…</p>
      ) : !quiz ? (
        <div className="card space-y-4">
          <p>Quiz results are unavailable.</p>
          <button
            className="btn"
            onClick={() => {
              setQuiz(null)
              retry(attempt + 1)
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className="card">
            <h2>{quiz.quizTitle}</h2>
            {demo && (
              <div className="signal-strip mt-4">
                <b>Latest submission</b>
                <span>
                  {quiz.latest.name} · {quiz.latest.score}/10
                </span>
              </div>
            )}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
              {[
                ['Class average', quiz.classAverage + '%'],
                ['Participants', quiz.totalParticipants],
                ['Top performers', quiz.topPerformers.join(', ')],
              ].map(([name, value]) => (
                <div className="bg-campus-bg rounded-xl p-5" key={name}>
                  <p>{name}</p>
                  <h3 className="text-xl mt-1">{value}</h3>
                </div>
              ))}
            </div>
          </section>
          <section className="card space-y-4">
            <h2>Hardest question</h2>
            <p>{quiz.hardestQuestion}</p>
            <div className="row-between">
              Correct answers <b>{quiz.accuracyOnHardest}%</b>
            </div>
            <div className="bg-campus-bg rounded-full h-2">
              <div
                className="bg-campus-primary h-full rounded-full"
                style={{ width: quiz.accuracyOnHardest + '%' }}
              />
            </div>
          </section>
        </>
      )}
    </div>
  )
}
