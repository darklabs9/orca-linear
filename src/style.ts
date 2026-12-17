export const css = `
*{box-sizing:border-box;min-width:0}
body{margin:0;background:#101012;font:13px/1.45 -apple-system,BlinkMacSystemFont,"Inter",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
main{--bg:#101012;--side:#18181b;--group:#19191d;--popup:#1e1f22;--active:#2b2c32;--hover:#212226;--border:#28292e;--mid:#38393e;--fg:#e6e6e9;--muted:#a1a2ab;--dim:#80818b;--accent:#737bf4;--blue:#acb1ff;color-scheme:dark;color:var(--fg);background:var(--bg);min-height:100vh;letter-spacing:-.13px}
main.light{--bg:#fff;--side:#f6f7f8;--group:#f6f7f9;--popup:#fff;--active:#e6e7ed;--hover:#f4f4f7;--border:#e8e9ef;--mid:#d8d9df;--fg:#222326;--muted:#656775;--dim:#797b86;--accent:#5e6ad2;--blue:#555fc2;color-scheme:light}
button,input,textarea,select{font:inherit;color:inherit;background:none;border:none;border-radius:6px;letter-spacing:inherit}
button,select,input[type=checkbox]{cursor:pointer}
button,.row,.line,.meta,.wrap,header,.toolbar,footer,.grouphead,.foot,.switch,.chip,small,.labels label{display:flex;align-items:center;gap:7px}
button{padding:5px 7px;justify-content:center;line-height:1.35;font-size:12px;text-align:left}
button:hover:not(:disabled),.issue:hover,.focused{background:var(--hover)}
button:disabled{opacity:.48;cursor:default}
:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.grow,.item span{flex:1;justify-content:flex-start}
b,h3,.primary,.brand,.sectionName{font-weight:550}
.line strong{font-weight:480;flex:1}
.board .line strong{flex:1 0 100%}
small,.caption,.change{font-size:11.5px;color:var(--muted);font-weight:400}
small,.chip,.line,.brand,.sectionName{white-space:nowrap}
svg,.avatar,.unassigned,.status,.prio,.dot,.mark{flex:none}
header,.toolbar{padding:8px 11px;gap:3px;border-bottom:1px solid var(--border)}
header{background:var(--side);height:48px}
header button{color:var(--muted)}
.brand,.compose,.sectionName{color:var(--fg);font-size:13px}
.mark{height:17px;width:17px;border-radius:50%;background:linear-gradient(45deg,currentColor 0 14%,transparent 14% 19%,currentColor 19% 27%,transparent 27% 32%,currentColor 32% 40%,transparent 40% 45%,currentColor 45%)}
.crumb{font-size:11px;color:var(--dim);overflow:hidden}
.compose,.outline,.chip,.attrs button,.selected,kbd{border:1px solid var(--mid)}
.compose{background:var(--active);margin-left:4px}
.toolbar{gap:6px;min-height:44px}
.toolbar .outline{font-size:11.5px;padding:4px 7px;gap:5px;border-color:var(--border)}
.sectionName{padding-left:0;text-overflow:ellipsis;overflow:hidden}
.list .grouphead{position:sticky;top:0;z-index:1;background:var(--group)}
.grouphead{padding:3px 10px 3px 7px;min-height:36px;border-bottom:1px solid var(--border)}
.grouphead button{color:var(--muted);gap:8px}
.grouphead b{font-size:12px;color:var(--fg)}
.status{width:14px;height:14px;border-radius:50%;border:2px solid;display:inline-grid;place-content:center;line-height:10px}
.status.backlog{border-style:dashed}
.status.started{background:conic-gradient(currentColor 50%,transparent 0);box-shadow:inset 0 0 0 1px var(--bg)}
.status.completed,.status.canceled,.status.duplicate{background:currentColor}
.status.completed svg{color:white;stroke-width:3}
.status.canceled,.status.duplicate{font-size:0}
.status.canceled:before,.status.duplicate:before{content:'×';color:white;font-size:11px}
.status.triage{border-radius:4px;border-width:1.6px}
.prio{display:inline-flex;align-items:flex-end;justify-content:center;gap:1.5px;width:14px;height:13px;color:var(--muted)}
.prio i{width:3px;background:currentColor;border-radius:.6px}
.p1,.p0{align-items:center;font-weight:650}
.p1{background:#e26d43;color:white;font-size:11px;border-radius:3px}
.issue{display:flex;position:relative;align-items:center;border-bottom:1px solid var(--border)}
.entry{flex:1;justify-content:start;padding:11px 8px 11px 16px;gap:11px;border-radius:0;font-size:12.5px}
.line{flex:1;gap:9px}
.line strong,.item span,.chip{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.line small{flex:none;font-variant-numeric:tabular-nums;letter-spacing:0}
.meta{gap:5px;max-width:40%}
.chip,.attrs button{padding:2px 6px;border-radius:20px;border-color:var(--border);font-size:11px;gap:5px}
.chip{max-width:115px;display:inline-block}
.chip>*{margin-right:4px;vertical-align:middle}
.dot{display:inline-block;width:7px;height:7px;border-radius:50%}
.avatar,.unassigned{height:18px;width:18px;border-radius:50%;display:inline-grid;place-items:center;font-size:10px;font-weight:600}
.avatar{background:#7365a7;color:#fff}
.unassigned{color:var(--dim);border:1px dashed var(--dim)}
.fav{padding:4px;color:var(--dim);margin-right:7px;opacity:0}
.issue:hover .fav,.fav:focus,.gold{opacity:1}
.gold svg{color:#efb849;fill:#efb849}
.board{display:flex;overflow:auto;align-items:flex-start;height:calc(100vh - 135px);padding:6px 12px 12px;gap:12px;scroll-snap-type:x proximity;background:var(--bg)}
.board .group{width:min(79vw,302px);flex:none;scroll-snap-align:center;min-height:160px}
.board .grouphead{padding:4px 0;border:0}
.board .issue{border:1px solid var(--border);background:var(--group);border-radius:8px;margin-bottom:7px;align-items:flex-start}
.board .issue:hover{border-color:var(--mid)}
.board .entry{display:block;padding:12px}
.board .line{display:flex;flex-wrap:wrap}
.board .line strong{white-space:normal;flex-basis:100%;font-size:13px;line-height:1.45;overflow-wrap:anywhere}
.board .meta{max-width:100%;flex-wrap:wrap;margin-top:9px}
.board .fav{position:absolute;top:6px;right:2px}
.target{border-radius:8px;outline:1px dashed var(--accent)}
.add,.foot,.grouphead svg,.toolbar svg{color:var(--muted)}
.foot{padding:10px 15px;justify-content:space-between}
.wrap{flex-wrap:wrap;gap:6px}
.filters{padding:8px 12px;border-bottom:1px solid var(--border)}
.filters button{overflow-wrap:anywhere}
.blank{padding:50px 20px;text-align:center;display:grid;justify-items:center;gap:15px;color:#91929c}
.loading{height:2px;background:var(--accent);position:fixed;top:0;z-index:20;width:100%;animation:pulse 1s ease-in-out infinite alternate}
@keyframes pulse{to{opacity:.25}}
.scrim{position:fixed;inset:0;z-index:10;background:#0005;display:flex;align-items:flex-start;justify-content:end;padding:8px}
.sheet{width:min(100%,316px);max-height:calc(100vh - 24px);overflow:auto;border-radius:11px;background:var(--popup);border:1px solid var(--mid);box-shadow:0 10px 48px #0005,0 3px 10px #0003;padding:12px}
.sheet.Display,.sheet.Filter{margin-top:80px;max-height:calc(100vh - 100px)}
.sheet.nav{margin-right:auto;width:260px}
.sheet.edit,.sheet.new,.sheet.command,.sheet.Search{margin:4vh auto;width:min(100%,620px);max-height:90vh}
.item{width:100%;justify-content:flex-start;gap:9px;min-height:30px;font-size:13px;overflow-wrap:anywhere}
.item svg{color:var(--muted)}
.item:hover:not(:disabled),.sheet button:hover:not(:disabled){background:var(--active)}
.selected,.compose{background:var(--active)}
.selected{border-color:var(--mid)}
hr{border:0;border-bottom:1px solid var(--mid);margin:12px -12px}
.caption{margin:12px 5px 6px}
kbd{font:11px system-ui;padding:1px 4px;color:var(--muted)}
.switch{margin-bottom:10px}
.switch button{flex:1;border:1px solid var(--mid);flex-direction:column;padding:8px;gap:2px;color:var(--muted)}
.switch .selected{color:var(--fg)}
.properties{display:grid;gap:6px;margin:10px 0}
.properties label{display:grid;grid-template-columns:40% 60%;align-items:center;color:var(--muted);font-size:12px}
.properties label input[type=checkbox]{justify-self:end}
input,textarea,select{padding:6px 8px;color:var(--fg);background:var(--active);border:1px solid var(--mid);accent-color:var(--accent)}
select{font-size:12px}
.wide,.editor .title,textarea{width:100%;display:block}
.editor header{background:none;padding:0 0 10px;height:auto}
.editor .title,textarea{border:0;background:none;outline:none;padding:9px 4px}
.editor .title,h1{font-size:19px;font-weight:560;letter-spacing:-.4px}
textarea{min-height:84px;resize:vertical;line-height:1.5}
.editor textarea{min-height:122px}
.labels{display:grid;grid-template-columns:repeat(auto-fit,minmax(113px,1fr));gap:5px;max-height:220px;overflow:auto;font-size:12px}
.labels label{gap:4px;overflow-wrap:anywhere}
footer{margin-top:12px;justify-content:flex-end}
.primary,.sheet .primary{background:#5e6ad2;color:white;border:1px solid #7481eb;padding:6px 11px}
.primary:hover:not(:disabled),.sheet .primary:hover:not(:disabled){background:#6d78e3}
article{max-width:760px;margin:auto;padding:20px 18px 45px;overflow-wrap:anywhere}
h1{margin:0 0 12px;line-height:1.3}
h3{margin:3px 0 12px;font-size:14px}
section,.comment{border-top:1px solid var(--border);margin-top:14px;padding-top:12px}
section .row{margin:6px 0}
.prose{margin:16px 0;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.heading{font-size:15px;font-weight:600}
pre,code,.composer{background:var(--side);border:1px solid var(--border);border-radius:6px;padding:3px}
code,pre{font:11.5px ui-monospace,monospace}
pre{padding:10px;overflow:auto}
.composer{padding:6px 9px}
.link{color:var(--blue);display:inline;padding:0;text-decoration:underline}
.error,.warn{padding:9px;overflow-wrap:anywhere;color:#e08e77;background:#a95c381a;display:flex;align-items:start}
.error{position:sticky;top:0;z-index:2;background:var(--popup)}
.directory{padding:10px}
@media(max-width:560px){
.list .entry{display:block;padding:9px 4px 9px 14px}
.list .line{gap:7px}
.list .meta{max-width:100%;padding-left:21px;margin-top:6px}
.list .meta:empty{display:none}
.list .meta .avatar,.list .unassigned{margin-left:auto}
.list .line strong{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.list .meta .chip:nth-child(n+4){display:none}
.list .meta small{flex:none}
.list .meta small:nth-of-type(n+2){display:none}
.list .fav{margin-right:3px}
}
@media(max-width:350px){.toolbar{gap:2px;padding:6px}.toolbar .outline{font-size:11px;padding:4px}.toolbar .outline svg,.crumb{display:none}.brand{flex:1;justify-content:start}.list .meta .chip:nth-child(n+3){display:none}}
`
