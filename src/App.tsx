import { useEffect, useRef, useState } from 'react'
import { labels, type Labels, type Language } from './languages'
import {
  annualReturnPercent,
  calculateComparison,
  compareCosts,
  comparisonNotice,
  InputError,
  isValidAnnualReturn,
} from './calculateComparison'
import Results from './Results'
import './App.css'

const golf = { name: 'Golf', purchasePrice: '26990', replacementYears: '5', resalePrice: '17100' }
const scenic = { name: 'Grand Scénic', purchasePrice: '11900', replacementYears: '10', resalePrice: '3400' }

type Option = typeof golf

// Keep blank fields as text until validation. Converting an empty string gives zero.
function readOption(option: Option) {
  return {
    purchasePrice: Number(option.purchasePrice),
    replacementYears: Number(option.replacementYears),
    resalePrice: Number(option.resalePrice),
  }
}

function OptionFields({ id, option, onChange, language }: {
  language: Language
  id: string
  option: Option
  onChange: (option: Option) => void
}) {
  const t = labels[language]
  const name = option.name.trim() || t.option + ' ' + id
  function update(field: keyof Option, value: string) {
    onChange({ ...option, [field]: value })
  }

  return (
    <fieldset>
      <legend><span className="badge">{id}</span> {t.option} {id}</legend>
      <label>{t.name}
        <input required maxLength={45} value={option.name}
          onChange={event => update('name', event.target.value)} />
      </label>
      <div className="prices">
        <label>{t.purchase}
          <span className="control"><span>€</span>
            <input type="number" required min="0" step="0.01" value={option.purchasePrice}
              onChange={event => update('purchasePrice', event.target.value)} />
          </span>
        </label>
        <label>{t.resale}
          <span className="control"><span>€</span>
            <input type="number" required min="0" step="0.01" value={option.resalePrice}
              onChange={event => update('resalePrice', event.target.value)} />
          </span>
        </label>
      </div>
      <label>{t.replace}
        <span className="control">
          <input type="number" required min="1" step="1" value={option.replacementYears}
            aria-label={t.interval(name)}
            onChange={event => update('replacementYears', event.target.value)} />
          <span>{t.yearUnit(Number(option.replacementYears))}</span>
        </span>
      </label>
    </fieldset>
  )
}

function inputError(option: Option, id: string, t: Labels) {
  if (!option.name.trim()) return t.missingName(id)
  if (!option.purchasePrice) return t.missingPurchase(option.name)
  if (!option.resalePrice) return t.missingResale(option.name)
  if (!option.replacementYears) return t.missingInterval(option.name)
  if ([option.purchasePrice, option.resalePrice].some(price => Number(price) !== Number(Number(price).toFixed(2)))) {
    return t.decimals
  }
}

function compare(first: Option, second: Option, rate: string, t: Labels) {
  const error = inputError(first, 'A', t) || inputError(second, 'B', t)
  if (error) return { message: error }
  const annualReturn = Number(rate) / 100
  if (!rate || !isValidAnnualReturn(annualReturn)) {
    return { message: t.invalidReturn }
  }

  const a = readOption(first)
  const b = readOption(second)
  try {
    const message = comparisonNotice(a, b)
    if (message) return { message: t.equal }
    const history = calculateComparison(a, b, annualReturn, 100)
    if (history.some(row => !Number.isFinite(row.netWealthDifference))) {
      return { message: t.overflow }
    }
    const [expensive, cheaper] = compareCosts(a, b, 100) >= 0 ? [first, second] : [second, first]
    const sameName = first.name.trim() === second.name.trim()
    function displayName(option: Option) {
      if (!sameName) return option.name.trim()
      return option.name.trim() + (option === first ? ' (A)' : ' (B)')
    }
    return { history, expensive: displayName(expensive), cheaper: displayName(cheaper) }
  } catch (error) {
    if (error instanceof InputError) return { message: t.errors[error.key] }
    throw error
  }
}

export default function App() {
  const [first, setFirst] = useState(golf)
  const [second, setSecond] = useState(scenic)
  const [rate, setRate] = useState(String(annualReturnPercent.default))
  const [year, setYear] = useState(10)
  const help = useRef<HTMLDialogElement>(null)
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem('real-price.language') === 'sk' ? 'sk' : 'en'
    } catch {
      return 'en'
    }
  })
  const t = labels[language]
  const comparison = compare(first, second, rate, t)

  useEffect(() => {
    document.documentElement.lang = language
    document.title = t.brand + ' · ' + t.heading
    try {
      localStorage.setItem('real-price.language', language)
    } catch (error) {
      console.warn('Could not save the language preference.', error)
    }
  }, [language, t])

  function reset() {
    setFirst(golf)
    setSecond(scenic)
    setRate(String(annualReturnPercent.default))
    setYear(10)
  }

  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <span className="mark" aria-hidden="true"><i /><i /><i /></span>
            {t.brand}
          </div>
          <label className="language">
            LANGUAGE / JAZYK
            <select value={language} onChange={event => setLanguage(event.target.value === 'sk' ? 'sk' : 'en')}>
              <option value="en" lang="en">English</option>
              <option value="sk" lang="sk">Slovenčina</option>
            </select>
          </label>
          <button className="help" onClick={() => help.current?.showModal()}>
            <span aria-hidden="true">?</span> {t.help}
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <div>
            <h1>{t.heading}</h1>
            <p>{t.intro}</p>
          </div>
          <button className="reset" onClick={reset}><span aria-hidden="true">↺</span> {t.reset}</button>
        </div>
        <div className="workspace">
          <form onSubmit={event => event.preventDefault()}>
            <OptionFields language={language} id="A" option={first} onChange={setFirst} />
            <OptionFields language={language} id="B" option={second} onChange={setSecond} />
            <label className="rate">
              <span>{t.rate} <small>{t.real}</small></span>
              <span className="control">
                <input required type="number" step="any" value={rate}
                  min={annualReturnPercent.min} max={annualReturnPercent.max}
                  onChange={event => setRate(event.target.value)} />
                <span>%</span>
              </span>
            </label>
          </form>
          {'message' in comparison
            ? <p className="notice" role="status">{comparison.message}</p>
            : <Results language={language} {...comparison} year={year} selectYear={setYear} />}
        </div>
      </main>
      <dialog ref={help} aria-labelledby="help-title">
        <h2 id="help-title">{t.help}</h2>
        {t.instructions.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <button onClick={() => help.current?.close()}>{t.close}</button>
      </dialog>
    </>
  )
}
