# Real Price

[Open the calculator](https://miroslavkocian.github.io/real-price/) · [Deployment history](https://github.com/MiroslavKocian/real-price/actions/workflows/pages.yml)

Real Price compares two purchases and estimates how much wealth you could build by investing the savings in ETF VGLA. It accounts for when each item needs replacing, what you receive when you sell it, and how long each contribution earns returns.

The calculator runs entirely in your browser. Choose English or Slovak and enter your own prices in today's euros.

## Compare two options

1. Enter a name, purchase price, replacement interval in whole years, and resale price for each option. Enter €0 if you expect no sale proceeds.
2. Set the annual return after inflation. The default is 4%. You can enter any percentage from 0% to 100%, including decimals.
3. Select 10, 20, 30, 50, or 100 years. The chart follows the wealth difference up to that year. The table shows spending, net contributions, investment value, and the wealth difference across all five horizons.

## Worked example

The prefilled example compares a new Golf with a used Grand Scénic. These prices are illustrative estimates in today's euros.

| Option | Purchase price | Replace every | Resale price |
| --- | ---: | ---: | ---: |
| Golf | €26,990 | 5 years | €17,100 |
| Grand Scénic | €11,900 | 10 years | €3,400 |

Choosing the Grand Scénic frees **€15,090** to invest today. After five years, replacing the Golf would cost €26,990 minus €17,100 from the sale. Keeping the Grand Scénic lets you invest another **€9,890**.

At a 4% annual return after inflation, just before both replacements at year 10:

| Result | Amount |
| --- | ---: |
| Golf spending after one resale and replacement | €36,880.00 |
| Grand Scénic spending | €11,900.00 |
| Net contributions | €24,980.00 |
| ETF VGLA balance | €34,369.58 |
| **Wealth advantage with the Grand Scénic** | **€20,669.58** |

The investment balance includes €9,389.58 in gains. To compare total wealth, add the Grand Scénic's €3,400 value and subtract the Golf's €17,100 value. Both cars are still owned at this point.

## Calculation rules

- **Timing.** Year 0 records both purchases. Each yearly snapshot comes immediately before any replacement due on that date. Replacement savings earn a return starting in the following year.
- **Cash flows.** The option that costs less initially invests the difference. If prices match, the first difference in replacement costs determines who invests. Later savings add to the investment, and extra costs reduce it. When both items are replaced together, only the net difference moves.
- **Insufficient funds.** If the withdrawal exceeds the investment, the comparison stops and reports the shortfall. An exact match leaves €0 and the comparison continues.
- **Resale values.** The entered resale price applies throughout ownership, including purchase day. This can produce a wealth difference immediately. Resale prices may exceed purchase prices.
- **Purchasing power.** Purchase and resale prices stay constant in today's euros. The return is an assumption after inflation. Operating costs are excluded. Calculations carry fractional cents forward and round amounts for display.

## Run locally

Use Node.js 24 with npm. The browser tests also require Google Chrome. From the repository root, run:

~~~sh
npm ci
npm run dev
~~~

Open the local address printed by Vite. On Windows PowerShell, use `npm.cmd` in place of `npm`.

## Verify and publish

| Command | Purpose |
| --- | --- |
| `npm test` | Run the [calculation tests](src/calculateComparison.test.ts) and [Chrome browser tests](tests/App.test.ts) with Vitest. |
| `npm run lint` | Check the code with ESLint. |
| `npm run build` | Check TypeScript and build the static site in `dist/`. |
| `npm run preview` | Serve the production build locally. |

The [calculation](src/calculateComparison.ts) runs independently of React. The [form](src/App.tsx) and [results](src/Results.tsx) use the same yearly records. English and Slovak text lives in [languages.ts](src/languages.ts).

Each push to `main` runs the [GitHub Pages workflow](.github/workflows/pages.yml). After lint, tests, and the production build pass, GitHub publishes the contents of `dist/`. You can also run the workflow manually from GitHub Actions.
