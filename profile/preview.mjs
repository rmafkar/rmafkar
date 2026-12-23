// A portable, offline preview. Only the preview toolbar uses JavaScript.
import { readFileSync, writeFileSync } from 'node:fs'
const readme = readFileSync('README.md', 'utf8')
const body = readme.replaceAll(
  /<picture><source [^>]*srcset="([^"]+)"><img width="([^"]+)" src="([^"]+)" alt="([^"]*)"><\/picture>/g,
  (_, dark, w, light, alt) => {
    const embed = (file) => 'data:image/svg+xml;base64,' + readFileSync(file).toString('base64')
    return `<img width="${w}" data-dark="${embed(dark)}" data-light="${embed(light)}" alt="${alt}">`
  },
)
const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mohamed Afkar · GitHub README preview</title>
<style>
*{box-sizing:border-box}body{--bg:#0d1117;--edge:#30363d;--fg:#e6edf3;--ui:#151b23;--link:#79caff;background:var(--bg);color:var(--fg);margin:0;font:15px/1.5 system-ui,sans-serif}body.light{--bg:white;--edge:#d1d9e0;--fg:#1f2328;--ui:#f6f8fa;--link:#0868be}
details{margin:15px 0 0}summary{cursor:pointer;color:var(--link)}li{margin:8px 0}header,nav{display:flex;align-items:center;gap:8px}header{justify-content:space-between;max-width:924px;margin:0 auto;padding:16px 2px;flex-wrap:wrap}
button{border:1px solid var(--edge);background:var(--ui);color:inherit;border-radius:8px;padding:8px 14px;cursor:pointer;font-weight:600}
button[aria-pressed=true]{background:var(--link);color:var(--bg)}
main{max-width:924px;margin:0 auto 40px;padding:28px;border:1px solid var(--edge);border-radius:10px}
main p{margin:0 auto 12px}main p:last-child{margin:0}main p:has(img){line-height:0}
img{vertical-align:middle;max-width:100%;height:auto}a{color:var(--link);text-decoration:none}a:hover{text-decoration:underline}a:focus-visible img{outline:2px solid var(--link)}
@media(max-width:940px){body{padding:0 12px}main{padding:14px}header{font-size:14px}}
@media(max-width:580px){body{padding:0 5px}header{padding:10px 4px}main{padding:6px;font-size:12px}main p{margin-bottom:6px}button{font-size:12px;padding:7px 10px}}
</style></head><body>
<header><code>rmafkar / README.md</code><nav aria-label="Preview"><button id="dark" aria-pressed="true">Dark</button><button id="light" aria-pressed="false">Light</button><button id="pause">Pause motion</button></nav></header>
<main>${body}</main>
<script>
let mode='dark',paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function paint(){
 document.body.classList.toggle('light',mode==='light');
 for(const m of ['light','dark'])document.getElementById(m).setAttribute('aria-pressed',String(m===mode));
 for(const img of document.images){
  let src=img.dataset[mode];
  if(paused)src=src.split(',')[0]+','+btoa(atob(src.split(',')[1]).replace('@media (prefers-reduced-motion:no-preference)','@media not all'));
  img.src=src;
 }
 document.getElementById('pause').textContent=paused?'Resume motion':'Pause motion'
}
for(const m of ['dark','light'])document.getElementById(m).onclick=()=>{mode=m;paint()};
document.getElementById('pause').onclick=()=>{paused=!paused;paint()};
paint()
</script></body></html>`
writeFileSync('preview.html', page)
console.log('Open preview.html in a browser.')
