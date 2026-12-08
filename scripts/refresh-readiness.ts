import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { suiteChecks, type RecordedSuite } from '../src/lib/readiness';

type SuiteResult = {
  name: string;
  status: string;
  assertionResults: Array<{ status: string; title: string }>;
};

const files = suiteChecks.flatMap(check => check.suites.map(name => `tests/${name}.test.ts`));
const directory = mkdtempSync(path.join(tmpdir(), 'clientwave-readiness-'));
const reportPath = path.join(directory, 'vitest.json');
const output = path.resolve('src/lib/readiness-test-results.json');
const temporary = output + '.' + randomUUID() + '.tmp';
try {
  const run = spawnSync(process.execPath, [
    require.resolve('vitest/vitest.mjs'), 'run', ...files, '--maxWorkers=2', '--minWorkers=1',
    '--reporter=json', '--outputFile', reportPath,
  ], { stdio: 'inherit' });
  if (run.error) throw run.error;
  const report = JSON.parse(readFileSync(reportPath, 'utf8')) as { success: boolean; testResults: SuiteResult[] };
  const records: Record<string, RecordedSuite> = {};
  const checkedAt = new Date().toISOString();
  const unexplainedFailure = !report.success && !report.testResults.some(suite => suite.status === 'failed');
  for (const file of files) {
    const suite = report.testResults.find(item => path.resolve(item.name) === path.resolve(file));
    const cases = suite?.assertionResults ?? [];
    const passed = cases.filter(item => item.status === 'passed').length;
    const failures = cases.filter(item => item.status === 'failed').map(item => item.title);
    let result: RecordedSuite['result'] = 'unverified';
    if (suite?.status === 'failed' || failures.length > 0) result = 'failed';
    else if (!unexplainedFailure && suite?.status === 'passed' && passed > 0 && passed === cases.length) result = 'passed';
    records[file] = { checkedAt, result, passed, total: cases.length, failures };
    console.log(`${file} — ${result} (${passed}/${cases.length})`);
  }
  writeFileSync(temporary, JSON.stringify(records, null, 2) + '\n');
  renameSync(temporary, output);
  if (run.status !== 0 || Object.values(records).some(record => record.result !== 'passed')) process.exitCode = 1;
} finally {
  rmSync(temporary, { force: true });
  rmSync(directory, { recursive: true, force: true });
}
