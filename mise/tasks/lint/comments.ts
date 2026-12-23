#!/usr/bin/env node
//MISE description="Hold the number of comments in each file to comment-baseline.json"
//USAGE flag "--tighten" help="Lower the baseline to the current count; never raises it"
//USAGE flag "--list" help="Print every comment as file:line: text"
//USAGE arg "[dir]" help="Git repository to check" default="."
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { isFields, isList, sure } from '../../../site/typed.ts';

const LANGUAGES: Readonly<Record<string, string>> = {
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.ts': 'typescript',
  '.rs': 'rust',
  '.py': 'python',
  '.sh': 'bash',
  '.html': 'html',
  '.css': 'css',
  '.yaml': 'yaml',
  '.yml': 'yaml',
};
const SHEBANGS: [pattern: RegExp, language: string][] = [
  [/^#!.*\b(bash|sh)\b/, 'bash'],
  [/^#!.*\bnode\b/, 'javascript'],
  [/^#!.*\bpython/, 'python'],
];
const KINDS: Readonly<Record<string, string[]>> = { rust: ['line_comment', 'block_comment'] };
const UNPRINTED_DOCSTRING = {
  kind: 'string',
  inside: { kind: 'expression_statement' },
  not: { inside: { kind: 'module', stopBy: 'end', has: { pattern: '__doc__', stopBy: 'end' } } },
};
const DIRECTIVES = [
  /^#!/,
  /^(#|\/\/)(MISE|USAGE)\b/,
  /^(#|\/\/[/!]?|\/\*|<!--)\s*SPDX-License-Identifier: [\w.-]+\s*(\*\/|-->)?$/,
  /^# shellcheck \w+=/,
  /^# (ruff: )?noqa\b/,
  /^\/[/*]\s*biome-ignore/,
];

const dir = sure(process.env.usage_dir, 'usage_dir');
const baselineFile = join(dir, 'comment-baseline.json');

function rule(language: string) {
  const kinds: object[] = (KINDS[language] ?? ['comment']).map((kind) => ({ kind }));
  if (language === 'python') kinds.push(UNPRINTED_DOCSTRING);
  return JSON.stringify({ id: language, language, rule: { any: kinds } });
}

interface Comment {
  file: string;
  line: number;
  text: string;
}

function readMatch(match: unknown): Comment {
  if (isFields(match) && isFields(match.range) && isFields(match.range.start)) {
    const { file, text } = match,
      { line } = match.range.start;
    if (typeof file === 'string' && typeof text === 'string' && typeof line === 'number')
      return { file, line: line + 1, text };
  }
  throw Error('ast-grep printed a match without a file, text and line.');
}

function scan(rules: string[], target: string[], input?: string) {
  const args = ['scan', '--json=compact', '--inline-rules', rules.join('\n---\n'), ...target];
  const found = JSON.parse(execFileSync('ast-grep', args, { cwd: dir, input, encoding: 'utf8', maxBuffer: 2 ** 28 }));
  if (!isList(found)) throw Error('ast-grep did not print a list of matches.');
  return found.map(readMatch);
}

function withoutScriptMetadata(comments: Comment[]) {
  let inside = false;
  return comments.filter(({ text }) => {
    const opens = /^# \/\/\/ \w+$/.test(text);
    const closes = inside && text === '# ///';
    const skip = opens || inside;
    inside = opens || (inside && !closes);
    return !skip;
  });
}

function findComments() {
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: dir,
    encoding: 'utf8',
  });
  const files = [...new Set(listed.split('\0'))].filter((file) => file && existsSync(join(dir, file))).sort();
  const parsed = files.filter((file) => LANGUAGES[extname(file)]);
  const matches = parsed.length ? scan([...new Set(Object.values(LANGUAGES))].map(rule), parsed) : [];
  for (const file of files.filter((name) => !extname(name))) {
    const input = readFileSync(join(dir, file), 'utf8');
    const language = SHEBANGS.find(([pattern]) => pattern.test(input))?.[1];
    if (language) matches.push(...scan([rule(language)], ['--stdin'], input).map((match) => ({ ...match, file })));
  }
  const comments = Map.groupBy(
    matches
      .map(({ file, line, text }) => ({ file, line, text: text.trim() }))
      .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line),
    ({ file }) => file,
  );
  for (const [file, found] of comments) {
    const kept = withoutScriptMetadata(found).filter(({ text }) => !DIRECTIVES.some((pattern) => pattern.test(text)));
    if (kept.length) comments.set(file, kept);
    else comments.delete(file);
  }
  return comments;
}

const show = ({ file, line, text }: Comment) => `${file}:${line}: ${text.replace(/\s+/g, ' ')}`;
const plural = (n: number) => `${n} comment${n === 1 ? '' : 's'}`;

const comments = findComments();
if (process.env.usage_list === 'true') {
  for (const found of comments.values()) for (const comment of found) console.log(show(comment));
  process.exit();
}

const isCounts = (value: unknown): value is Record<string, number> =>
  isFields(value) && Object.values(value).every((count) => typeof count === 'number');
const baseline = existsSync(baselineFile) ? JSON.parse(readFileSync(baselineFile, 'utf8')) : {};
if (!isCounts(baseline)) throw Error(`${baselineFile} has to map each file to a number of comments.`);
const count = (file: string) => comments.get(file)?.length ?? 0;
if (process.env.usage_tighten === 'true') {
  for (const [file, allowed] of Object.entries(baseline)) {
    if (count(file) === 0) delete baseline[file];
    else baseline[file] = Math.min(allowed, count(file));
  }
  writeFileSync(baselineFile, `${JSON.stringify(baseline, null, 2)}\n`);
}

let excess = false;
let slack = false;
for (const file of [...new Set([...Object.keys(baseline), ...comments.keys()])].sort()) {
  const allowed = baseline[file] ?? 0;
  if (count(file) === allowed) continue;
  console.error(`${file}: ${plural(count(file))}, ${allowed} allowed`);
  if (count(file) < allowed) slack = true;
  else {
    excess = true;
    for (const comment of sure(comments.get(file), file)) console.error(`  ${show(comment)}`);
  }
}
if (excess)
  console.error(`Delete the comment and say it where it belongs:
  what the code does    a name
  how it behaves        a test
  why it is this way    a decision record in docs/adr
  what is wrong with it an issue in docs/issues
See .agents/skills/write-without-comments/SKILL.md`);
if (slack) console.error('Fewer comments than allowed. Keep it that way: mise run lint:comments --tighten');
process.exit(excess || slack ? 1 : 0);
