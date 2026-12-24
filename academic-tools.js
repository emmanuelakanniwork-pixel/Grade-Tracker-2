(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const getData = () => window.getGradeTrackerData ? window.getGradeTrackerData() || {} : {};
  const getExtras = () => {
    const d=getData();
    if(!d.extras || typeof d.extras!=="object") d.extras={};
    if(!Array.isArray(d.extras.sessions)) d.extras.sessions=[];
    if(!Array.isArray(d.extras.events)) d.extras.events=[];
    if(!Array.isArray(d.extras.gradeBoundaryRows)) d.extras.gradeBoundaryRows=[];
    if(!d.extras.academicTargets || typeof d.extras.academicTargets!=="object") d.extras.academicTargets={};
    return d.extras;
  };
  const save = () => { if(window.save) window.save(); };
  const subjects = () => Array.isArray(getData().subjects) ? getData().subjects : [];
  const tests = () => Array.isArray(getData().tests) ? getData().tests : [];
  const sessions = () => getExtras().sessions;
  const localDate = (d) => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const parseLocal = (s) => {
    const m=String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? new Date(+m[1],+m[2]-1,+m[3],12) : new Date(s);
  };
  const fmt = (s) => {const d=parseLocal(s);return Number.isNaN(d.getTime())?"Unknown date":d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});};
  const color = (s) => /^#[0-9a-f]{6}$/i.test(s||"")?s:"#8d7bea";
  const countedTests = () => tests().filter(t=>t.includeInAverage!==false && Number(t.max)>0);
  const weighted = (list) => {const max=list.reduce((n,t)=>n+Number(t.max||0),0);return max?list.reduce((n,t)=>n+Number(t.score||0),0)/max*100:null;};
  const dataDate = (t) => {const s=String(t.date||"");if(/^\d{2}\/\d{2}\/\d{4}$/.test(s)){const p=s.split("/");return localDate(new Date(+p[2],+p[1]-1,+p[0],12));}return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:"";};

  function renderHeatmap(){
    const ex=getExtras();
    const end=new Date();end.setHours(12,0,0,0);
    const start=new Date(end);start.setDate(start.getDate()-363);
    start.setDate(start.getDate()-start.getDay());
    const startKey=localDate(start),endKey=localDate(end);
    const allTests=tests().filter(t=>{const d=dataDate(t);return d&&d>=startKey&&d<=endKey;});
    const doneSessions=ex.sessions.filter(s=>s.done&&s.date>=startKey&&s.date<=endKey);
    const dayMap={};
    const add=(date,type,item)=>{
      if(!date)return;
      if(!dayMap[date])dayMap[date]={revision:[],assessments:[],topics:new Set()};
      dayMap[date][type].push(item);
      const topic=String(item.topic||"").trim().toLowerCase();
      if(topic)dayMap[date].topics.add(topic);
    };
    doneSessions.forEach(s=>add(s.date,"revision",s));
    allTests.forEach(t=>add(dataDate(t),"assessments",t));
    const days=[];
    const cursor=new Date(start);
    while(cursor<=end){const key=localDate(cursor),v=dayMap[key]||{revision:[],assessments:[],topics:new Set()};days.push({date:key,revision:v.revision,assessments:v.assessments,topics:[...v.topics]});cursor.setDate(cursor.getDate()+1);}
    const active=days.filter(d=>d.revision.length||d.assessments.length).length;
    const minutes=doneSessions.reduce((n,s)=>n+Number(s.minutes||0),0);
    
    const monthLabels=[];
    let lastMonth="";
    days.forEach((d,i)=>{const dt=parseLocal(d.date),m=dt.toLocaleDateString("en-GB",{month:"short"});if(dt.getDate()<=7&&m!==lastMonth){monthLabels.push({i,label:m});lastMonth=m;}});
    const labels=monthLabels.map(x=>'<span style="grid-column:'+ (Math.floor(x.i/7)+1) +'">'+x.label+'</span>').join("");
    const weeks=[];
    for(let i=0;i<days.length;i+=7)weeks.push(days.slice(i,i+7));
    const grid=weeks.map(w=>'<div class="gt-heat-week">'+w.map(d=>{const n=d.revision.length+d.assessments.length,level=Math.min(4,n);return '<button type="button" class="gt-heat-day level-'+level+'" data-date="'+d.date+'" aria-label="'+esc(fmt(d.date)+": "+d.revision.length+" revision, "+d.assessments.length+" assessments")+'" title="'+esc(fmt(d.date)+": "+d.revision.length+" revision, "+d.assessments.length+" assessments, "+d.topics.length+" topics")+'" onclick="gtHeatmapDay(\''+d.date+'\')"><span class="gt-heat-rev" style="width:'+Math.min(100,d.revision.length*22)+'%"></span><span class="gt-heat-test" style="width:'+Math.min(100,d.assessments.length*22)+'%"></span></button>';}).join("")+'</div>').join("");
    return '<section class="gt-academic-panel gt-heat-panel"><div class="gt-academic-head"><div><span class="gt-academic-kicker">STUDY RHYTHM</span><h2>Revision consistency</h2><p>Revision sessions and assessment activity are tracked separately. Only completed revision sessions count as revision.</p></div><div class="gt-heat-total"><strong>'+active+'</strong><span>active days</span></div></div><div class="gt-heat-summary"><div><strong>'+doneSessions.length+'</strong><span>completed sessions</span></div><div><strong>'+Math.round(minutes/60*10)/10+'h</strong><span>revision time</span></div><div><strong>'+allTests.length+'</strong><span>assessments logged</span></div></div><div class="gt-heat-scroll"><div class="gt-heat-months">'+labels+'</div><div class="gt-heat-grid">'+grid+'</div></div><div class="gt-heat-legend"><span><i class="gt-heat-rev-key"></i> Revision</span><span><i class="gt-heat-test-key"></i> Assessment</span><span>Less <i class="level-0"></i><i class="level-1"></i><i class="level-2"></i><i class="level-3"></i><i class="level-4"></i> More</span></div><div id="gt-heat-detail" class="gt-heat-detail" aria-live="polite">Select a day to inspect its activity.</div></section>';
  }
  window.gtHeatmapDay=function(date){
    const ex=getExtras(), rev=ex.sessions.filter(s=>s.done&&s.date===date), testsForDay=tests().filter(t=>dataDate(t)===date);
    const detail=$("gt-heat-detail");if(!detail)return;
    const names=[...new Set([...rev.map(s=>s.topic),...testsForDay.map(t=>t.topic)].filter(Boolean))];
    detail.innerHTML='<strong>'+esc(fmt(date))+'</strong><span>'+rev.length+' completed revision session(s) · '+testsForDay.length+' assessment(s) · '+names.length+' topic(s)</span>'+(names.length?'<small>'+names.map(esc).join(" · ")+'</small>':'<small>No recorded activity.</small>');
  };

  function subjectMetrics(sub){
    const list=countedTests().filter(t=>String(t.subject)===String(sub.id)).slice().sort((a,b)=>parseLocal(dataDate(a))-parseLocal(dataDate(b)));
    const p=weighted(list);
    const vals=list.map(t=>Number(t.score)/Number(t.max)*100).filter(Number.isFinite);
    const mean=vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:0;
    const sd=vals.length?Math.sqrt(vals.reduce((n,v)=>n+(v-mean)*(v-mean),0)/vals.length):50;
    const consistency=vals.length?Math.max(0,Math.min(100,100-sd*2)):0;
    let improvement=50;
    if(vals.length>=2){const cut=Math.floor(vals.length/2)||1;const old=vals.slice(0,cut),recent=vals.slice(cut);const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;improvement=Math.max(0,Math.min(100,50+(avg(recent)-avg(old))*2));}
    const topicSet=new Set();
    list.forEach(t=>{const k=String(t.topic||"").trim().toLowerCase();if(k)topicSet.add(k);});
    sessions().filter(s=>String(s.subject)===String(sub.id)&&s.done).forEach(s=>{const k=String(s.topic||"").trim().toLowerCase();if(k)topicSet.add(k);});
    const assessed=new Set(list.map(t=>String(t.topic||"").trim().toLowerCase()).filter(Boolean));
    const coverage=topicSet.size?assessed.size/topicSet.size*100:0;
    return {performance:p==null?0:p,consistency,improvement,coverage,count:list.length,topics:topicSet.size};
  }
  function renderRadar(){
    const subs=subjects();if(!subs.length)return '<section class="gt-academic-panel"><h2>Subject comparison</h2><p>Add subjects to compare them.</p></section>';
    const metrics=["Performance","Consistency","Improvement","Topic coverage"];
    const cx=360,cy=245,r=158,angles=metrics.map((_,i)=>-Math.PI/2+i*Math.PI*2/4);
    const pt=(v,i)=>[cx+Math.cos(angles[i])*r*v/100,cy+Math.sin(angles[i])*r*v/100];
    let rings="";
    [20,40,60,80,100].forEach(v=>{const points=angles.map((a)=>[cx+Math.cos(a)*r*v/100,cy+Math.sin(a)*r*v/100].join(",")).join(" ");rings+='<polygon points="'+points+'" class="gt-radar-ring"></polygon>';});
    let axes="";
    angles.forEach((a,i)=>{const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;axes+='<line x1="'+cx+'" y1="'+cy+'" x2="'+x+'" y2="'+y+'" class="gt-radar-axis"></line><text x="'+(cx+Math.cos(a)*(r+30))+'" y="'+(cy+Math.sin(a)*(r+30))+'" class="gt-radar-label" text-anchor="middle">'+metrics[i]+'</text>';});
    let polygons="",legend="";
    subs.forEach((sub,i)=>{
      const m=subjectMetrics(sub),values=[m.performance,m.consistency,m.improvement,m.coverage];
      const points=values.map((v,j)=>pt(v,j).join(",")).join(" ");
      polygons+='<polygon class="gt-radar-shape" data-subject="'+esc(sub.id)+'" points="'+points+'" fill="'+color(sub.color)+'" fill-opacity=".12" stroke="'+color(sub.color)+'" stroke-width="2.5"><title>'+esc(sub.name)+': '+values.map((v,j)=>metrics[j]+' '+Math.round(v)+'%').join(', ')+'</title></polygon>';
      values.forEach((v,j)=>{const q=pt(v,j);polygons+='<circle class="gt-radar-point" data-subject="'+esc(sub.id)+'" cx="'+q[0]+'" cy="'+q[1]+'" r="5" fill="'+color(sub.color)+'" tabindex="0"><title>'+esc(sub.name)+' · '+metrics[j]+': '+Math.round(v)+'%</title></circle>';});
      legend+='<button type="button" class="gt-radar-legend" data-subject="'+esc(sub.id)+'" onmouseenter="gtRadarHighlight(\''+esc(sub.id)+'\')" onmouseleave="gtRadarHighlight(\'\')" onclick="gtRadarToggle(\''+esc(sub.id)+'\')"><i style="background:'+color(sub.color)+'"></i><span class="gt-radar-legend-name">'+esc(sub.name)+'</span><small>'+m.count+' assessments</small></button>';
    });
    return '<section class="gt-academic-panel gt-radar-panel"><div class="gt-academic-head"><div><span class="gt-academic-kicker">SUBJECT INSIGHTS</span><h2>Subject comparison radar</h2><p>Compare weighted performance, consistency, recent improvement and the proportion of tracked topics that have assessment results.</p></div></div><div class="gt-radar-layout"><div class="gt-radar-chart"><svg viewBox="0 0 720 490" role="img" aria-label="Radar chart comparing subject performance, consistency, improvement and tracked topic coverage">'+rings+axes+polygons+'</svg></div><div class="gt-radar-legend-list" aria-label="Subjects; select a subject to show or hide it">'+legend+'</div></div><p class="gt-radar-note">Consistency is based on variation between assessment percentages. Improvement compares the earlier and more recent halves of recorded results. Topic coverage means assessed topics divided by all topics appearing in tests or completed revision sessions; it is not a full-syllabus completion percentage.</p></section>';
  }
  window.gtRadarHighlight=function(id){document.querySelectorAll(".gt-radar-shape,.gt-radar-point,.gt-radar-legend").forEach(el=>{const match=!id||el.getAttribute("data-subject")===id;el.classList.toggle("is-muted",!match);el.classList.toggle("is-highlighted",!!id&&match);});};
  window.gtRadarToggle=function(id){const shape=document.querySelector('.gt-radar-shape[data-subject="'+CSS.escape(id)+'"]');if(!shape)return;const hidden=shape.classList.toggle("is-hidden");document.querySelectorAll('.gt-radar-point[data-subject="'+CSS.escape(id)+'"]').forEach(p=>p.classList.toggle("is-hidden",hidden));document.querySelectorAll('.gt-radar-legend[data-subject="'+CSS.escape(id)+'"]').forEach(p=>p.classList.toggle("is-off",hidden));};

  function renderProgressExtras(){
    const host=$("tab-progress");if(!host||!host.classList.contains("active"))return;
    if($("gt-revision-consistency"))$("gt-revision-consistency").remove();
    if($("gt-subject-radar"))$("gt-subject-radar").remove();
    const wrap=document.createElement("div");wrap.id="gt-revision-consistency";wrap.innerHTML=renderHeatmap();
    const radar=document.createElement("div");radar.id="gt-subject-radar";radar.innerHTML=renderRadar();
    const review=$("weekly-review-content");
    const reviewRoot=review?review.closest(".weekly-review"):null;
    if(reviewRoot){reviewRoot.insertAdjacentElement("afterend",wrap);wrap.insertAdjacentElement("afterend",radar);}
    else host.append(wrap,radar);
  }

  const boardLinks={
    "AQA":"https://www.aqa.org.uk/exams-administration/results-days/grade-boundaries",
    "Pearson Edexcel":"https://qualifications.pearson.com/en/support/support-topics/results-certification/grade-boundaries.html",
    "OCR":"https://www.ocr.org.uk/administration/grade-boundaries/",
    "WJEC":"https://www.wjec.co.uk/en/home/administration/results-grade-boundaries-and-prs/grade-boundaries/"
  };
  const gradesFor=level=>level==="GCSE"?["9","8","7","6","5","4","3","2","1","U"]:["A*","A","B","C","D","E","U"];
  const cfgFor=(sub)=>{
    const ex=getExtras(),name=String(sub.name||"").toLowerCase();
    let defaults={board:"",level:"A-level",year:new Date().getFullYear(),series:"June",code:"",target:"A",weights:"100,100,100"};
    if(name==="physics")defaults={...defaults,board:"Pearson Edexcel",code:"9PH0",weights:"90,90,120"};
    else if(name==="mathematics"||name==="maths")defaults={...defaults,board:"Pearson Edexcel",code:"9MA0",weights:"100,100,100"};
    else if(name==="chemistry")defaults={...defaults,board:"AQA",code:"7405",weights:"105,105,90"};
    return ex.academicTargets[String(sub.id)]||(ex.academicTargets[String(sub.id)]=defaults);
  };
  function ensureBuiltInBoundaries(){
    const ex=getExtras(),known=[
      {subject:"Physics",board:"Pearson Edexcel",level:"A-level",year:2026,series:"June",code:"9PH0",max:300,grades:{"A*":239,"A":215,"B":182,"C":149,"D":117,"E":85,"U":0},source:boardLinks["Pearson Edexcel"]},
      {subject:"Mathematics",board:"Pearson Edexcel",level:"A-level",year:2026,series:"June",code:"9MA0",max:300,grades:{"A*":254,"A":210,"B":173,"C":136,"D":100,"E":64,"U":0},source:boardLinks["Pearson Edexcel"]},
      {subject:"Chemistry",board:"AQA",level:"A-level",year:2026,series:"June",code:"7405",max:300,grades:{"A*":255,"A":220,"B":181,"C":142,"D":104,"E":66,"U":0},source:boardLinks["AQA"]}
    ];
    let changed=false;
    known.forEach(row=>{if(!ex.gradeBoundaryRows.some(x=>String(x.subject||"").toLowerCase()===row.subject.toLowerCase()&&x.board===row.board&&x.level===row.level&&Number(x.year)===row.year&&x.series===row.series&&x.code===row.code)){ex.gradeBoundaryRows.push(row);changed=true;}});
    if(changed)save();
  }
  const saveCfg=(id,key,value)=>{const sub=subjects().find(s=>String(s.id)===String(id));if(!sub)return;cfgFor(sub)[key]=value;save();renderTargets();};
  function boundaryMatch(sub,cfg){
    const rows=getExtras().gradeBoundaryRows.filter(r=>String(r.subjectId||r.subject||"").toLowerCase()===String(sub.id).toLowerCase()||String(r.subject||"").toLowerCase()===String(sub.name).toLowerCase()).filter(r=>String(r.board).toLowerCase()===String(cfg.board).toLowerCase()&&String(r.level).toLowerCase()===String(cfg.level).toLowerCase()&&String(r.series||"June").toLowerCase()===String(cfg.series||"June").toLowerCase()&&(!cfg.code||!r.code||String(r.code).toLowerCase()===String(cfg.code).toLowerCase()));
    const exact=rows.filter(r=>Number(r.year)===Number(cfg.year));
    const prior=rows.filter(r=>Number(r.year)===Number(cfg.year)-1);
    const selected=exact.length?exact:prior;
    if(!selected.length)return null;
    const signatures=new Set(selected.map(r=>String(r.max)+"|"+JSON.stringify(r.grades||{})));
    return {rows:selected,year:exact.length?Number(cfg.year):Number(cfg.year)-1,fallback:!exact.length,ambiguous:signatures.size>1};
  }
  function boundaryForGrade(match,grade){
    if(!match||match.ambiguous)return null;
    for(const row of match.rows){if(row.grades&&row.grades[grade]!=null)return {mark:Number(row.grades[grade]),max:Number(row.max),row};}
    return null;
  }
  function targetCard(sub,index){
    const cfg=cfgFor(sub), list=countedTests().filter(t=>String(t.subject)===String(sub.id));
    const match=cfg.board&&cfg.level?boundaryMatch(sub,cfg):null;
    const targetBoundary=boundaryForGrade(match,cfg.target);
    const currentMax=list.reduce((n,t)=>n+Number(t.max||0),0),currentScore=list.reduce((n,t)=>n+Number(t.score||0),0);
    const weights=String(cfg.weights||"").split(",").map(x=>Number(x.trim())).filter(x=>Number.isFinite(x)&&x>0);
    const remaining=weights.reduce((a,b)=>a+b,0);
    let required=null;
    if(targetBoundary&&targetBoundary.max>0&&remaining>0)required=(targetBoundary.mark/targetBoundary.max*(currentMax+remaining)-currentScore)/remaining*100;
    const gradeOpts=gradesFor(cfg.level).map(g=>'<option value="'+g+'" '+(cfg.target===g?'selected':'')+'>'+g+'</option>').join("");
    const boardOpts=["AQA","Pearson Edexcel","OCR","WJEC","CCEA","Other"].map(b=>'<option '+(cfg.board===b?'selected':'')+'>'+b+'</option>').join("");
    const currentPct=currentMax?Math.round(currentScore/currentMax*100):null;
    const result=targetBoundary?(required===null?'<strong class="gt-target-wait">Enter remaining assessment weights to calculate the required average.</strong>':required<=0?'<strong class="gt-target-good">Target boundary already reached on recorded weighted average.</strong>':required>100?'<strong class="gt-target-hard">This target is beyond the remaining weighted marks entered.</strong>':'<strong class="gt-target-good">'+required.toFixed(1)+'% average needed across remaining assessments.</strong>'):'<strong class="gt-target-wait">Add matching official boundary data to calculate the required average.</strong>';
    const matchNote=match&&match.ambiguous?'Multiple matching specifications or options exist. Enter the exact subject code to avoid using the wrong boundary.':match?'Using '+match.year+' '+esc(cfg.series)+' '+(match.fallback?'(previous year fallback)':'(exact year)')+' official qualification boundary.':'No exact-year or previous-year boundary data is stored for this subject, board, level and series.';
    const official=(targetBoundary&&targetBoundary.row.source)||boardLinks[cfg.board]||"";
    const boundaryTable=match&&!match.ambiguous?'<div class="gt-boundary-table-wrap"><table class="gt-boundary-table"><thead><tr><th>Grade</th><th>Raw mark</th><th>Percentage</th></tr></thead><tbody>'+gradesFor(cfg.level).map(g=>{const b=boundaryForGrade(match,g);return b?'<tr class="'+(g===cfg.target?'is-target':'')+'"><td>'+g+'</td><td>'+b.mark+' / '+b.max+'</td><td>'+(b.mark/b.max*100).toFixed(1)+'%</td></tr>':'';}).join("")+'</tbody></table></div>':'';
    return '<article class="gt-target-card" style="--subject-colour:'+color(sub.color)+';--card-index:'+index+'"><header><span class="gt-target-swatch"></span><div><h3>'+esc(sub.name)+'</h3><small>'+list.length+' counted assessment(s) · '+(currentPct==null?'No results':currentPct+'% weighted average')+'</small></div></header><div class="gt-target-fields"><label>Exam board<select onchange="gtTargetChange(\''+esc(sub.id)+'\',\'board\',this.value)"><option value="">Choose board</option>'+boardOpts+'</select></label><label>Qualification<select onchange="gtTargetChange(\''+esc(sub.id)+'\',\'level\',this.value)"><option value="A-level" '+(cfg.level==="A-level"?'selected':'')+'>A-level</option><option value="GCSE" '+(cfg.level==="GCSE"?'selected':'')+'>GCSE</option></select></label><label>Boundary year<input type="number" min="2000" max="2100" value="'+Number(cfg.year)+'" onchange="gtTargetChange(\''+esc(sub.id)+'\',\'year\',this.value)"></label><label>Exam series<select onchange="gtTargetChange(\''+esc(sub.id)+'\',\'series\',this.value)">'+["June","November","October","January","Other"].map(v=>'<option '+(cfg.series===v?'selected':'')+'>'+v+'</option>').join("")+'</select></label><label>Specification / subject code<input value="'+esc(cfg.code)+'" placeholder="e.g. 9PH0" onchange="gtTargetChange(\''+esc(sub.id)+'\',\'code\',this.value)"></label><label>Target grade<select onchange="gtTargetChange(\''+esc(sub.id)+'\',\'target\',this.value)">'+gradeOpts+'</select></label></div><label class="gt-target-weights">Remaining assessment maximum marks (comma-separated)<input value="'+esc(cfg.weights)+'" placeholder="e.g. 100, 80, 120" onchange="gtTargetChange(\''+esc(sub.id)+'\',\'weights\',this.value)"><small>Each number is an assessment weight. The calculation combines completed marks and remaining maximum marks using a weighted total.</small></label><div class="gt-target-result">'+result+'</div><p class="gt-target-source">'+esc(matchNote)+'</p>'+(targetBoundary?'<p class="gt-target-source">Boundary: '+targetBoundary.mark+' / '+targetBoundary.max+' ('+(targetBoundary.mark/targetBoundary.max*100).toFixed(1)+'%).</p>':'')+(official?'<a class="gt-official-link" href="'+official+'" target="_blank" rel="noopener">Open official '+esc(cfg.board)+' grade-boundary tables ↗</a>':'')+boundaryTable+'<p class="gt-target-source">Planning estimate: recorded tests are treated as weighted marks, and the remaining maximum marks above determine the weighting of future assessments. Use comparable full-paper or component marks for the most meaningful estimate.</p></article>';
  }
  window.gtTargetChange=function(id,key,value){const sub=subjects().find(s=>String(s.id)===String(id));if(!sub)return;const cfg=cfgFor(sub);cfg[key]=key==="year"?Number(value):value;if(key==="level"&&!gradesFor(value).includes(cfg.target))cfg.target=value==="GCSE"?"7":"A";save();renderTargets();};
  function renderTargets(){
    const host=$("tab-boundaries")&&$("tab-boundaries").classList.contains("active")?$("tab-boundaries"):$("tab-targets");if(!host)return;
    host.innerHTML='<div class="gt-target-shell"><header class="gt-target-hero"><span class="gt-academic-kicker">PLAN WITH REAL BOUNDARIES</span><h1>Grade targets</h1><p>Set the qualification, exam board, series and target grade for each subject. Calculations use matching official raw-mark boundaries you have imported, preferring the exact year and falling back only to the previous year.</p></header><div class="gt-target-grid">'+subjects().map((sub,i)=>targetCard(sub,i)).join("")+'</div><section class="gt-academic-panel gt-boundary-import"><div class="gt-academic-head"><div><span class="gt-academic-kicker">OFFICIAL BOUNDARY DATA</span><h2>Import grade boundaries</h2><p>Download the relevant official board spreadsheet, save the relevant rows as CSV, then import it here. One row per grade is required.</p></div></div><div class="gt-boundary-format"><code>subject,board,level,year,series,code,max,grade,mark</code><small>Example: Physics,Pearson Edexcel,A-level,2026,June,9PH0,300,A*,239</small></div><label class="gt-file-button">Import boundary CSV<input type="file" accept=".csv,text/csv" onchange="gtImportBoundaries(this.files[0]);this.value=&quot;&quot;"></label><span class="gt-boundary-count">'+getExtras().gradeBoundaryRows.length+' grade-boundary row(s) stored.</span><div class="gt-boundary-sources"><a href="'+boardLinks["Pearson Edexcel"]+'" target="_blank" rel="noopener">Pearson official tables ↗</a><a href="'+boardLinks["AQA"]+'" target="_blank" rel="noopener">AQA official tables ↗</a><a href="'+boardLinks["OCR"]+'" target="_blank" rel="noopener">OCR official tables ↗</a></div></section><section class="gt-academic-panel gt-backup-panel"><div class="gt-academic-head"><div><span class="gt-academic-kicker">PROTECT YOUR RECORDS</span><h2>Data & backups</h2><p>Automatic local snapshots are created periodically. Download a full JSON backup for safekeeping, or export/import your assessment and revision records as CSV.</p></div><span id="gt-backup-state" class="gt-sync-pill">Local backup active</span></div><div class="gt-backup-actions"><button class="btn btn-primary" onclick="gtDownloadBackup()">Download full JSON backup</button><button class="btn btn-ghost" onclick="gtExportCSV()">Export records as CSV</button><label class="gt-file-button">Import JSON backup<input type="file" accept=".json,application/json" onchange="gtImportJSON(this.files[0]);this.value=&quot;&quot;"></label><label class="gt-file-button">Import assessments & revision CSV<input type="file" accept=".csv,text/csv" onchange="gtImportCSV(this.files[0]);this.value=&quot;&quot;"></label><button class="btn btn-ghost" onclick="gtRestoreLatest()">Restore latest automatic backup</button><button class="btn btn-ghost" onclick="gtMakeBackup(true)">Create local backup now</button></div><p class="gt-backup-note">JSON restore replaces current tracker data after creating a safety snapshot. CSV import adds records and skips duplicates. Keep downloaded backups somewhere separate from this browser.</p></section></div>';
  }

  window.renderTargets=renderTargets;
  ensureBuiltInBoundaries();
  const originalSetData=window.setGradeTrackerData;
  if(typeof originalSetData==="function")window.setGradeTrackerData=function(data){const result=originalSetData.apply(this,arguments);ensureBuiltInBoundaries();setTimeout(()=>{if(window.gtMakeBackup)window.gtMakeBackup(true);},0);return result;};

  function download(name,type,text){
    const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function snapshot(){return {app:"Grade Tracker 2",version:2,createdAt:new Date().toISOString(),data:getData()};}
  function backupList(){try{return JSON.parse(localStorage.getItem("gt_auto_backups")||"[]");}catch(e){return [];}}
  window.gtMakeBackup=function(force){
    try{
      const now=Date.now(),last=Number(localStorage.getItem("gt_last_auto_backup")||0);
      if(!force&&now-last<15*60*1000)return;
      const item=snapshot(),list=backupList();list.push(item);
      while(list.length>3)list.shift();
      const encoded=JSON.stringify(list);
      if(encoded.length>4_000_000){list.shift();}
      localStorage.setItem("gt_auto_backups",JSON.stringify(list));
      localStorage.setItem("gt_last_auto_backup",String(now));
      localStorage.setItem("gt_last_auto_backup_label",new Date(now).toLocaleString("en-GB"));
      const state=$("gt-backup-state");if(state)state.textContent="Backed up "+new Date(now).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
    }catch(e){const state=$("gt-backup-state");if(state)state.textContent="Backup storage unavailable";console.warn("Automatic local backup could not be saved:",e);}
  };
  window.gtDownloadBackup=function(){download("grade-tracker-backup-"+localDate(new Date())+".json","application/json",JSON.stringify(snapshot(),null,2));};
  window.gtRestoreLatest=function(){
    const list=backupList(),item=list[list.length-1];if(!item||!item.data){alert("No automatic backup is available in this browser yet.");return;}
    if(!confirm("Restore the latest local backup from "+new Date(item.createdAt).toLocaleString("en-GB")+"? A safety backup of your current data will be created first."))return;
    window.gtMakeBackup(true);window.setGradeTrackerData(item.data);save();alert("Backup restored.");
  };
  const csvCell=v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"';
  window.gtExportCSV=function(){
    const rows=[["record_type","id","subject","topic","date","score","max","minutes","done","category","type","notes","includeInAverage"]];
    tests().forEach(t=>rows.push(["assessment",t.id,t.subject,t.topic,dataDate(t),t.score,t.max,"","",t.category||"",t.type||"",t.notes||"",t.includeInAverage===false?"false":"true"]));
    sessions().forEach(s=>rows.push(["revision",s.id,s.subject,s.topic,s.date,"","",s.minutes,s.done?"true":"false","","","",""]));
    download("grade-tracker-records-"+localDate(new Date())+".csv","text/csv;charset=utf-8",rows.map(r=>r.map(csvCell).join(",")).join("\r\n"));
  };
  function parseCSV(text){
    const rows=[];let row=[],field="",quoted=false;
    for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}else if(c==='"')quoted=true;else if(c===","){row.push(field);field="";}else if(c==="\n"){row.push(field);rows.push(row);row=[];field="";}else if(c!=="\r")field+=c;}
    if(field.length||row.length){row.push(field);rows.push(row);}
    const headers=(rows.shift()||[]).map(x=>x.trim());
    return rows.filter(r=>r.some(x=>x!=="")).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||""])));
  }
  window.gtImportBoundaries=function(file){
    if(!file)return;const reader=new FileReader();
    reader.onload=()=>{
      try{
        const rows=parseCSV(String(reader.result||"")),ex=getExtras(),group={};
        rows.forEach(r=>{
          const subject=String(r.subject||"").trim(),board=String(r.board||"").trim(),level=String(r.level||"").trim(),year=Number(r.year),series=String(r.series||"June").trim(),code=String(r.code||"").trim(),max=Number(r.max),grade=String(r.grade||"").trim(),mark=Number(r.mark);
          if(!subject||!board||!level||!year||!max||!grade||!Number.isFinite(mark))return;
          const key=[subject,board,level,year,series,code,max].join("|");
          if(!group[key])group[key]={subject,board,level,year,series,code,max,grades:{}};
          group[key].grades[grade]=mark;
        });
        const incoming=Object.values(group);if(!incoming.length)throw new Error("No valid rows found. Check the required CSV columns.");
        window.gtMakeBackup(true);
        ex.gradeBoundaryRows=ex.gradeBoundaryRows.filter(old=>!incoming.some(n=>String(old.subject||"").toLowerCase()===n.subject.toLowerCase()&&old.board===n.board&&old.level===n.level&&Number(old.year)===n.year&&old.series===n.series&&old.code===n.code));
        ex.gradeBoundaryRows.push(...incoming);save();renderTargets();alert("Imported "+incoming.length+" boundary set(s).");
      }catch(e){alert("Could not import boundary CSV: "+e.message);}
    };reader.readAsText(file);
  };
  window.gtImportJSON=function(file){
    if(!file)return;const reader=new FileReader();
    reader.onload=()=>{
      try{
        const parsed=JSON.parse(String(reader.result||"")),payload=parsed.data||parsed;
        if(!Array.isArray(payload.subjects)||!Array.isArray(payload.tests))throw new Error("This file does not contain a valid Grade Tracker backup.");
        if(!confirm("Replace your current Grade Tracker data with this backup? A safety snapshot will be created first."))return;
        window.gtMakeBackup(true);window.setGradeTrackerData(payload);save();alert("JSON backup imported successfully.");
      }catch(e){alert("Could not import backup: "+e.message);}
    };reader.readAsText(file);
  };
  window.gtImportCSV=function(file){
    if(!file)return;const reader=new FileReader();
    reader.onload=()=>{
      try{
        const rows=parseCSV(String(reader.result||"")),d=getData(),ex=getExtras();window.gtMakeBackup(true);let addedTests=0,addedSessions=0;
        rows.forEach(r=>{
          const subject=String(r.subject||""),topic=String(r.topic||"").trim(),date=String(r.date||"");
          if(!topic||!date||!subjects().some(s=>String(s.id)===subject))return;
          if(r.record_type==="assessment"){
            const score=Number(r.score),max=Number(r.max);if(!Number.isFinite(score)||!Number.isFinite(max)||max<=0||score<0||score>max)return;
            const duplicate=tests().some(t=>String(t.id)===String(r.id)||String(t.subject)===subject&&String(t.topic).toLowerCase()===topic.toLowerCase()&&dataDate(t)===date&&Number(t.score)===score&&Number(t.max)===max);
            if(!duplicate){tests().push({id:r.id||Date.now()+addedTests,subject,topic,date:date.split("-").reverse().join("/"),score,max,category:r.category||"",type:r.type||"Assessment",notes:r.notes||"",includeInAverage:r.includeInAverage!=="false"});addedTests++;}
          }else if(r.record_type==="revision"){
            const duplicate=ex.sessions.some(s=>String(s.id)===String(r.id)||String(s.subject)===subject&&String(s.topic).toLowerCase()===topic.toLowerCase()&&s.date===date);
            if(!duplicate){ex.sessions.push({id:r.id||Date.now()+addedSessions,subject,topic,date,minutes:Number(r.minutes)||45,done:r.done==="true"});addedSessions++;}
          }
        });
        if(addedTests+addedSessions){save();if(window.render)window.render();}
        alert("CSV import complete: "+addedTests+" assessment(s) and "+addedSessions+" revision session(s) added. Existing duplicates were skipped.");
      }catch(e){alert("Could not import CSV: "+e.message);}
    };reader.readAsText(file);
  };

  function syncPill(status,detail){
    let el=$("gt-cloud-status");
    if(!el){el=document.createElement("div");el.id="gt-cloud-status";el.className="gt-sync-pill gt-cloud-status";el.setAttribute("role","status");el.setAttribute("aria-live","polite");document.body.appendChild(el);}
    el.dataset.status=status;const labels={idle:"Cloud sync ready",queued:"Changes waiting to sync",saving:"Syncing…",saved:"Synced",error:"Sync issue",local:"Local only"};
    el.innerHTML='<i></i><span>'+labels[status]+'</span>'+(detail?'<small>'+esc(detail)+'</small>':"");
  }
  window.addEventListener("gt-sync-status",e=>{const d=e.detail||{};syncPill(d.status||"idle",d.detail||"");});
  window.addEventListener("online",()=>{syncPill("queued","Connection restored · retrying sync");if(window.syncGradeTrackerData)window.syncGradeTrackerData();});
  window.addEventListener("offline",()=>syncPill("local","Offline · changes remain on this device"));
  if(!navigator.onLine)syncPill("local","Offline · changes remain on this device");
  else syncPill(document.body.classList.contains("authenticated")?"idle":"local",document.body.classList.contains("authenticated")?"Cloud sync ready":"Sign in to sync across devices");

  const oldSave=window.save;
  if(typeof oldSave==="function")window.save=function(){const result=oldSave.apply(this,arguments);setTimeout(()=>window.gtMakeBackup(false),0);return result;};
  window.addEventListener("pagehide",()=>window.gtMakeBackup(true));

  const oldRender=window.render;
  if(typeof oldRender==="function")window.render=function(){
    const result=oldRender.apply(this,arguments);
    const bar=document.querySelector('#main-content .tab-bar');
    if(bar){bar.setAttribute('role','tablist');bar.querySelectorAll('.tab').forEach(el=>{el.setAttribute('role','tab');el.setAttribute('tabindex','0');el.setAttribute('aria-selected',el.classList.contains('active')?'true':'false');});}
    if($("tab-progress")&&$("tab-progress").classList.contains("active"))renderProgressExtras();
    return result;
  };
  document.addEventListener("keydown",e=>{
    const tab=e.target.closest&&e.target.closest(".tab-bar .tab");if(!tab)return;
    const bar=tab.closest(".tab-bar"),items=[...bar.querySelectorAll(".tab")],i=items.indexOf(tab);
    let next=null;if(e.key==="ArrowRight")next=items[(i+1)%items.length];else if(e.key==="ArrowLeft")next=items[(i-1+items.length)%items.length];else if(e.key==="Home")next=items[0];else if(e.key==="End")next=items[items.length-1];
    if(next){e.preventDefault();next.focus();next.click();}
  });
  window.addEventListener("load",()=>{window.gtMakeBackup(false);});
  if($("tab-progress")&&$("tab-progress").classList.contains("active"))renderProgressExtras();
})();