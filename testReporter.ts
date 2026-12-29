import { VerboseReporter } from 'vitest/node'

// Vitest separates the file, group and test name with " > " in verbose output.
export default class SpacedReporter extends VerboseReporter {
  override log(...messages: unknown[]) {
    const [line] = messages
    if (typeof line === 'string' && line.includes('.test.ts') && line.includes(' > ')) {
      super.log(line.replaceAll(' > ', '\n   ') + '\n')
      return
    }

    super.log(...messages)
  }
}
