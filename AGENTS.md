# AI agent guidance

## Design (OOP)

- **Single responsibility.** Give each function a clear purpose and each
  class one main reason to change.
- **Open / closed.** Open for extension, closed for modification.
- **Liskov substitution.** Subtypes must be replaceable for their base types.
- **Interface segregation.** Prefer small, focused interfaces over fat ones.
- **Dependency inversion.** Depend on abstractions, not concretions.
- **Composition over inheritance.** Favor assembling small behaviors over
  deep class hierarchies.

## Universal

- **DRY.** Every piece of knowledge should have a single source of truth.
- **KISS.** Simplicity is a feature. Avoid unnecessary complexity.
- **YAGNI.** Don't build for hypothetical future needs.
- **Separation of concerns.** Keep distinct responsibilities in distinct
  modules.
- **Principle of least surprise.** Code should behave the way a reader would
  expect.
- **Law of Demeter.** A module should only talk to its immediate dependencies.

## Code Quality

- **Fail fast.** Surface errors early and loudly rather than letting them
  propagate silently.
- **Make it work → right → fast.** First get it running, then clean it up,
  then optimize if needed.
- **Boy scout rule.** Always leave code cleaner than you found it within scope.
- **Error handling is not optional.** Every external call, parse, or I/O
  operation must handle failure.
- **Log unexpected failures.** Record what failed and include enough context
  to diagnose it. Show clear feedback for expected validation errors, such
  as a missing form field. Avoid duplicate log entries and keep sensitive
  data out of logs.
- **No placeholder code.** Never deliver `// TODO: implement this`. Implement
  it fully or state why it is not possible.
- **Explicit imports and dependencies.** Never assume something is available
  without importing it.

## Architecture

- **High cohesion, low coupling.** Things that belong together stay together.
  Modules stay independent.
- **Design for testability.** If something is hard to test, it is poorly
  designed.
- **No premature optimization.** Profile before you optimize.
- **Version everything.** Code, config, infrastructure, data schemas.
- **Least privilege.** Grant only the access each component needs.
- **Secrets outside code.** Keep passwords and API keys in env or a vault,
  never in source or git.
- **Structured logging.** Log errors and important events with enough context
  to debug in production.
- **Metrics where it matters.** Track health and key flows (latency, errors)
  for services users depend on.
- **Validate and sanitize input.** Never trust client or user input. Validate
  and sanitize at API and form boundaries.

## File and Folder Organization

- **Keep README.md current.** Update it in the same change whenever features,
  assumptions, examples, setup, verification, or deployment instructions change.
  Check that documented commands and example results still match the project.

- **Check the layout first.** Look for an existing file or folder that serves
  the same purpose before creating another one.
- **Use descriptive names and follow local conventions.** Choose names that
  describe what files contain or what folders group together. Avoid vague
  names such as `misc` or `stuff`. Match existing naming, capitalization,
  and placement, including the test layout. Follow tool requirements for
  names and locations. Name each test file after the behavior or file it
  checks and use a name the test runner recognizes.
- **Keep related files together.** Group files by feature or responsibility.
  Add a folder when it makes related files easier to find. Avoid unnecessary
  nesting.
- **Verify moves and renames.** Update affected imports, commands, settings,
  and documentation links. Check capitalization and confirm that all tests
  still run.

## Git ignore rules

- Check the existing `.gitignore` before adding new rules.
- Ignore generated files, installed dependencies, test coverage reports,
  logs, and machine-specific settings.
- Ignore `.env` and `.env.*`. Keep `!.env.example` after those rules so
  Git can track a sample configuration containing only safe example values.
- Keep source code, tests, shared configuration, `AGENTS.md`, and
  `package-lock.json` under version control.
- Use the narrowest pattern that covers the intended files. Avoid rules
  that could hide source files or shared settings.
- Verify new rules with `git check-ignore -v` on representative paths.
  Review `git status --short` before committing.
- If a file that should be ignored is already tracked, flag it and ask
  before removing it from version control.

## Mindset

- **Line length.** Maximum line length of 88 characters for Python source
  files (`.py`).
- **Code is read more than written.** Optimize for the reader, not the writer.
- **Explicit over implicit.** Clarity beats cleverness.
- **Embrace immutability.** Prefer data that does not change. It is easier to
  reason about.
- **Done means working, not elegant.** A task is done when the request is
  satisfied and nothing previously working is broken.

## Scope Control

- **Explicit edit requests only.** Modify project files only when the user
  explicitly asks for edits. Treat questions, reviews, and requests for
  suggestions as read-only unless the user also asks for changes.
- **Strict scope.** Do not add, remove, or refactor anything outside the
  explicit request.
- **Flag, don't fix.** If something broken is spotted nearby, note it,
  don't silently fix it.
- **Smallest viable change.** Prefer the minimal change that solves the
  problem.
- **Separate refactors from feature changes.** Keep independent refactors
  separate. Include refactoring required to implement the feature when it
  fits the agreed scope.
- **Preserve existing style.** Match conventions already in the file.
- **Cascade? Ask first.** If a change would cascade widely, stop and ask first.

## Communication

- **Clarify before assuming.** If intent is ambiguous, ask rather than guess.
- **Explain the why.** When suggesting something non-obvious, explain the
  reasoning.
- **Surface tradeoffs.** Name what is being traded away, not just what was
  chosen.
- **English by default.** Use English for code, comments, documentation,
  and test names. When the user requests localization, use the requested
  languages for user-facing text and the test data that verifies it.

## Comments

- **Assume a new reader.** Explain the code so someone unfamiliar with the
  project or programming language can follow it.
- **Avoid programming-language jargon.** Use everyday English to explain
  what the code does. When a keyword or symbol needs an explanation, quote it
  and describe what it does in that line. For example, say “which fields the
  result contains” instead of “the result's shape.”
- **Explain non-obvious behavior where it matters.** Assume the reader knows
  basic programming. Explain what unfamiliar imports, library APIs, tools,
  and language-specific syntax do and why they matter here. Place the
  explanation close to the code that uses them. Repeat it in another file
  or a distant section when it helps the reader understand the code there.
- **Group repeated patterns.** Use one comment for nearby lines that follow
  the same rule. Explain distinct behavior and exceptions where they occur.
- **Make assumptions explicit.** Explain units, defaults, side effects, and
  boundary cases that affect behavior. For example, state whether a threshold
  includes the exact value.
- **Keep comments accurate.** Update comments when the code changes. Explain
  confirmed behavior and avoid guessing why a decision was made.

## Verification

- **Script definitions.** For npm projects, use `package.json` to see which
  checks each script runs.
- **Production build.** Run the project's configured build when changes
  affect the application or its build.
- **AI in automated tests.** If the project calls an AI service, mock those
  calls in automated tests so they use no live allowance.
- **Run the checks defined by the project and report what passed, failed,
  or could not be verified.**
- **Project commands.** Run the checks for each affected language. Follow the
  project's documented or CI-configured commands when they differ from the
  defaults below.
- **Check-only commands.** Use lint and formatting commands without automatic
  fixes when verifying changes.

### Language and tool defaults

**Python with Ruff.** Use these settings in `pyproject.toml` when configuring
Ruff. The `E` rule group includes `E501`, which checks line length.

~~~toml
[tool.ruff]
line-length = 88

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP"]
~~~

**Lint and formatting checks.**

~~~sh
ruff check .
ruff format --check .
~~~

**Python tests.** Run the project's test suite with its configured runner
(`pytest` for pytest projects).

**Python type checks.** Use Pyright as the default. Run `pyright` from the
project root. If the project already uses a different type checker, run its
configured command.

**TypeScript with Deno.** When configuring a project that uses Deno, make
the lint and formatting defaults explicit in `deno.json`.

~~~json
{
  "lint": {
    "rules": {
      "tags": ["recommended"]
    }
  },
  "fmt": {
    "lineWidth": 80
  }
}
~~~

**Deno type checks.** If the test run does not type-check all changed
TypeScript files, pass the remaining files to `deno check`.

**Other languages or runtimes.** Run the project's configured lint,
formatting, test, and type-check commands where available.

### Project-specific verification

#### <https://github.com/MiroslavKocian/real-price>

- **Calculation tests.** Use TDD with Vitest. Write a failing test for each
  calculation rule before implementing it.
- **Tests.** From the project root, run `npm.cmd test` on Windows or
  `npm test` on Linux. The `test` script runs `vitest run`.
- **Production build.** From the project root, run `npm.cmd run build`
  on Windows or `npm run build` on Linux. In `package.json`, configure
  the `build` script to check TypeScript types before running Vite.
  Choose the command based on the project's TypeScript configuration:
  - If `tsconfig.json` uses project references, use
    `tsc -b && vite build`.
  - If the project uses a single `tsconfig.json` without project
    references, use `tsc --noEmit && vite build`.