#!/usr/bin/env node

/**
 * Cut a milestone release: derive the version from the commits, write the changelog
 * section, bump every workspace manifest, commit, tag.
 *
 *   node scripts/release.mjs --title "Foundation"        infer the bump, cut a release
 *   node scripts/release.mjs --as 0.2.0                  force the version
 *   node scripts/release.mjs --dry-run                   print everything, change nothing
 *
 * The release is always its own commit, never an amend of the last one. Amending
 * rewrites the hash — and the changelog entry that was just written cites that hash,
 * so the very first thing the release would do is make its own record wrong.
 *
 * ## Why this and not `semantic-release`
 *
 * `semantic-release` is built to publish to a registry from CI: it wants a token, a
 * branch policy and a plugin chain, and it decides when to release by watching pushes.
 * This repo publishes nothing, has one author and releases when a *phase* lands — a
 * judgement call a push cannot make. What is actually wanted is the useful half:
 * conventional commits in, a Keep a Changelog section and an annotated tag out. That
 * half is ~200 lines and has no supply chain.
 *
 * It reads commits, writes two files and tags. It never pushes — see AGENTS.md.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHANGELOG_PATH = join(REPO_ROOT, 'CHANGELOG.md');
const MANIFEST_PATH = join(REPO_ROOT, 'package.json');
const WORKSPACE_PATH = join(REPO_ROOT, 'pnpm-workspace.yaml');
const REPO_URL = 'https://github.com/DD-UX/calator';

/* -------------------------------------------------------------------------- */
/* Workspaces                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Every manifest in the repo moves together, root included.
 *
 * The tag is a statement about the whole tree — there is one release, not eight — so a
 * root that says 0.3.0 above seven workspaces still saying 0.1.0 is a repo that cannot
 * answer "what version is this?". Nothing here is published, so the numbers exist purely
 * to be read; letting them disagree costs the only thing they were for.
 *
 * Safe to do bluntly because every internal dependency is declared `workspace:*`: no
 * range mentions a version, so no dependency block needs rewriting and the lockfile does
 * not move. If that ever changes to `workspace:^`, this function has to rewrite ranges
 * too — and the lockfile becomes part of the release commit.
 */
function workspaceGlobs() {
  // A two-line targeted read rather than a YAML dependency: the only thing needed from
  // this file is the `packages:` list, and it is a flat list of quoted globs. Anything
  // more elaborate in that block should fail loudly here rather than be half-understood.
  const lines = readFileSync(WORKSPACE_PATH, 'utf8').split('\n');
  const start = lines.findIndex((line) => line.startsWith('packages:'));
  if (start === -1) throw new Error('pnpm-workspace.yaml is missing its "packages:" list');

  const globs = [];
  for (const line of lines.slice(start + 1)) {
    const match = /^\s+-\s+'(?<glob>[^']+)'\s*$/.exec(line);
    if (match?.groups?.glob === undefined) break;
    globs.push(match.groups.glob);
  }

  if (globs.length === 0) throw new Error('pnpm-workspace.yaml lists no package globs');
  return globs;
}

function manifestPaths() {
  const found = workspaceGlobs().flatMap((glob) =>
    globSync(`${glob}/package.json`, { cwd: REPO_ROOT }).map((path) => join(REPO_ROOT, path)),
  );

  // Root last is deliberate: it is the manifest the version is READ from, so writing it
  // first would make a crash mid-loop leave the root claiming a version no workspace has.
  return [...found.sort(), MANIFEST_PATH];
}

/** Rewrites `version` in place, preserving key order and every other field. */
function bumpManifest(path, version) {
  const manifest = JSON.parse(readFileSync(path, 'utf8'));
  writeFileSync(path, `${JSON.stringify({ ...manifest, version }, null, 2)}\n`);
  return relative(REPO_ROOT, path);
}

/* -------------------------------------------------------------------------- */
/* Shell                                                                       */
/* -------------------------------------------------------------------------- */

function git(...args) {
  // stderr is piped rather than inherited so that an *expected* failure — `describe`
  // on a repo with no tags — does not print "fatal:" to a console where it reads as
  // a real error.
  return execFileSync('git', args, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function gitOrNull(...args) {
  try {
    return git(...args);
  } catch {
    return null;
  }
}

/**
 * Runs Prettier over the files this script generated, in place.
 *
 * Called through the local binary rather than through `pnpm format`, which would walk the
 * whole repo: the release must not depend on unrelated files already being clean, and it
 * must not quietly reformat them into the release commit either.
 *
 * `--cache` is deliberately absent. Everything here was written microseconds ago, and
 * Prettier's cache is keyed on mtime and size — the exact pair most likely to collide on
 * a file rewritten within the same second.
 */
function formatted(...paths) {
  execFileSync('pnpm', ['exec', 'prettier', '--write', '--log-level', 'warn', ...paths], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

/* -------------------------------------------------------------------------- */
/* Conventional commits                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Keep a Changelog names six sections and none of them is "chore". Dropping the types
 * it does not name would have made this repo's first release an empty heading — the
 * foundation commit is a `chore:`. So the map is total: every commit lands somewhere,
 * and `Internal` carries the plumbing.
 */
const SECTIONS = [
  ['breaking', 'Breaking'],
  ['added', 'Added'],
  ['changed', 'Changed'],
  ['fixed', 'Fixed'],
  ['removed', 'Removed'],
  ['security', 'Security'],
  ['docs', 'Documentation'],
  ['internal', 'Internal'],
];

const TYPE_TO_SECTION = {
  feat: 'added',
  fix: 'fixed',
  perf: 'changed',
  refactor: 'changed',
  style: 'changed',
  revert: 'removed',
  security: 'security',
  docs: 'docs',
  chore: 'internal',
  build: 'internal',
  ci: 'internal',
  test: 'internal',
};

const HEADER = /^(?<type>[a-z]+)(?:\((?<scope>[^)]+)\))?(?<bang>!)?: (?<subject>.+)$/;

function parseCommits(range) {
  // %x1f separates fields, %x1e separates records — both are control characters no
  // commit message contains, which a newline emphatically is not.
  const raw = git('log', '--no-merges', '--format=%H%x1f%s%x1f%b%x1e', ...(range ? [range] : []));
  if (raw === '') return [];

  return raw
    .split('\x1e')
    .map((record) => record.trim())
    .filter((record) => record !== '')
    .map((record) => {
      const [hash = '', subject = '', body = ''] = record.split('\x1f');
      const match = HEADER.exec(subject);
      const breaking = Boolean(match?.groups?.bang) || /^BREAKING[ -]CHANGE:/m.test(body);

      return {
        hash: hash.slice(0, 7),
        breaking,
        type: match?.groups?.type ?? null,
        scope: match?.groups?.scope ?? null,
        subject: match?.groups?.subject ?? subject,
      };
    });
}

/* -------------------------------------------------------------------------- */
/* Versioning                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Pre-1.0, a breaking change bumps the MINOR rather than the major. That is what the
 * spec means by "anything MAY change at any time" while major is zero, and shipping
 * v1.0.0 because an internal type moved would claim a stability this does not have.
 */
function nextVersion(current, commits, previousTag) {
  // Nothing has ever been tagged, so the manifest's version has not been claimed yet.
  // Bumping here would burn v0.1.0 and open the changelog at v0.1.1, with no v0.1.0
  // to compare against.
  if (previousTag === null) return current;

  const [major = 0, minor = 0, patch = 0] = current.split('.').map(Number);

  const breaking = commits.some((commit) => commit.breaking);
  const feature = commits.some((commit) => commit.type === 'feat');

  if (breaking) {
    return major === 0 ? `0.${minor + 1}.0` : `${major + 1}.0.0`;
  }
  if (feature) return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

/* -------------------------------------------------------------------------- */
/* Rendering                                                                   */
/* -------------------------------------------------------------------------- */

function renderSection(version, title, commits, previousTag) {
  const grouped = new Map();

  for (const commit of commits) {
    const key = commit.breaking ? 'breaking' : (TYPE_TO_SECTION[commit.type ?? ''] ?? 'internal');
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(commit);
  }

  // UTC, matching `todayIso()` in `@calator/schemas/date-range`. Every date this repo
  // writes down is UTC; a changelog that quietly used the author's local calendar
  // would be the one exception, and exceptions are what people trip over.
  const date = new Date().toISOString().slice(0, 10);
  const heading = title ? `## [${version}] — ${date} — ${title}` : `## [${version}] — ${date}`;
  const lines = [heading, ''];

  for (const [key, label] of SECTIONS) {
    const entries = grouped.get(key);
    if (entries === undefined) continue;

    lines.push(`### ${label}`, '');
    for (const commit of entries) {
      const scope = commit.scope === null ? '' : `**${commit.scope}:** `;
      lines.push(`- ${scope}${commit.subject} (\`${commit.hash}\`)`);
    }
    lines.push('');
  }

  const compare =
    previousTag === null
      ? `[${version}]: ${REPO_URL}/releases/tag/v${version}`
      : `[${version}]: ${REPO_URL}/compare/${previousTag}...v${version}`;

  return { body: lines.join('\n').trimEnd(), compare };
}

const CHANGELOG_PREAMBLE = `# Changelog

All notable changes to Călător are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), the
versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html), and the
entries are generated from [Conventional Commits](https://www.conventionalcommits.org)
by \`scripts/release.mjs\`. Releases mark **milestones**, not pushes: a version is cut
when a phase lands and the full gate is green.

## [Unreleased]
`;

function updateChangelog(existing, section) {
  const marker = '## [Unreleased]';
  const index = existing.indexOf(marker);

  if (index === -1) throw new Error(`CHANGELOG.md is missing its "${marker}" heading`);

  const head = existing.slice(0, index + marker.length);
  const tail = existing.slice(index + marker.length);

  // Each part is trimmed at BOTH ends and re-joined here, rather than each part being
  // trusted to carry the right number of newlines. Counting `\n`s by hand across four
  // concatenated pieces is how v0.3.0 shipped a double blank line that failed
  // `format:check` — in the release commit itself, which cannot be amended once tagged.
  // Normalising at the joint makes spacing a property of this function instead of a
  // property of whatever each renderer happened to append.
  const sections = [head.trimEnd(), section.body.trim(), tail.trim()].filter((p) => p !== '');

  // The compare link joins the reference-definition block at the very bottom, so it is
  // appended with a SINGLE newline — a blank line here would split one link block into two.
  return `${sections.join('\n\n')}\n${section.compare.trim()}\n`;
}

/* -------------------------------------------------------------------------- */
/* Entry point                                                                 */
/* -------------------------------------------------------------------------- */

function parseArgs(argv) {
  const options = { title: null, as: null, dryRun: false };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    // `--` is the conventional end-of-options marker, and older pnpm required it to
    // forward arguments to a script. Rejecting it turns muscle memory into a stack trace.
    if (arg === '--') continue;
    else if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--title') options.title = argv[(i += 1)] ?? null;
    else if (arg === '--as') options.as = argv[(i += 1)] ?? null;
    else throw new Error(`Unknown argument: ${arg}`);
  }

  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));

  const previousTag = gitOrNull('describe', '--tags', '--abbrev=0');
  const range = previousTag === null ? null : `${previousTag}..HEAD`;
  const commits = parseCommits(range);

  if (commits.length === 0) {
    console.error(`Nothing to release: no commits since ${previousTag ?? 'the first commit'}.`);
    process.exit(1);
  }

  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
  const version = options.as ?? nextVersion(manifest.version, commits, previousTag);
  const section = renderSection(version, options.title, commits, previousTag);

  const existing = existsSync(CHANGELOG_PATH)
    ? readFileSync(CHANGELOG_PATH, 'utf8')
    : CHANGELOG_PREAMBLE;

  const changelog = updateChangelog(existing, section);
  const manifests = manifestPaths();

  if (options.dryRun) {
    console.log(`v${manifest.version} → v${version}  (${commits.length} commits)\n`);
    console.log(section.body);
    console.log(`\n${section.compare}\n`);
    console.log(`Manifests that would move (${manifests.length}):`);
    for (const path of manifests) {
      const current = JSON.parse(readFileSync(path, 'utf8')).version;
      console.log(`  ${relative(REPO_ROOT, path)}  ${current} → ${version}`);
    }
    return;
  }

  writeFileSync(CHANGELOG_PATH, changelog);
  const written = manifests.map((path) => bumpManifest(path, version));

  // Format what we just generated BEFORE staging it. A release commit is the one commit
  // in the repo that cannot be amended after the fact — the tag is already pointing at
  // it — so it is also the one commit that must not be able to fail `format:check`. The
  // generator being careful is not enough: `--write` makes Prettier, not this script, the
  // authority on layout, which is the rule everywhere else in the repo.
  formatted(CHANGELOG_PATH, ...written);

  git('add', 'CHANGELOG.md', ...written);
  git('commit', '-m', `chore(release): v${version}`);

  const message = options.title ? `v${version} — ${options.title}` : `v${version}`;
  git('tag', '-a', `v${version}`, '-m', message);

  console.log(`Tagged v${version}. Not pushed — that is yours to do.`);
}

main();
