import { describe, expect, test } from 'vitest'
import { calculateComparison } from './calculateComparison'

// Estimated resale prices in 2026 euros for a five-year-old Golf and
// a fifteen-year-old Grand Scénic. The Grand Scénic is already five at purchase.
const golf = { purchasePrice: 26_990, replacementYears: 5, resalePrice: 17_100 }
const grandScenic = { purchasePrice: 11_900, replacementYears: 10, resalePrice: 3_400 }

const results = calculateComparison(golf, grandScenic, 0.04, 6)

const roundingNote = 'Rounded for display only'

describe(`Purchase and input order | ${roundingNote}`, () => {
  test('Year 0 — Choosing the €11,900 Grand Scénic over the €26,990 Golf frees €15,090 to invest immediately', () => {
    expect(results[0]).toMatchObject({
      year: 0,
      expensiveExpenses: 26_990,
      cheaperExpenses: 11_900,
      netContributions: 15_090,
      investmentValue: 15_090,
    })
  })

  test('Whether you enter the Golf or the Grand Scénic first, the Grand Scénic (€11,900) is cheaper than the Golf (€26,990)', () => {
    const reversed = calculateComparison(grandScenic, golf, 0.04, 6)
    for (const comparison of [results, reversed]) {
      expect(comparison[0].cheaperExpenses).toBe(grandScenic.purchasePrice)
      expect(comparison[0].expensiveExpenses).toBe(golf.purchasePrice)
    }
    expect(reversed).toEqual(results)
  })
})

describe(`Compound growth at 4% | ${roundingNote}`, () => {
  test('Year 1 — The default 4% return grows the balance to €15,693.60 while contributions stay at €15,090', () => {
    const firstYear = calculateComparison(golf, grandScenic)[1]
    expect(firstYear.investmentValue).toBeCloseTo(15_693.60, 2)
    expect(firstYear.netContributions).toBe(15_090)
  })

  test('Year 2 — Earning 4% on the full €15,693.60 balance brings it to €16,321.34', () => {
    expect(results[2].investmentValue).toBeCloseTo(16_321.34, 2)
  })

  test('Year 3 — Keeping fractional cents from year 2 lets €15,090 grow to €16,974.20 over three years', () => {
    // Rounding €16,321.344 to cents before applying 4% would give €16,974.19.
    expect(results[2].investmentValue).toBeCloseTo(16_321.344, 3)
    expect(results[3].investmentValue).toBeCloseTo(16_974.20, 2)
  })

  test('Year 4 — Four years of compound growth turn the original €15,090 into €17,653.17', () => {
    expect(results[4].investmentValue).toBeCloseTo(17_653.17, 2)
  })
})

describe(`Golf replacement | ${roundingNote}`, () => {
  test('Years 0–5 — Spending stays fixed: Golf €26,990 − Grand Scénic €11,900 = €15,090 in net contributions', () => {
    for (let year = 0; year <= 5; year++) {
      expect(results[year]).toMatchObject({
        year,
        expensiveExpenses: 26_990,
        cheaperExpenses: 11_900,
        netContributions: 15_090,
      })
    }
  })

  test('Year 5 — Just before the Golf sale: estimated Golf resale value €17,100 | estimated Grand Scénic resale value €7,650 | investment balance €18,359.29', () => {
    const fifthYear = calculateComparison(golf, grandScenic, 0.04, 5)[5]
    expect(fifthYear.expensiveResidualValue).toBe(17_100)
    expect(fifthYear.cheaperResidualValue).toBe(7_650)
    expect(fifthYear.investmentValue).toBeCloseTo(18_359.29, 2)
  })

  test('Year 6 — New Golf price €26,990 − old Golf resale proceeds €17,100 = €9,890 replacement cost, bringing total Golf spending to €36,880', () => {
    expect(results[6].year).toBe(6)
    expect(results[6].expensiveExpenses).toBe(36_880)
  })

  test('Year 6 — First Golf €26,990 + second Golf €26,990 − resale of first Golf €17,100 = €36,880 spent. Subtract €11,900 for one Grand Scénic to get €24,980 in net contributions', () => {
    expect(results[6].cheaperExpenses).toBe(11_900)
    expect(results[6].netContributions).toBe(24_980)
  })

  test('Year 6 — Keeping the Grand Scénic saves €9,890 (new Golf €26,990 − old Golf resale €17,100). Invest it for a full year: (€18,359.29 + €9,890) × 1.04 ≈ €29,379.26', () => {
    expect(results[6].investmentValue).toBeCloseTo(29_379.26, 2)
  })
})
