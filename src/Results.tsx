import { useEffect, useRef } from 'react'
import { labels, type Language } from './languages'
import type { calculateComparison } from './calculateComparison'

type History = ReturnType<typeof calculateComparison>

type ResultsProps = {
  language: Language
  history: History
  expensive: string
  cheaper: string
  year: number
  selectYear: (year: number) => void
}

const horizons = [10, 20, 30, 50, 100]
const formats = {
  en: new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }),
  sk: new Intl.NumberFormat('sk-SK', { style: 'currency', currency: 'EUR' }),
}

// Plot the yearly wealth differences through the selected year, including zero.
function WealthTrend({ history, end, language }: { history: History, end: number, language: Language }) {
  const t = labels[language]
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const values = history.slice(0, end + 1).map(row => row.netWealthDifference)
    const min = Math.min(0, ...values)
    const range = Math.max(0, ...values) - min || 1

    function draw(width: number, height: number) {
      if (!canvas || !context || !width || !height) return
      const scale = window.devicePixelRatio
      canvas.width = width * scale
      canvas.height = height * scale
      context.scale(scale, scale)
      const x = (year: number) => 7 + year / end * (width - 14)
      const y = (value: number) => height - 8 - (value - min) / range * (height - 16)
      const fill = context.createLinearGradient(0, 0, 0, height)
      fill.addColorStop(0, 'rgba(125, 245, 220, .45)')
      fill.addColorStop(1, 'rgba(125, 245, 220, .02)')
      context.beginPath()
      values.forEach((value, year) => context.lineTo(x(year), y(value)))
      context.strokeStyle = '#91f5dc'
      context.lineWidth = 2.5
      context.stroke()
      context.lineTo(x(end), y(0))
      context.lineTo(x(0), y(0))
      context.fillStyle = fill
      context.fill()
      context.beginPath()
      context.arc(x(end), y(values[end]), 5, 0, Math.PI * 2)
      context.fillStyle = '#91f5dc'
      context.fill()
      context.strokeStyle = 'white'
      context.lineWidth = 2
      context.stroke()
    }

    const observer = new ResizeObserver(([entry]) => {
      draw(entry.contentRect.width, entry.contentRect.height)
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [history, end])

  return (
    <div className="trend" aria-hidden="true">
      <canvas ref={ref} />
      <div><span>{t.today}</span><span>{t.year} {end}</span></div>
    </div>
  )
}

export default function Results({ history, expensive, cheaper, year, selectYear, language }: ResultsProps) {
  const t = labels[language]
  const euros = formats[language].format
  const spent = (name: string) => language === 'sk' ? t.spent + ' – ' + name : name + ' ' + t.spent
  const contributions = t.net + ' ' + t.contributions
  const balance = t.balance
  const last = history[history.length - 1]
  const end = Math.min(year, last.year)
  const result = history[end]
  const difference = result.netWealthDifference
  const winner = difference > 0 ? cheaper : expensive

  return (
    <section className="results" aria-label={t.results}>
      <div className="highlight">
        <div className="topline">
          <h2>{t.wealth}</h2>
          <div className="horizons" aria-label={t.horizon} role="group">
            {horizons.map(period => (
              <button key={period} disabled={period > last.year} aria-pressed={end === period}
                aria-label={period + ' ' + t.yearUnit(period)} onClick={() => selectYear(period)}>{period}{t.shortYear}</button>
            ))}
          </div>
        </div>
        <div className="outcome">
          <div aria-live="polite">
            <strong>{euros(Math.abs(difference))}</strong>
            <p>{difference === 0 ? t.tied : <>{t.ahead} <b>{winner}</b></>} {t.after(end)}</p>
          </div>
          <WealthTrend language={language} history={history} end={end} />
        </div>
        <dl>
          <div><dt>{t.initial}</dt><dd>{euros(history[0].investmentValue)}</dd></div>
          <div><dt>{contributions}</dt><dd>{euros(result.netContributions)}</dd></div>
          <div><dt>{balance}</dt><dd>{euros(result.investmentValue)}</dd></div>
        </dl>
      </div>
      {last.replacementShortfall !== undefined && (
        <p role="status" className="notice">{t.shortfall(last.year, euros(last.replacementShortfall))}</p>
      )}
      <div className="breakdown">
        <h2>{t.overTime}</h2>
        <p>{t.timing}</p>
        <div className="table-scroll" tabIndex={0} role="region" aria-label={t.byYear}>
          <table>
            <thead>
              <tr>
                <th scope="col">{t.year}</th>
                <th scope="col">{expensive}<span>{t.spent}</span></th>
                <th scope="col">{cheaper}<span>{t.spent}</span></th>
                <th scope="col">{t.net}<span>{t.contributions}</span></th>
                <th scope="col">{balance}</th>
                <th scope="col">{t.wealthFirst}<span>{t.wealthSecond}</span></th>
              </tr>
            </thead>
            <tbody>
              {horizons.map(period => {
                const row = history[period]
                if (!row) return (
                  <tr key={period}><th scope="row" data-label={t.year}>{period}</th><td colSpan={5}>{t.stopped(last.year)}</td></tr>
                )
                return (
                  <tr key={period} className={period === end ? 'selected' : ''}>
                    <th scope="row" data-label={t.year}>{period}</th>
                    <td data-label={spent(expensive)}>{euros(row.expensiveExpenses)}</td>
                    <td data-label={spent(cheaper)}>{euros(row.cheaperExpenses)}</td>
                    <td data-label={contributions}>{euros(row.netContributions)}</td>
                    <td data-label={balance}>{euros(row.investmentValue)}</td>
                    <td data-label={t.wealth}>{euros(row.netWealthDifference)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="formula">{t.wealth} = {balance} + {t.formula(cheaper)} ({euros(result.cheaperResidualValue)}) − {t.formula(expensive)} ({euros(result.expensiveResidualValue)}).</p>
      </div>
    </section>
  )
}
