(() => {
"use strict";
const PMT_URL="https://www.physicsandmathstutor.com/past-papers/";
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
let papers=[];
try{const saved=JSON.parse(localStorage.getItem("gt_papers")||"[]");if(Array.isArray(saved))papers=saved;}catch(e){}
const originalGet=window.getGradeTrackerData,originalSet=window.setGradeTrackerData,originalSave=window.save,originalRender=window.render;
window.getGradeTrackerData=function(){const d=originalGet?originalGet():{};return Object.assign({},d,{extras:Object.assign({},d.extras||{},{papers:papers})});};
window.setGradeTrackerData=function(data){papers=data&&data.extras&&Array.isArray(data.extras.papers)?data.extras.papers:[];localStorage.setItem("gt_papers",JSON.stringify(papers));if(originalSet)originalSet(data);renderPastPapers();};
window.save=function(){if(originalSave)originalSave();localStorage.setItem("gt_papers",JSON.stringify(papers));if(window.syncGradeTrackerData)window.syncGradeTrackerData();};
function subjectOptions(){return (window.subjects||[]).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join("");}
function safeUrl(value){if(!value)return PMT_URL;try{const u=new URL(value);return u.protocol==="https:"||u.protocol==="http:"?u.href:PMT_URL;}catch(e){return PMT_URL;}}
function renderPastPapers(){
 const root=document.getElementById("tab-papers");if(!root)return;
 const completed=papers.filter(p=>p.status==="Completed"||p.status==="Reviewed").length;
 const reviewed=papers.filter(p=>p.status==="Reviewed").length;
 const scored=papers.filter(p=>p.score!==""&&p.score!=null&&Number(p.max)>0);
 const avg=scored.length?Math.round(scored.reduce((n,p)=>n+Number(p.score),0)/scored.reduce((n,p)=>n+Number(p.max),0)*100):null;
 const rows=papers.slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).map(p=>{
  const s=(window.subjects||[]).find(x=>String(x.id)===String(p.subject));
  const has=p.score!==""&&p.score!=null&&Number(p.max)>0;
  const percent=has?Math.round(Number(p.score)/Number(p.max)*100):null;
  return '<div class="study-row" style="align-items:flex-start"><div style="flex:1;min-width:180px"><strong>'+esc(p.title)+'</strong><small>'+esc(s?s.name:"Subject")+' · '+esc(p.board)+' · '+esc(p.level)+(p.year?' · '+esc(p.year):'')+' · '+esc(p.date||"")+'</small><small>'+(has?'Score: '+esc(p.score)+'/'+esc(p.max)+' ('+percent+'%)':'No mark recorded')+'</small><div class="study-actions" style="margin-top:.5rem"><a class="study-link" href="'+esc(safeUrl(p.url))+'" target="_blank" rel="noopener noreferrer">Find on PMT ↗</a><button class="btn btn-ghost btn-sm" onclick="editTrackedPaperMark(\''+esc(p.id)+'\')">Add / edit mark</button><button class="btn btn-ghost btn-sm" onclick="cycleTrackedPaperStatus(\''+esc(p.id)+'\')">'+esc(p.status)+' · change</button><select id="move-paper-'+esc(p.id)+'" aria-label="Move '+esc(p.title)+' to another subject" style="max-width:160px;padding:.35rem;font-size:.75rem">'+(window.subjects||[]).filter(x=>String(x.id)!==String(p.subject)).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select><button class="btn btn-ghost btn-sm" onclick="moveTrackedPaper(\''+esc(p.id)+'\')">Move subject</button><button class="del-btn" onclick="deleteTrackedPaper(\''+esc(p.id)+'\')">Delete</button></div></div><span class="study-chip">'+esc(p.status)+'</span></div>';
 }).join("");
 root.innerHTML='<div class="study-grid"><section class="study-card study-wide"><div class="study-title">Past paper tracker</div><div class="study-sub">Log full papers or individual sections, record marks and track what you have reviewed. Entries are saved with your Grade Tracker 2 account.</div><div class="stats-overview" style="grid-template-columns:repeat(auto-fit,minmax(125px,1fr));margin:1rem 0"><div class="stat-card"><div class="stat-label">Papers logged</div><div class="stat-value">'+papers.length+'</div></div><div class="stat-card"><div class="stat-label">Completed</div><div class="stat-value">'+completed+'</div></div><div class="stat-card"><div class="stat-label">Reviewed</div><div class="stat-value">'+reviewed+'</div></div><div class="stat-card"><div class="stat-label">Average mark</div><div class="stat-value">'+(avg===null?'—':avg+'%')+'</div></div></div><div class="study-form"><div class="field"><label>Paper / topic</label><input id="paper-title" maxlength="100" placeholder="e.g. Paper 1 — Mechanics"></div><div class="field"><label>Subject</label><select id="paper-subject">'+subjectOptions()+'</select></div><div class="field"><label>Exam board</label><select id="paper-board"><option>AQA</option><option>Pearson Edexcel</option><option>OCR</option><option>OCR A</option><option>OCR B</option><option>WJEC</option><option>CCEA</option><option>Other</option></select></div><div class="field"><label>Qualification</label><select id="paper-level"><option>A-level</option><option>AS-level</option><option>GCSE</option><option>Other</option></select></div><div class="field"><label>Year</label><input id="paper-year" type="number" min="1990" max="2100" placeholder="e.g. 2024"></div><div class="field"><label>Date attempted</label><input id="paper-date" type="date" value="'+today()+'"></div><div class="field"><label>Mark scored</label><input id="paper-score" type="number" min="0" step="any" placeholder="Optional"></div><div class="field"><label>Out of</label><input id="paper-max" type="number" min="0.01" step="any" placeholder="Optional"></div><div class="field"><label>Status</label><select id="paper-status"><option>To do</option><option>Completed</option><option>Reviewed</option></select></div><div class="field"><label>Direct paper link (optional)</label><input id="paper-url" type="url" placeholder="Paste a PMT paper URL"></div></div><div class="study-actions" style="margin-top:1rem"><button class="btn btn-primary" onclick="addTrackedPaper()">Add to tracker</button><a class="btn btn-ghost" href="'+PMT_URL+'" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Browse PMT past papers ↗</a></div><p class="study-sub" style="margin-top:.7rem">If you do not have a direct paper link, “Find on PMT” opens PMT’s past-paper directory. PMT controls its own resources and downloads.</p></section><section class="study-card study-wide"><div class="study-title">Your paper history</div><div class="study-sub">Update each paper as you complete and review it.</div><div class="study-list">'+(rows||'<div class="chart-empty">No papers tracked yet. Add your first paper above.</div>')+'</div></section></div>';
}
window.addTrackedPaper=function(){
 const val=id=>document.getElementById(id)?.value.trim()||"";
 const title=val("paper-title"),date=val("paper-date"),score=val("paper-score"),max=val("paper-max");
 if(!title){alert("Enter a paper name first.");return;}
 if((score&&!max)||(!score&&max)||(score&&(!Number.isFinite(Number(score))||!Number.isFinite(Number(max))||Number(max)<=0||Number(score)>Number(max)))){alert("Enter a valid mark and maximum, or leave both mark fields empty.");return;}
 papers.push({id:String(Date.now())+"-"+Math.random().toString(36).slice(2,7),title:title,subject:val("paper-subject"),board:val("paper-board"),level:val("paper-level"),year:val("paper-year"),date:date,score:score||"",max:max||"",status:val("paper-status"),url:safeUrl(val("paper-url"))});
 window.save();renderPastPapers();
};
window.editTrackedPaperMark=function(id){
 const p=papers.find(x=>String(x.id)===String(id));if(!p)return;
 const score=prompt("Mark scored (leave blank to remove):",p.score==null?"":p.score);if(score===null)return;
 const max=prompt("Maximum mark:",p.max==null?"":p.max);if(max===null)return;
 if((score.trim()||max.trim())&&(!Number.isFinite(Number(score))||!Number.isFinite(Number(max))||Number(max)<=0||Number(score)<0||Number(score)>Number(max))){alert("Enter a valid score and maximum, or leave both blank.");return;}
 p.score=score.trim();p.max=max.trim();window.save();renderPastPapers();
};
window.cycleTrackedPaperStatus=function(id){const p=papers.find(x=>String(x.id)===String(id));if(!p)return;const states=["To do","Completed","Reviewed"];p.status=states[(states.indexOf(p.status)+1)%states.length];window.save();renderPastPapers();};
window.deleteTrackedPaper=function(id){const item=papers.find(p=>String(p.id)===String(id));if(!item)return;window.showConfirmDialog({title:"Delete this past paper?",message:'“'+item.title+'” will be removed from your paper history.',confirmText:"Delete paper",onConfirm:function(){papers=papers.filter(p=>String(p.id)!==String(id));window.save();renderPastPapers();}});};
window.moveTrackedPaper=function(id){
 const paper=papers.find(p=>String(p.id)===String(id));if(!paper)return;
 const select=document.getElementById("move-paper-"+id),destinationId=select&&select.value;
 const destination=(window.subjects||[]).find(x=>String(x.id)===String(destinationId));
 if(!destination||String(paper.subject)===String(destinationId))return;
 const source=(window.subjects||[]).find(x=>String(x.id)===String(paper.subject));
 window.showConfirmDialog({title:"Move this past paper?",message:'"'+paper.title+'" will move from '+(source?source.name:"its current subject")+' to '+destination.name+'. Its mark, date and status will stay unchanged.',confirmText:"Move paper",onConfirm:function(){paper.subject=destinationId;window.save();renderPastPapers();}});
};
window.countTrackedPapersForSubject=function(subjectId){return papers.filter(p=>String(p.subject)===String(subjectId)).length;};
window.moveTrackedPapersSubject=function(fromId,toId){let moved=0;papers.forEach(p=>{if(String(p.subject)===String(fromId)){p.subject=toId;moved++;}});localStorage.setItem("gt_papers",JSON.stringify(papers));renderPastPapers();return moved;};
window.renderPastPapers=renderPastPapers;
if(originalRender){window.render=function(){originalRender();renderPastPapers();};}
})();