/** Only an actual assertion establishes a catch. Other errors are retained as diagnostics. */
export function mutationResult({ code, signal, timedOut, report }) {
  let events;
  try { events = report.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line)); }
  catch { return { outcome: 'unclear', failed: [], why: 'invalid test report' }; }
  const summary = events.findLast((e) => e.type === 'test:summary');
  const failures = events.filter((e) => e.type === 'test:fail' && e.failureType !== 'subtestsFailed');
  const asserted = failures.filter((e) => e.failureType === 'testCodeFailure' && e.code === 'ERR_ASSERTION' && e.file?.endsWith('.test.mjs'));
  const otherFailures = failures.filter((e) => !asserted.includes(e));
  const failed = asserted.map((e) => e.name);
  const result = (outcome, why = '') => ({ outcome, failed, why, assertions: asserted, otherFailures, failures, summary });
  if (timedOut || signal) return result('unclear', timedOut ? 'timed out' : `signal ${signal}`);
  if (!summary?.counts?.tests || summary.counts.cancelled || summary.counts.skipped || summary.counts.todo) return result('unclear', 'incomplete test run');
  if (code === 0 && summary.success && summary.counts.failed === 0 && failures.length === 0) return result('passed');
  // A dependent test may also fail after a guard was removed. That error is not evidence, but it
  // does not erase a different test's actual assertion. File crashes and unfinished runs do.
  const completedTests = failures.every((e) => ['testCodeFailure', 'hookFailed'].includes(e.failureType)
    && !(e.code === 'ERR_TEST_FAILURE' && (e.name === e.file || e.file?.endsWith(`/${e.name}`))));
  if (code === 1 && !summary.success && asserted.length > 0 && completedTests) return result('caught');
  return result('unclear', 'no test-body assertion, or an infrastructure failure');
}
