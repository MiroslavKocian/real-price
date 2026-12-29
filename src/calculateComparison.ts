type Variant = {
  purchasePrice: number
  replacementYears: number
  resalePrice: number
}

const inputErrors = {
  interval: 'Replacement interval must be a positive whole number of years',
  purchase: 'Purchase price must be a finite non-negative number',
  missingResale: 'Enter a resale price. Enter €0 if you expect no proceeds.',
  resale: 'Resale price must be a finite non-negative number',
}

// The form uses the key to translate the error while other callers keep the English message.
export class InputError extends RangeError {
  key: keyof typeof inputErrors

  constructor(key: keyof typeof inputErrors) {
    super(inputErrors[key])
    this.key = key
  }
}

function validateVariant(variant: Variant) {
  const { purchasePrice, replacementYears, resalePrice } = variant
  if (!Number.isSafeInteger(replacementYears) || replacementYears < 1) {
    throw new InputError('interval')
  }
  if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
    throw new InputError('purchase')
  }
  if (resalePrice === undefined || Number.isNaN(resalePrice)) {
    throw new InputError('missingResale')
  }
  if (!Number.isFinite(resalePrice) || resalePrice < 0) {
    throw new InputError('resale')
  }
}

export function comparisonNotice(first: Variant, second: Variant) {
  validateVariant(first)
  validateVariant(second)

  if (
    first.purchasePrice === second.purchasePrice &&
    first.replacementYears === second.replacementYears &&
    first.resalePrice === second.resalePrice
  ) {
    return 'Both options are equal.'
  }
}

function replacementCost(variant: Variant, elapsedYears: number) {
  if (elapsedYears === 0 || elapsedYears % variant.replacementYears !== 0) {
    return 0
  }
  return variant.purchasePrice - variant.resalePrice
}

// The first spending difference determines who invests for the entire comparison.
// Looking ahead on a tie keeps each option in the same column from day one.
export function compareCosts(first: Variant, second: Variant, years: number) {
  const purchaseDifference = first.purchasePrice - second.purchasePrice
  if (purchaseDifference !== 0) return purchaseDifference

  for (let year = 1; year < years; year++) {
    const difference = replacementCost(first, year) - replacementCost(second, year)
    if (difference !== 0) return difference
  }
  return 0
}

// The form and help use percentages. The calculation accepts fractions.
export const annualReturnPercent = { min: 0, max: 100, default: 4 } as const

export function isValidAnnualReturn(annualReturn: number) {
  const { min, max } = annualReturnPercent
  return Number.isFinite(annualReturn) && annualReturn >= min / 100 && annualReturn <= max / 100
}

export function calculateComparison(
  first: Variant,
  second: Variant,
  annualReturn = annualReturnPercent.default / 100,
  years = 3,
) {
  if (!isValidAnnualReturn(annualReturn)) {
    const { min, max } = annualReturnPercent
    throw new RangeError(`Annual return after inflation must be between ${min}% and ${max}%`)
  }
  if (comparisonNotice(first, second)) return []

  const [expensive, cheaper] =
    compareCosts(first, second, years) >= 0 ? [first, second] : [second, first]
  const initialInvestment = expensive.purchasePrice - cheaper.purchasePrice
  // Use the entered resale estimates in today's euros at every age, including year zero.
  const expensiveResidualValue = expensive.resalePrice
  const cheaperResidualValue = cheaper.resalePrice

  const today = {
    year: 0,
    expensiveExpenses: expensive.purchasePrice,
    cheaperExpenses: cheaper.purchasePrice,
    expensiveResidualValue,
    cheaperResidualValue,
    netContributions: initialInvestment,
    investmentValue: initialInvestment,
    netWealthDifference: initialInvestment + cheaperResidualValue - expensiveResidualValue,
  }

  // Only the last snapshot can report a replacement the balance cannot cover.
  const results: (typeof today & { replacementShortfall?: number })[] = [today]
  for (let year = 1; year <= years; year++) {
    const previous = results[year - 1]
    // Replace immediately after the previous snapshot, before earning returns.
    const expensiveCost = replacementCost(expensive, previous.year)
    const cheaperCost = replacementCost(cheaper, previous.year)
    const contribution = expensiveCost - cheaperCost
    const availableBalance = previous.investmentValue + contribution
    if (availableBalance < 0) {
      previous.replacementShortfall = -availableBalance
      break
    }

    const expensiveExpenses = previous.expensiveExpenses + expensiveCost
    const cheaperExpenses = previous.cheaperExpenses + cheaperCost
    const investmentValue = availableBalance * (1 + annualReturn)
    results.push({
      year,
      expensiveExpenses,
      cheaperExpenses,
      expensiveResidualValue,
      cheaperResidualValue,
      netContributions: previous.netContributions + contribution,
      investmentValue,
      // Positive amounts favor the option that invested the savings.
      netWealthDifference: investmentValue + cheaperResidualValue - expensiveResidualValue,
    })
  }

  return results
}
