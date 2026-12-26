// npm test: every check in one go. Independent checks run side by side; the browser tests need the build.
const { bin, run } = require('./lib');

const ng = bin('frontend', '@angular/cli/bin/ng.js');
const CHECKS = {
  'API code style': ['backend', [bin('backend', 'eslint/bin/eslint.js'), '.']],
  'API tests': ['backend', ['--test', 'test/']],
  'Web type check': ['frontend', [bin('frontend', '@angular/compiler-cli/bundles/src/bin/ngc.js'), '-p', 'tsconfig.app.json', '--noEmit']],
  'Web tests': ['frontend', [ng, 'test', '--watch=false', '--code-coverage']],
  'Web build': ['frontend', [ng, 'build', '--configuration', 'production,e2e']],
  'Browser tests': ['e2e', ['--test', 'tests/']],
};
let failed = false;

async function check(name) {
  const started = Date.now();
  const { lines, done } = run(name, ...CHECKS[name], { quiet: true });
  const ok = (await done) === 0;
  const summary = lines.map((l) => l.match(/^. (pass|fail) (\d+)/) || l.match(/TOTAL: (\d+) (SUCCESS)/)).filter(Boolean).map((m) => m.slice(1).join(' ').toLowerCase()).join(', ');
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(16)} ${Math.round((Date.now() - started) / 1000)}s  ${summary}`);
  if (!ok) {
    failed = true;
    console.log(lines.filter((l) => !/Executed \d+ of/.test(l)).slice(-60).map((l) => `      ${l}`).join('\n'));
  }
  return ok;
}

(async () => {
  await Promise.all(['API code style', 'API tests', 'Web type check'].map(check));
  // One Angular compiler at a time: together they can exhaust a small machine's memory.
  await check('Web tests');
  if (await check('Web build')) await check('Browser tests');
  console.log(failed ? '\nSome checks failed.' : '\nEverything passed.');
  process.exitCode = failed ? 1 : 0;
})();
