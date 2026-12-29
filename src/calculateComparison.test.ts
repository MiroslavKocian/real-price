import { expect, test } from 'vitest'
import { calculateComparison } from './calculateComparison'

test('invests the purchase price difference on day one', () => {
  const golf = { purchasePrice: 26_990, replacementYears: 5, resalePrice: 16_490 }
  const grandScenic = { purchasePrice: 11_900, replacementYears: 10, resalePrice: 3_300 }

  // Year zero records both purchases in euros before any investment return.
  const [today] = calculateComparison(golf, grandScenic)

  expect(today).toMatchObject({
    year: 0,
    expensiveExpenses: 26_990,
    cheaperExpenses: 11_900,
    netContributions: 15_090,
    investmentValue: 15_090,
  })
})
