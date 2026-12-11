// Builds throwaway git histories shaped like this repository's (PRs merged into
// staging with merge commits, releases merged into main) and checks the version
// numbers and What's new notes the release scripts produce.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const scripts = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.github', 'scripts');

function repo() {
  const dir = mkdtempSync(join(tmpdir(), 'gta6-release-'));
  const env = { ...process.env, IMPROVED_PRS: '', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@example.com', MAIN_REF: 'main' };
  const git = (...a) => execFileSync('git', a, { cwd: dir, env, encoding: 'utf8' }).trim();
  let n = 0;
  let pr = 0;
  const commit = (file = `f${++n}.txt`, text = String(n)) => {
    writeFileSync(join(dir, file), `${text}\n`);
    git('add', file);
    git('commit', '-q', '-m', `change ${n}`);
  };
  const pull = (branch, title, file, text) => {
    git('checkout', '-q', '-B', branch, 'staging');
    commit(file, text);
    git('checkout', '-q', 'staging');
    git('merge', '-q', '--no-ff', '-m', `Merge pull request #${++pr} from owner/${branch}`, '-m', title, branch);
  };
  const release = () => {
    git('checkout', '-q', 'main');
    git('merge', '-q', '--no-ff', '-m', `Merge pull request #${++pr} from owner/staging`, '-m', 'Release: things', 'staging');
    git('checkout', '-q', 'staging');
    git('merge', '-q', '--no-ff', '-m', 'Sync main back into staging', 'main');
  };
  const version = (branch) => {
    git('checkout', '-q', branch);
    return execFileSync('bash', [join(scripts, 'app-version.sh'), branch], { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  };
  const notes = (branch) => {
    const v = version(branch);
    return JSON.parse(execFileSync('node', [join(scripts, 'changelog.mjs'), branch], { cwd: dir, env: { ...env, APP_VERSION: v }, encoding: 'utf8' }));
  };
  git('init', '-q', '-b', 'main');
  commit();
  git('checkout', '-q', '-b', 'staging');
  return { git, commit, pull, release, version, notes };
}

test('the first release is 0.1.0 and each later release adds one', () => {
  const r = repo();
  r.pull('chore/5-version', 'Add version tooling', 'VERSION', '0.1.0');
  assert.equal(r.version('staging'), '0.1.0-staging');
  r.pull('feature/2-shell', 'Add the app shell');
  r.release();
  assert.equal(r.version('main'), '0.1.0');
  assert.equal(r.version('staging'), '0.1.1-staging');
  r.pull('fix/9-thing', 'Fix a thing');
  r.release();
  assert.equal(r.version('main'), '0.1.1');
  assert.equal(r.version('staging'), '0.1.2-staging');
});

test('What\'s new lists feature and fix PRs by release and hides chores', () => {
  const r = repo();
  r.pull('chore/5-version', 'Add version tooling', 'VERSION', '0.1.0');
  r.pull('feature/2-shell', 'Add the app shell');
  r.release();
  r.pull('fix/9-thing', 'Fix a thing');
  r.pull('improve/10-look', 'Polish the look');
  const staging = r.notes('staging');
  assert.equal(staging.upcoming.version, '0.1.1-staging');
  assert.deepEqual(staging.upcoming.fixed.map((c) => c.title), ['Fix a thing']);
  assert.deepEqual(staging.upcoming.improved.map((c) => c.title), ['Polish the look']);
  assert.deepEqual(staging.releases.map((x) => x.version), ['0.1.0']);
  assert.deepEqual(staging.releases[0].new.map((c) => c.title), ['Add the app shell']);
  const main = r.notes('main');
  assert.equal(main.upcoming, null);
});

test('What\'s new lists a merge with a custom "Merge PR #N:" subject through SECTION_BY_PR', () => {
  const r = repo();
  r.pull('chore/5-version', 'Add version tooling', 'VERSION', '0.1.0');
  r.git('checkout', '-q', '-B', 'claude/map-filter', 'staging');
  r.commit();
  r.git('checkout', '-q', 'staging');
  // PR #73 is listed in SECTION_BY_PR as improved; #9999 is not, so it stays out.
  r.git('merge', '-q', '--no-ff', '-m', 'Merge PR #73: Clearer map filter', '-m', 'Clearer map filter', 'claude/map-filter');
  r.git('checkout', '-q', '-B', 'claude/other', 'staging');
  r.commit();
  r.git('checkout', '-q', 'staging');
  r.git('merge', '-q', '--no-ff', '-m', 'Merge PR #9999: Unlisted', '-m', 'Unlisted', 'claude/other');
  const up = r.notes('staging').upcoming;
  assert.deepEqual(up.improved.map((c) => c.title), ['Clearer map filter']);
  assert.deepEqual([...up.new, ...up.fixed], []);
});
