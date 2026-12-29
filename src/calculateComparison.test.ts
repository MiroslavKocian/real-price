import { describe, expect, test } from 'vitest'
import { calculateComparison, comparisonNotice } from './calculateComparison'

// Estimated resale prices in 2026 euros for a five-year-old Golf and
// a fifteen-year-old Grand Scénic. The Grand Scénic is already five at purchase.
const golf = { purchasePrice: 26_990, replacementYears: 5, resalePrice: 17_100 }
const grandScenic = { purchasePrice: 11_900, replacementYears: 10, resalePrice: 3_400 }

const results = calculateComparison(golf, grandScenic, 0.04, 6)

const roundingNote = 'Rounded for display only'

describe('ETF VGLA annual return after inflation', () => {
  test.each([-0.0001, 1.0001, NaN, Infinity, -Infinity])(
    'Reject %s as a return fraction outside the inclusive 0–1 range',
    rate => {
      expect(() => calculateComparison(golf, grandScenic, rate, 1))
        .toThrow('Annual return after inflation must be between 0% and 100%')
    },
  )

  test.each([
    [0, 15_090],
    [4.5, 15_769.05],
    [100, 30_180],
  ])('Year 1 — A %s%% return on €15,090 gives €%s', (percent, expected) => {
    const firstYear = calculateComparison(golf, grandScenic, percent / 100, 1)[1]
    expect(firstYear.investmentValue).toBeCloseTo(expected, 2)
  })
})

describe(`Purchase and input order | ${roundingNote}`, () => {
  test('Year 0 — Choosing the €11,900 Grand Scénic over the €26,990 Golf frees €15,090 to invest immediately', () => {
    expect(results[0]).toMatchObject({
      year: 0,
      expensiveExpenses: 26_990,
      cheaperExpenses: 11_900,
      netContributions: 15_090,
      investmentValue: 15_090,
      netWealthDifference: 1_390,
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

  test('Year 5 — Use the entered values of €17,100 for the Golf and €3,400 for the Grand Scénic even halfway through ownership. Investment €18,359.29 leaves €4,659.29 more wealth', () => {
    const fifthYear = calculateComparison(golf, grandScenic, 0.04, 5)[5]
    expect(fifthYear.expensiveResidualValue).toBe(17_100)
    expect(fifthYear.cheaperResidualValue).toBe(3_400)
    expect(fifthYear.netWealthDifference).toBeCloseTo(4_659.29, 2)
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

describe(`Grand Scénic replaced every 8 years, Golf every 5 | ${roundingNote}`, () => {
  // Keep the resale estimate fixed to isolate the timing of the withdrawal.
  const earlierReplacement = { ...grandScenic, replacementYears: 8 }
  const years = calculateComparison(golf, earlierReplacement, 0.04, 9)

  test('Year 8 — Before selling the Grand Scénic, spending is still €11,900 and €24,980 in contributions has grown to €31,776.61', () => {
    expect(years[8].cheaperExpenses).toBe(11_900)
    expect(years[8].netContributions).toBe(24_980)
    expect(years[8].investmentValue).toBeCloseTo(31_776.61, 2)
  })

  test('Year 9 — Only the Grand Scénic is replaced. Withdraw €11,900 − €3,400 = €8,500, leaving €16,480 in net contributions', () => {
    expect(years[9].expensiveExpenses).toBe(36_880)
    expect(years[9].cheaperExpenses).toBe(20_400)
    expect(years[9].netContributions).toBe(16_480)
  })

  test('Year 9 — Withdraw before earning 4%: (€31,776.61 − €8,500) × 1.04 ≈ €24,207.68', () => {
    // Rounding the year-eight balance before withdrawal would give €24,207.67.
    expect(years[9].investmentValue).toBeCloseTo(24_207.68, 2)
  })
})

describe(`Year 10 before either car is sold this year | ${roundingNote}`, () => {
  const tenthYear = calculateComparison(golf, grandScenic, 0.04, 10)[10]

  test('Only the year-five Golf replacement counts: €36,880 − €11,900 = €24,980 contributed', () => {
    expect(tenthYear).toMatchObject({
      year: 10,
      expensiveExpenses: 36_880,
      cheaperExpenses: 11_900,
      netContributions: 24_980,
    })
  })

  test('At 4%, €15,090 invested for 10 years plus €9,890 for 5 years grows to €34,369.58', () => {
    expect(tenthYear.investmentValue).toBeCloseTo(34_369.58, 2)
  })

  test('Investment €34,369.58 + current Grand Scénic value €3,400 − current Golf value €17,100 = €20,669.58 more wealth with the Grand Scénic', () => {
    expect(tenthYear.cheaperResidualValue).toBe(3_400)
    expect(tenthYear.expensiveResidualValue).toBe(17_100)
    expect(tenthYear.netWealthDifference).toBeCloseTo(20_669.58, 2)
  })
})

describe(`Year 11 after replacing both cars | ${roundingNote}`, () => {
  const eleventhYear = calculateComparison(golf, grandScenic, 0.04, 11)[11]

  test('Golf replacement €9,890 − Grand Scénic replacement €8,500 adds €1,390 to the previous €24,980 invested', () => {
    expect(eleventhYear).toMatchObject({
      expensiveExpenses: 46_770,
      cheaperExpenses: 20_400,
      netContributions: 26_370,
    })
  })

  test('Adding €1,390 to €34,369.58 before a full year of 4% growth gives €37,189.97', () => {
    expect(eleventhYear.investmentValue).toBeCloseTo(37_189.97, 2)
  })
})

describe(`Required resale price | ${roundingNote}`, () => {
  const phone = { purchasePrice: 900, replacementYears: 2, resalePrice: 0 }
  const basicPhone = { purchasePrice: 300, replacementYears: 3, resalePrice: 0 }
  const years = calculateComparison(phone, basicPhone, 0, 3)

  test('A blank resale price stops the comparison and asks for a price or €0', () => {
    expect(() => calculateComparison(phone, { ...basicPhone, resalePrice: NaN }))
      .toThrow('Enter a resale price')
    const incomplete = { purchasePrice: 900, replacementYears: 2 }
    // Simulate missing form data reaching the calculation before validation.
    // @ts-expect-error The resale price is deliberately missing.
    expect(() => calculateComparison(incomplete, basicPhone)).toThrow('Enter a resale price')
  })

  test('A €1,000 phone with €0 entered for resale counts as €0 throughout ownership', () => {
    const history = calculateComparison({ ...phone, purchasePrice: 1_000 }, basicPhone)
    for (const year of history) {
      expect(year.expensiveResidualValue).toBe(0)
    }
  })

  test('Year 3 — With no sale proceeds, the full €900 replacement increases contributions from €600 to €1,500', () => {
    expect(years[3].expensiveExpenses).toBe(1_800)
    expect(years[3].netContributions).toBe(1_500)
    expect(years[3].investmentValue).toBe(1_500)
  })
})

describe(`Original Golf and Zafira example at 4% | ${roundingNote}`, () => {
  const originalGolf = { purchasePrice: 35_000, replacementYears: 5, resalePrice: 16_000 }
  const zafira = { purchasePrice: 9_000, replacementYears: 10, resalePrice: 2_000 }
  const history = calculateComparison(originalGolf, zafira, 0.04, 100)

  // Every ten years both cars are due for replacement. Their values differ by €14,000.
  const benchmarks = [
    [10, 54_000, 9_000, 45_000, 61_602.76, 47_602.76],
    [20, 92_000, 16_000, 76_000, 132_066.46, 118_066.46],
    [30, 130_000, 23_000, 107_000, 236_369.97, 222_369.97],
    [50, 206_000, 37_000, 169_000, 619_306.44, 605_306.44],
    [100, 396_000, 72_000, 324_000, 4_921_027.67, 4_907_027.67],
  ] as const

  const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
  for (const [year, golfExpenses, zafiraExpenses, contributions, balance, wealth] of benchmarks) {
    const spending = `Golf ${euros.format(golfExpenses)} − Zafira ${euros.format(zafiraExpenses)}`
    const savings = `${euros.format(contributions)} contributed, balance ${euros.format(balance)}`
    test(`Year ${year} — ${spending} = ${savings}, ${euros.format(wealth)} more wealth with the Zafira`, () => {
      expect(history[year]).toMatchObject({
        year,
        expensiveExpenses: golfExpenses,
        cheaperExpenses: zafiraExpenses,
        netContributions: contributions,
        expensiveResidualValue: 16_000,
        cheaperResidualValue: 2_000,
      })
      expect(history[year].investmentValue).toBeCloseTo(balance, 2)
      expect(history[year].netWealthDifference).toBeCloseTo(wealth, 2)
    })
  }
})

describe(`Returns and equal purchase prices | ${roundingNote}`, () => {
  test('Year 10 at 0% — €15,090 + €9,890 stays at €24,980. Adding the Grand Scénic value €3,400 and subtracting the Golf value €17,100 leaves €11,280 more wealth', () => {
    const tenthYear = calculateComparison(golf, grandScenic, 0, 10)[10]
    expect(tenthYear.netContributions).toBe(24_980)
    expect(tenthYear.investmentValue).toBe(24_980)
    expect(tenthYear.netWealthDifference).toBe(11_280)
  })

  test('Year 0 — Two €11,900 cars leave €0 to invest. The Golf’s €6,000 resale value exceeds the Grand Scénic’s €3,400 by €2,600', () => {
    const discountedGolf = { ...golf, purchasePrice: 11_900, resalePrice: 6_000 }
    for (const today of [
      calculateComparison(discountedGolf, grandScenic)[0],
      calculateComparison(grandScenic, discountedGolf)[0],
    ]) {
      expect(today.netContributions).toBe(0)
      expect(today.investmentValue).toBe(0)
      expect(Math.abs(today.netWealthDifference)).toBe(2_600)
    }
  })
})

describe(`Equal purchase prices with different replacement dates | ${roundingNote}`, () => {
  test('Year 2 — With two €1,000 phones, avoiding the first replacement lets €1,000 grow to €1,040 in either input order', () => {
    const annualPhone = { purchasePrice: 1_000, replacementYears: 1, resalePrice: 0 }
    const threeYearPhone = { purchasePrice: 1_000, replacementYears: 3, resalePrice: 0 }
    const annualFirst = calculateComparison(annualPhone, threeYearPhone, 0.04, 2)
    const annualSecond = calculateComparison(threeYearPhone, annualPhone, 0.04, 2)

    for (const year of annualFirst.slice(0, 2)) {
      expect(year.netContributions).toBe(0)
      expect(year.investmentValue).toBe(0)
    }
    expect(annualFirst[2].netContributions).toBe(1_000)
    expect(annualFirst[2].investmentValue).toBeCloseTo(1_040, 2)
    expect(annualFirst[2].netWealthDifference).toBeCloseTo(1_040, 2)
    expect(annualSecond).toEqual(annualFirst)
  })

  test('Year 4 — After investing €1,000 for one year, the other phone needs replacing too. (€1,040 − €1,000) × 1.04 = €41.60', () => {
    const twoYearPhone = { purchasePrice: 1_000, replacementYears: 2, resalePrice: 0 }
    const threeYearPhone = { purchasePrice: 1_000, replacementYears: 3, resalePrice: 0 }
    const fourthYear = calculateComparison(threeYearPhone, twoYearPhone, 0.04, 4)[4]
    expect(fourthYear.netContributions).toBe(0)
    expect(fourthYear.investmentValue).toBeCloseTo(41.60, 2)
  })
})

describe(`Withdrawal exceeds the investment | ${roundingNote}`, () => {
  const premiumPhone = { purchasePrice: 1_000, replacementYears: 3, resalePrice: 0 }
  const basicPhone = { purchasePrice: 900, replacementYears: 1, resalePrice: 0 }

  test('Stop after year 1 — The €900 replacement exceeds the €104 balance by €796 at 4%', () => {
    const history = calculateComparison(premiumPhone, basicPhone, 0.04, 10)
    expect(history).toHaveLength(2)
    expect(history[1]).toMatchObject({
      year: 1,
      expensiveExpenses: 1_000,
      cheaperExpenses: 900,
      netContributions: 100,
      investmentValue: 104,
      replacementShortfall: 796,
    })
  })

  test('Year 2 — A €100 balance covers a €100 replacement exactly, so the comparison continues with €0', () => {
    const repairablePhone = { ...basicPhone, resalePrice: 800 }
    const history = calculateComparison(premiumPhone, repairablePhone, 0, 2)
    expect(history).toHaveLength(3)
    expect(history[2].investmentValue).toBe(0)
    expect(history[2].netContributions).toBe(0)
  })

  test('Stopping exactly at year 1 shows €104 before the €900 replacement without attempting it', () => {
    const history = calculateComparison(premiumPhone, basicPhone, 0.04, 1)
    expect(history[1].investmentValue).toBe(104)
    expect(history[1].replacementShortfall).toBeUndefined()
  })
})

describe('Comparison inputs', () => {
  test.each([0, -1, 1.5, NaN, Infinity])('Reject a replacement interval of %s years', (replacementYears) => {
    expect(() => calculateComparison({ ...golf, replacementYears }, grandScenic))
      .toThrow('Replacement interval must be a positive whole number of years')
  })

  test.each([-1, NaN, Infinity])('Reject a purchase price of %s euros', (purchasePrice) => {
    expect(() => calculateComparison(golf, { ...grandScenic, purchasePrice }))
      .toThrow('Purchase price must be a finite non-negative number')
  })

  test.each([-1, Infinity])('Reject a resale price of %s euros', (resalePrice) => {
    expect(() => calculateComparison({ ...golf, resalePrice }, grandScenic))
      .toThrow('Resale price must be a finite non-negative number')
  })

  test('Identical prices and replacement terms skip all 100 years of calculations', () => {
    expect(comparisonNotice(golf, { ...golf })).toBe('Both options are equal.')
    expect(calculateComparison(golf, { ...golf }, 0.04, 100)).toEqual([])
  })

  test('A €1,000 item keeps its entered €1,200 resale value and earns €200 on replacement', () => {
    const collectible = { purchasePrice: 1_000, replacementYears: 2, resalePrice: 1_200 }
    const alternative = { purchasePrice: 800, replacementYears: 4, resalePrice: 0 }
    const history = calculateComparison(collectible, alternative, 0, 3)
    expect(history[1].expensiveResidualValue).toBe(1_200)
    expect(history[2].expensiveResidualValue).toBe(1_200)
    expect(history[3].expensiveExpenses).toBe(800)
    expect(history[3].netContributions).toBe(0)
  })
})

describe(`Both €1,000 items are replaced after two years | ${roundingNote}`, () => {
  test('Year 3 — The owner who sells for €600 instead of €400 invests the €200 difference, which grows to €208 at 4%', () => {
    const higherResale = { purchasePrice: 1_000, replacementYears: 2, resalePrice: 600 }
    const lowerResale = { ...higherResale, resalePrice: 400 }
    const years = calculateComparison(higherResale, lowerResale, 0.04, 3)

    // Both owners still hold their original items at the year-two cutoff.
    expect(years[2].netContributions).toBe(0)
    expect(years[2].investmentValue).toBe(0)
    expect(years[3].cheaperExpenses).toBe(1_400)
    expect(years[3].expensiveExpenses).toBe(1_600)
    expect(years[3].netContributions).toBe(200)
    expect(years[3].investmentValue).toBeCloseTo(208, 2)
    expect(calculateComparison(lowerResale, higherResale, 0.04, 3)).toEqual(years)
  })
})
