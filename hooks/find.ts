// Finding a conversation by its name or by what you wrote in it. Text in, text out: no $.

import { plainLine, WRITTEN_TAGS } from './chats'

// Accents that stand on a letter. Not every mark of Unicode: in other scripts a mark makes another letter ("か" and
// "が", the vowels of Hindi), and those must be told apart.
const ACCENTS = /[\u0300-\u036f]/g
const bare = (s: string) => s.normalize('NFD').replace(ACCENTS, '')

// Letters with their accents, and Turkish ones, as the plain ones, so "cikti" finds "Çıktı" (titles and folders).
export function fold(s: string): string {
  return bare(bare(s.replace(/ı/g, 'i')).toLowerCase()).replace(/ς/g, 'σ').normalize('NFC').replace(/\s+/g, ' ').trim()
}

// Turkish letters and their plain ones find each other in what was said too. Other accents must be typed there ("café"
// finds "cafe", not the other way round): looking for every accent of every letter costs time.
const SAME: Record<string, string> = { a: 'aAâÂ', c: 'cCçÇ', g: 'gGğĞ', i: 'iIıİîÎ', o: 'oOöÖ', s: 'sSşŞ', u: 'uUüÜûÛ' }

// every word, in any order
export function titleMatches(title: string, query: string): boolean {
  const name = fold(title)
  return fold(query).split(' ').every(w => name.includes(w))
}

// ----- what was said -----
// The files are read by one perl (every macOS has it), each of them once. It gets the words and the files through its
// input, as data: nothing you type is ever part of a program, a pattern or a command line.
//
// A file is one JSON object a line; a message is a line with a role, or one you typed while Claude worked (a queued
// one). Left out is what a tool, an agent or Claude Code itself wrote, and every record that is no message but holds a
// copy of one (the requests sent, with CLAUDE.md in them): those begin with their type, which is neither "user" nor
// "assistant". Of the texts in a line, those between Claude Code's own tags are left out.
export const MESSAGE_LINE = '"role":"(?:user|assistant)"|^\\{"type":"queue-operation","operation":"enqueue"'
export const SKIPPED_LINE = '"type":"tool_(?:use|result)"|"isMeta":true|"isSidechain":true|"isCompactSummary":true|"type":"progress"|^\\{"type":"(?:[^uaq"]|a[^s]|u[^s])'
export const TEXT_START = '"content":"|"type":"text","text":"'
export const WRITTEN_TEXT = `^\\s*${WRITTEN_TAGS}`

/** Reads from its input: how many words, each word on a line (its letters, each in every way it may be written), then
 * the files. Says each file that holds every word as soon as it is through with it, "?" before one it could not read,
 * and "." at the end. Letters are parted by \x1e, the ways by \x1f. */
export const SEARCH = `use strict; use warnings; $| = 1; binmode STDIN; binmode STDOUT;
my $count = <STDIN>; my (@said, @raw);
for (1 .. $count) {
  my $word = <STDIN>; chomp $word;
  my @letters = map { [split /\\x1f/, $_] } split /\\x1e/, $word;
  my $of = sub { my $as = shift; join '', map { '(?:' . join('|', map { quotemeta $as->($_) } @$_) . ')' } @letters };
  my $said = $of->(sub { $_[0] }); push @said, qr/$said/;
  my $raw = $of->(sub { my $way = shift; $way =~ s/(["\\\\])/\\\\$1/g; $way }); push @raw, qr/$raw/;
}
my ($message, $skipped, $start, $written) = (qr/${MESSAGE_LINE}/, qr/${SKIPPED_LINE}/, qr/${TEXT_START}/, qr/${WRITTEN_TEXT}/);
my %plain = (n => ' ', r => ' ', t => ' ', '"' => '"', '/' => '/', '\\\\' => '\\\\');
FILE: while (my $file = <STDIN>) {
  chomp $file; next unless -e $file;
  open(my $in, '<:raw', $file) or do { print "?$file\\n"; next };
  my %left = map { $_ => 1 } 0 .. $#said;
  while (my $line = <$in>) {
    (grep { $line =~ $raw[$_] } keys %left) or next;
    next if $line !~ $message || $line =~ $skipped;
    while ($line =~ /$start/g) {
      my ($from, $to) = (pos $line, pos $line);
      while (($to = index $line, '"', $to) >= 0) {
        my $n = 0; $n++ while $to - $n > $from && substr($line, $to - $n - 1, 1) eq '\\\\';
        last if $n % 2 == 0; $to++;
      }
      last if $to < 0;
      my $text = substr $line, $from, $to - $from; pos($line) = $to + 1;
      $text =~ s/\\\\(.)/exists $plain{$1} ? $plain{$1} : "\\\\$1"/ges;
      next if $text =~ $written;
      for (keys %left) { delete $left{$_} if $text =~ $said[$_] }
    }
    if (!%left) { print "$file\\n"; next FILE }
  }
}
print ".\\n";`

// one letter in every way it may be written: as typed, in the other case, as letter and mark (names of files on a
// Mac), and without its accent
function ways(ch: string): string[] {
  const own = [ch, ch.toLowerCase(), ch.toUpperCase()]
  const plain = fold(ch)
  const marked = bare(ch) === ch ? [] : [...own.map(x => x.normalize('NFD')), plain, plain.toUpperCase()]
  return [...new Set([...own, ...marked, ...(SAME[plain] ?? ''), ...(plain === 'σ' ? 'σςΣ' : '')])].filter(x => x !== '')
}

// scripts in which one sign can be a word: Chinese, Japanese, Korean
const ONE_IS_ENOUGH = /[ぁ-ヿ㐀-鿿가-힣]/

// The words of a query, each as its letters, each of those in every way it may be written; all of the words must be
// found, in any order. null: too short to search for.
export function queryWords(query: string): string[][][] | null {
  const q = Array.from(plainLine(query).normalize('NFC')).slice(0, 80)
  if (q.length < 2 && !ONE_IS_ENOUGH.test(q.join(''))) return null
  return [...new Set(q.join('').trim().split(' '))].slice(0, 8).map(w => [...w].map(ways))
}

export const searchInput = (words: string[][][], paths: string[]): string =>
  [String(words.length), ...words.map(w => w.map(letter => letter.join('\x1f')).join('\x1e')), ...paths].map(x => `${x}\n`).join('')
