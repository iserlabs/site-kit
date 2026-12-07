"""The launch kit page's look (lifted from the first listing build). %%name%% = listing.json color or font."""

KIT_CSS = r"""@font-face{font-family:"%%serif_family%%";src:url(/fonts/%%serif_file%%) format("woff2");font-weight:%%serif_weight%%;font-display:swap}
@font-face{font-family:"%%sans_family%%";src:url(/fonts/%%sans_file%%) format("woff2");font-weight:400 700;font-display:swap}
:root{color-scheme:light;--ink:%%ink%%;--mute:#3f4d55;--paper:%%stone%%;--card:%%card%%;--line:rgb(34 38 42 / .14);--gold:%%gold%%;--dusk:%%dusk%%}
*{box-sizing:border-box}
html{scroll-behavior:smooth}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:var(--paper);color:var(--ink);font:400 17px/1.6 "%%sans_family%%","Helvetica Neue",Arial,sans-serif}
a{color:inherit;text-underline-offset:3px}
header{background:var(--dusk);color:%%paper%%;padding:56px 22px 44px}
header .w,main{max-width:960px;margin:0 auto}
.k{font:500 13px/1.3 "%%sans_family%%",Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin:0 0 12px}
h1{font:300 clamp(34px,6vw,56px)/1.05 "%%serif_family%%",Georgia,serif;margin:0 0 14px}
header p{margin:0 0 22px;max-width:40em;color:#d8d2c8}
main{padding:8px 22px 96px}
section{border-top:1px solid var(--line);padding:40px 0 8px;scroll-margin-top:16px}
section.first{border-top:0}
h2{font:400 clamp(24px,3.4vw,32px)/1.15 "%%serif_family%%",Georgia,serif;margin:0 0 6px}
.lede{color:var(--mute);margin:0 0 20px;max-width:42em}
img{display:block;max-width:100%;height:auto;background:#e4dfd6}
.btn{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 20px;border-radius:999px;background:var(--dusk);color:%%paper%%;
  text-decoration:none;font:500 16px/1 "%%sans_family%%",Arial,sans-serif;border:1px solid var(--dusk);cursor:pointer}
.btn span{font-weight:400;opacity:.75;font-size:14px;font-variant-numeric:tabular-nums}
.btn.gold span{opacity:1}
.btn.gold{background:var(--gold);border-color:var(--gold);color:var(--dusk)}
.btn.ghost{background:transparent;color:var(--ink);border-color:rgb(34 38 42 / .4)}
.btn:focus-visible,.go:focus-visible,a:focus-visible{outline:3px solid #0b5cad;outline-offset:3px}
.btn:hover{filter:brightness(1.12)}
.row{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 0}
.plan{list-style:none;margin:8px 0 0;padding:0}
.plan li{display:grid;grid-template-columns:7.5em minmax(0,1fr) auto;gap:6px 20px;align-items:start;padding:18px 0;border-top:1px solid var(--line)}
.plan li:first-child{border-top:0}
.plan .day{margin:0;font-variant-numeric:tabular-nums;font:500 13px/1.6 "%%sans_family%%",Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#664c22}
.plan h3{font:500 18px/1.35 "%%sans_family%%",Arial,sans-serif;margin:0 0 2px}
.plan p{margin:0;color:var(--mute);font-size:16px}
.go{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgb(34 38 42 / .4);
  text-decoration:none;font:500 15px/1 "%%sans_family%%",Arial,sans-serif;white-space:nowrap}
.src{color:var(--mute);font-size:14px;margin:14px 0 0}
.two{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:28px;align-items:start}
.reels{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
.reel img{aspect-ratio:9/16;object-fit:cover;width:100%}
.reel h3,.item h3{font:500 18px/1.3 "%%sans_family%%",Arial,sans-serif;margin:14px 0 4px}
.n{display:block;font:500 13px/1.4 "%%sans_family%%",Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#664c22}
.meta{color:var(--mute);font-size:15px;margin:0}
.grid6{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.grid6 img{aspect-ratio:4/5;object-fit:cover;width:100%}
.cap{background:var(--card);padding:16px 18px;margin:16px 0 0}
.cap-t{white-space:pre-line;margin:0 0 12px;font-size:16px}.cpp{margin:0 0 .9em}.nw{white-space:nowrap}.cap-t>:last-child{margin-bottom:0}.tags{display:flex;flex-wrap:wrap;gap:2px 12px;list-style:none;margin:0;padding:0;font-size:15px;color:var(--mute)}
.qr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
.qr img{width:160px;max-width:100%;height:auto;background:#fff;padding:10px}
.card-img{max-width:260px}
.tall{max-width:min(360px,100%)}
.note{color:var(--mute);font-size:15px;margin:40px 0 0}
header .zipnote{margin:12px 0 0;font-size:15px;color:#d8d2c8}
.tip{color:var(--mute);font-size:15px;margin:-8px 0 20px;max-width:42em}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.nx{margin:0 0 12px;color:#d8d2c8}.nx b{color:%%paper%%;font-weight:500}
p{text-wrap:pretty}.k,h1,h2,h3{text-wrap:balance}.cap-t,.plan p{font-variant-numeric:tabular-nums}
.note p{margin:0 0 6px}
.prog{display:flex;align-items:center;gap:14px;margin:0 0 18px;max-width:560px}
.bar{flex:1;height:8px;border-radius:99px;background:#4a4c50;overflow:hidden}.bar i{display:block;height:100%;width:0;background:var(--gold);transition:width .3s ease-out}
.pc{font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}
.btn.light{color:%%paper%%;border-color:#8f8b85}
.plan .step{grid-template-columns:96px minmax(0,1fr) auto;gap:6px 20px;scroll-margin-top:16px}
.pt{width:96px;height:120px;object-fit:cover;border-radius:10px}.pt.none{background:transparent}
.plan .day{margin:0 0 2px}.acts{margin-top:12px}
.more{display:inline-flex;align-items:center;min-height:44px;padding:0 6px;font-weight:500}
.tick{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid #8b8f93;background:transparent;font:500 15px/1 "%%sans_family%%",Arial,sans-serif;color:var(--ink);cursor:pointer;white-space:nowrap}
.tick::before{content:"";width:16px;height:16px;border-radius:50%;border:2px solid currentColor;flex:none}
.step.done .tick{background:#2f6b47;border-color:#2f6b47;color:#fff}.step.done .tick::before{background:#fff;box-shadow:inset 0 0 0 3px #2f6b47}
.step.done .sx{display:none}.step.done h3{color:var(--mute)}.step.done .pt{filter:saturate(.25);height:72px;width:58px}
.step.next{box-shadow:inset 3px 0 0 var(--gold);padding-left:14px}
.tick:focus-visible{outline:3px solid #0b5cad;outline-offset:3px}
.reel{scroll-margin-top:16px}
@media (max-width:760px){.two{grid-template-columns:minmax(0,1fr)}.first-m{order:-1}.reels{grid-template-columns:minmax(0,1fr);gap:32px}
  .reel{display:grid;grid-template-columns:120px minmax(0,1fr);gap:0 16px;align-items:start}.reel .reel-b h3{margin-top:0}.reel .cap{grid-column:1/-1}
  .grid6{grid-template-columns:repeat(3,minmax(0,1fr))}.qr{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.qr .row{flex-direction:column;gap:8px}.qr .btn{justify-content:center;padding:0 10px}.qr h3{font-size:16px}
  .plan .step{grid-template-columns:64px minmax(0,1fr)}.pt{width:64px;height:80px}.tick{grid-column:2;justify-self:start}.prog{margin-bottom:14px}}
"""
