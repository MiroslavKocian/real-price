type Variant = {
  purchasePrice: number
  replacementYears: number
  resalePrice: number
}

function replacementCost(variant: Variant, elapsedYears: number) {
  if (elapsedYears === 0 || elapsedYears % variant.replacementYears !== 0) {
    return 0
  }
  return variant.purchasePrice - variant.resalePrice
}

function residualValue(variant: Variant, year: number) {
  // On the replacement anniversary the owner still holds the old item.
  const age = ((year - 1) % variant.replacementYears) + 1
  const depreciation = variant.purchasePrice - variant.resalePrice
  return variant.purchasePrice - depreciation * (age / variant.replacementYears)
}

export function calculateComparison(
  first: Variant,
  second: Variant,
  annualReturn = 0.04,
  years = 3,
) {
  // Purchase prices determine the roles once, even if later costs reverse.
  const [expensive, cheaper] =
    first.purchasePrice >= second.purchasePrice ? [first, second] : [second, first]
  const initialInvestment = expensive.purchasePrice - cheaper.purchasePrice

  const today = {
    year: 0,
    expensiveExpenses: expensive.purchasePrice,
    cheaperExpenses: cheaper.purchasePrice,
    expensiveResidualValue: expensive.purchasePrice,
    cheaperResidualValue: cheaper.purchasePrice,
    netContributions: initialInvestment,
    investmentValue: initialInvestment,
  }

  // The real annual return is a fraction, so 0.04 means 4% after inflation.
  const results = [today]
  for (let year = 1; year <= years; year++) {
    const previous = results[year - 1]
    // Replace immediately after the previous snapshot, before earning returns.
    const expensiveCost = replacementCost(expensive, previous.year)
    const cheaperCost = replacementCost(cheaper, previous.year)
    const contribution = expensiveCost - cheaperCost
    results.push({
      year,
      expensiveExpenses: previous.expensiveExpenses + expensiveCost,
      cheaperExpenses: previous.cheaperExpenses + cheaperCost,
      expensiveResidualValue: residualValue(expensive, year),
      cheaperResidualValue: residualValue(cheaper, year),
      netContributions: previous.netContributions + contribution,
      investmentValue: (previous.investmentValue + contribution) * (1 + annualReturn),
    })
  }

  return results
}
