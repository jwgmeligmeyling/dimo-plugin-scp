// Checks the version, and with --publish also that the plugin is ready for a
// release. Prints the release notes from CHANGELOG.md.
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const problems = [];

const { version, engines } = JSON.parse(read('.dimo-plugin/plugin.json'));
// Dimo offers only stable versions as updates.
if (!/^\d+\.\d+\.\d+$/.test(version)) problems.push(`${version} is not a stable x.y.z version`);
const others = {
  'package.json': JSON.parse(read('package.json')).version,
  'worker/scp-mcp.mjs': read('worker/scp-mcp.mjs').match(/name: 'dimo-scp', version: '([^']+)'/)?.[1],
};
for (const [path, found] of Object.entries(others)) {
  if (found !== version) problems.push(`${path} has version ${found}, but plugin.json has ${version}`);
}

const notes = read('CHANGELOG.md')
  .split(/^## /m)
  .slice(1)
  .map((section) => section.split('\n'))
  .find(([heading]) => heading.trim() === version)
  ?.slice(1)
  .join('\n')
  .trim();
if (!notes) problems.push(`CHANGELOG.md has no notes under "## ${version}"`);

if (process.argv.includes('--publish')) {
  // Dimo 0.6.1 was released without conversation-scoped plugin MCPs.
  const [, major, minor, patch] = engines.dimo.match(/^>=(\d+)\.(\d+)\.(\d+) /) ?? [];
  if (!(major > 0 || minor > 6 || (minor == 6 && patch > 1))) {
    problems.push(`plugin.json allows Dimo "${engines.dimo}", but the plugin needs a version after 0.6.1`);
  }
  if (/no released dimo version/i.test(read('README.md').replace(/\s+/g, ' '))) {
    problems.push('README.md still says that no released Dimo version can run this plugin');
  }
}

if (problems.length) {
  console.error(problems.map((problem) => `- ${problem}`).join('\n'));
  process.exit(1);
}
console.log(notes);
