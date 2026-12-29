import { VerboseReporter } from 'vitest/node'

// Vitest separates the file, group and test name with " > " in verbose output.
export default class SpacedReporter extends VerboseReporter {
  private testNumber = 0

  override onTestRunStart(...args: Parameters<VerboseReporter['onTestRunStart']>) {
    this.testNumber = 0
    super.onTestRunStart(...args)
  }

  override log(...messages: unknown[]) {
    const [line] = messages
    if (typeof line === 'string' && line.includes('.test.ts') && line.includes(' > ')) {
      this.testNumber++
      const prefix = `${this.testNumber}. `
      super.log(prefix + line.trimStart().replaceAll(' > ', '\n') + '\n')
      return
    }

    super.log(...messages)
  }
}
