import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const suites = [
  'src/domain/test.mjs',
  'src/domain/test-convergence.mjs',
  'src/domain/test-plugins.mjs',
  'src/domain/test-budget.mjs',
  'src/domain/test-ledger-validator.mjs',
]
const failed = []
for (const suite of suites) {
  console.log(`\n===== ${suite} =====`)
  const result = spawnSync(process.execPath, [join(root, suite)], { stdio: 'inherit', cwd: root })
  if (result.status !== 0) failed.push(suite)
}
if (failed.length) {
  console.error(`\nFAIL: ${failed.length}/${suites.length} suite(s) failed: ${failed.join(', ')}`)
  process.exit(1)
}
console.log(`\nPASS: ${suites.length}/${suites.length} suites passed`)
