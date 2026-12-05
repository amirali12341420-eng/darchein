"""Turn a Vite build into a page for publishing as a claude.ai artifact.

The artifact host wraps the page in its own <html>/<head>/<body>, so this keeps only the page content, sets the
Persian right-to-left direction from a script, and keeps the charset and viewport tags so the page also works when
served on its own. Build with relative paths first:
    npx vite build --base ./ --outDir <dir>
    python3 tools/make_web_page.py <dir>
then publish <dir>/darchein.html with every file in <dir>/assets beside it.
"""
import re
import sys

d = sys.argv[1]
s = open(d + '/index.html', encoding='utf-8').read()
head = s[s.index('<head>') + 6:s.index('</head>')]
body = s[s.index('<body>') + 6:s.index('</body>')]
head = re.sub(r'\s*<meta charset[^>]*>|\s*<meta name="viewport"[^>]*>', '', head)
page = ('<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<script>document.documentElement.lang="fa";document.documentElement.dir="rtl";</script>\n'
        + head.strip() + '\n' + body.strip() + '\n')
open(d + '/darchein.html', 'w', encoding='utf-8').write(page)
print('wrote', d + '/darchein.html')
