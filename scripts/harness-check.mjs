import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];

function walk(dir, filterFn, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, filterFn, acc);
    else if (filterFn(full)) acc.push(full);
  }
  return acc;
}

function rel(filePath) {
  return path.relative(ROOT, filePath);
}

// 1. Svelte 5 Runes 전용 검사 (Svelte 4 레거시 문법 차단)
const svelteFiles = walk(path.join(ROOT, 'src'), (f) => f.endsWith('.svelte'));
for (const file of svelteFiles) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    if (/\bexport\s+let\s+/.test(line)) {
      errors.push(`[Svelte5] ${rel(file)}:${idx + 1} — 'export let' 대신 $props()를 사용하세요.`);
    }
    if (/^\s*\$:\s/.test(line)) {
      errors.push(`[Svelte5] ${rel(file)}:${idx + 1} — '$:' 대신 $derived / $effect를 사용하세요.`);
    }
    if (/\{@const\s/.test(line)) {
      errors.push(`[Svelte5] ${rel(file)}:${idx + 1} — Runes 모드에서 deprecated된 {@const} 대신 $derived를 사용하세요.`);
    }
  });
}

// 2. Effect-TS v4 호환성 검사 (v3 레거시 API 차단)
const workerFiles = walk(path.join(ROOT, 'src/worker'), (f) => f.endsWith('.ts'));
for (const file of workerFiles) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    if (/Effect\.catchAll\b/.test(line)) {
      errors.push(`[EffectV4] ${rel(file)}:${idx + 1} — Effect v4에서는 Effect.catchAll 대신 Effect.catch를 사용하세요.`);
    }
    if (/Context\.Tag\b/.test(line)) {
      errors.push(`[EffectV4] ${rel(file)}:${idx + 1} — Effect v4에서는 Context.Tag 대신 Context.Service를 사용하세요.`);
    }
  });
}

// 3. 도메인 로직 내 new Date() 직접 호출 검사 (ClockService 주입 강제)
const domainFile = path.join(ROOT, 'src/worker/domain/mogakko.ts');
if (fs.existsSync(domainFile)) {
  const lines = fs.readFileSync(domainFile, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    // 인자 없는 new Date() 호출만 탐지 (타임스탬프 변환용 new Date(ms)는 허용)
    if (/\bnew\s+Date\(\s*\)/.test(line)) {
      errors.push(`[ClockService] ${rel(domainFile)}:${idx + 1} — 도메인 로직에서 new Date() 직접 호출 대신 ClockService를 사용하세요.`);
    }
  });
}

// 4. 마크다운 한글 인접 깨지는 볼드(**) 패턴 검사
const mdFiles = [
  ...fs
    .readdirSync(ROOT)
    .filter((f) => f.endsWith('.md'))
    .map((f) => path.join(ROOT, f)),
  ...walk(path.join(ROOT, 'docs'), (f) => f.endsWith('.md')),
];
const brokenBoldPattern = /\*\*[^*\n]+?[)"'`:}\]>」』]\*\*[가-힣]/;
for (const file of mdFiles) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    if (brokenBoldPattern.test(line)) {
      errors.push(`[MarkdownCJK] ${rel(file)}:${idx + 1} — 한글 조사 인접 볼드 깨짐 패턴 감지. <strong> 태그를 사용하세요.`);
    }
  });
}

if (errors.length > 0) {
  console.error(`\n❌ Harness Check Failed (${errors.length} issue(s)):\n`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `✅ Harness Check Passed (Svelte: ${svelteFiles.length}, Worker TS: ${workerFiles.length}, Markdown: ${mdFiles.length})`
);
