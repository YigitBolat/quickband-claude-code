# Usage: python3 tools/bump-version.py <old> <new>
# Writes the new version into both manifests. Run it in the folder of the worktree.
import sys
old, new = sys.argv[1:3]
for p in ('.claude-plugin/plugin.json', '.claude-plugin/marketplace.json'):
    s = open(p, encoding='utf-8').read(); assert s.count(f'"{old}"') == 1
    open(p, 'w', encoding='utf-8').write(s.replace(f'"{old}"', f'"{new}"'))
