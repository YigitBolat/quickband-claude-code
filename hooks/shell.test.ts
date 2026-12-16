import { expect, test } from 'claude-code/testing'
import { dotWildcard, movesOf, readShell, withoutText } from './shell'

test('shell: a cd without a folder is found wherever a command can start', () => {
  for (const c of [
    'cd', '"cd"; ls', "''cd; ls", 'c\\d; ls', 'X=1 cd; ls', 'if cd; then ls; fi', 'while cd; do ls; done', '! cd', '{ cd; }', '(cd)', '>l cd; ls', 'f() { cd; }; f',
    'command -- cd; ls', 'builtin cd', 'noglob cd; ls', 'time -p cd', 'cd -q; ls', 'cd -P --; ls', 'cd ""; ls', 'cd +1', 'cd -', 'cd a b', 'cd s*', 'chdir; ls', 'pushd; ls', 'popd',
    "bash -c 'cd; ls'", 'eval cd; ls', 'eval "cd"', 'echo cd | sh', 'alias g=cd; g', 'trap cd DEBUG; ls', "cat <<'E'\nx\nE\n\"cd\"; ls", "echo 'a; cd",
  ]) expect([c, movesOf(c)]).toEqual([c, null])
})

test('shell: a cd that names its folder is told, and a word that only looks like one is no cd', () => {
  for (const [c, folders] of [
    ['cd sub && ls', ['sub']], ['cd "a b"; cd c', ['a b', 'c']], ['cd -P sub 2>/dev/null', ['sub']], ["bash -c 'cd sub && make'", ['sub']],
    ['echo cd', []], ['man cd', []], ['command -v cd', []], ['git commit -m "cd; x"', []], ["cat <<'E'\ncd\nE", []], ['ls # cd', []],
  ] as const) expect([c, movesOf(c)?.steps.flatMap(x => (typeof x === 'string' ? [] : [x.folder]))]).toEqual([c, [...folders]])
})

test('shell: a popd passes when it surely undoes a pushd of the same command', () => {
  for (const [c, mustBe] of [
    ['pushd sub && ls && popd', []], ['cd a && pushd sub >/dev/null && ls && popd >/dev/null', []], ['pushd a && pushd b && popd && popd', []],
    ['pushd sub; make; popd', ['sub']], ['pushd sub || exit 1\nls\npopd', ['sub']],
  ] as const) expect([c, movesOf(c)?.mustBe]).toEqual([c, [...mustBe]])
  for (const c of [
    'popd', 'pushd sub && popd && popd', 'false && pushd sub; popd', 'ls; pushd sub; popd', 'pushd sub | cat; popd', 'pushd sub & popd', 'pushd sub && popd +1', 'pushd; popd',
    'pushd sub && while popd; do ls; done', 'pushd sub; for i in 1 2; do popd; done', '(pushd sub); popd', 'pushd sub && f() { popd; }; f; f', 'pushd sub && ! popd', "pushd sub && bash -c 'popd'", 'pushd sub && eval popd',
  ]) expect([c, movesOf(c)]).toEqual([c, null])
})

test('shell: brackets that close what they did not open are noticed, those of a case are not', () => {
  for (const [c, isBalanced] of [['(ls)', true], ['ls) ; (ls', false], ['case a in a) ls;; esac', true], ['case a in (a) ls;; esac', true], ['echo ")"', true], ['ls # )', true], ['cat <<E\n)\nE', true], ['cat <<E\n)', false], ['(ls', false]] as const) {
    expect([c, readShell(c)?.isBalanced]).toEqual([c, isBalanced])
  }
  expect(readShell("echo 'a")).toBe(null)
})

test('shell: wildcards that find ".." are found, others are not', () => {
  for (const c of ['cat .?/x', 'cat .[.]/x', 'cat a/.*', 'cat .?\\/x', 'ls ..*', 'ls .*', 'ls -d .*/x', 'ls -d .* | xargs ls', 'ls -d .* > l; xargs ls < l', 'cp -d .* a', 'rm -rf .*', "bash -c 'cat .?/x'"]) expect([c, dotWildcard(c) !== null]).toEqual([c, true])
  for (const c of ['ls -d .*', 'ls -lad sub/.*', 'ls -d .* | grep x', 'ls *.ts', "grep '.*' a", 'ls .[!.]*', 'ls .git*', 'cat "./.?/x"']) expect([c, dotWildcard(c) !== null]).toEqual([c, false])
})

test('shell: plain text is taken out where every program only prints or searches', () => {
  for (const [c, left] of [
    ['echo "1 / 2"', 'echo .'], ['expr 6 / 2', 'expr . . .'], ["sed -n '/foo/p' a", 'sed -n . a'], ["awk '/foo/' a", 'awk . a'], ["grep -rn '/x/' a", 'grep -rn . a'], ["tr '/' '-' < a", 'tr . . < a'],
    ["jq '.a // 1' a", 'jq . a'], ['git add a && git commit -m "a / b"', 'git add a && git commit -m .'], ["cat > a <<'E'\n// x $y\nE", "cat > a <<'E'\nE"],
  ] as const) expect([c, withoutText(c)]).toEqual([c, left])
})

test('shell: and nothing is taken out where it could be opened or run', () => {
  for (const c of [
    "echo '/etc/x' | xargs cat", 'echo "/etc/x" > l; tar -T l', 'git commit -m "/etc/x" | xargs cat', 'git commit -m "/x" && python3 a.py', "sed 'r /etc/x' a", "sed -n '/a/w /etc/x' a", 'sed -f l a',
    "awk '/a/{system(1)}' a", 'grep -f a /etc/x', "echo '/etc/x' | sh", "bash -c 'echo /etc/x'", "cat <<'E' | sh\ncat /etc/x\nE", "cat > l <<'E'; sh l\ncat /etc/x\nE", 'cat <<E\n/etc/x\nE',
    "((1<<'2'))\ncat /etc/x\n2", 'cat x > /etc/x', 'echo /etc/*', 'echo "$(cat /etc/x)"', 'sort --compress-program=/x a',
  ]) expect([c, withoutText(c)]).toEqual([c, c])
})
