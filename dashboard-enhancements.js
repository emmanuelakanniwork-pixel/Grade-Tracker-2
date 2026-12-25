(() => {
  "use strict";
  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function localISO(date) {
    const d = date || new Date();
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  }
  function parseDate(value) {
    if (!value) return null;
    const s=String(value);
    let d;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const p=s.split("-"); d=new Date(Number(p[0]),Number(p[1])-1,Number(p[2]),12);
    } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
      const p=s.split("/"); d=new Date(Number(p[2]),Number(p[1])-1,Number(p[0]),12);
    } else d=new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  function dateText(value) {
    const d=parseDate(value);
    return d ? d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}) : "Date not set";
  }
  function dayDiff(from,to) {
    const a=new Date(from.getFullYear(),from.getMonth(),from.getDate());
    const b=new Date(to.getFullYear(),to.getMonth(),to.getDate());
    return Math.round((b-a)/86400000);
  }
  function average(list) {
    if (!list.length) return null;
    const max=list.reduce((n,t)=>n+Number(t.max||0),0);
    return max ? Math.round(list.reduce((n,t)=>n+Number(t.score||0),0)/max*100) : null;
  }
  function getData() {
    try { return window.getGradeTrackerData ? window.getGradeTrackerData() || {} : {}; }
    catch(e) { return {}; }
  }
  function getContext() {
    const data=getData(), extras=data.extras||{};
    const subjects=Array.isArray(data.subjects)?data.subjects:[];
    const tests=Array.isArray(data.tests)?data.tests:[];
    const sessions=Array.isArray(extras.sessions)?extras.sessions:[];
    const events=Array.isArray(extras.events)?extras.events:[];
    const goals=Array.isArray(extras.goals)?extras.goals:[];
    const counted=tests.filter(t=>t.includeInAverage!==false && Number(t.max)>0);
    return {data,extras,subjects,tests,sessions,events,goals,counted};
  }
  function trajectory(context) {
    const list=context.counted.slice().sort((a,b)=>(parseDate(a.date)||new Date(0))-(parseDate(b.date)||new Date(0)));
    const values=list.slice(-8).map(t=>Math.round(Number(t.score)/Number(t.max)*100));
    if (!values.length) return {values:[],change:null,label:"Waiting for your first results"};
    let change=null;
    if(values.length>=2){
      const split=Math.max(1,Math.floor(values.length/2));
      const first=values.slice(0,split),last=values.slice(split);
      change=Math.round(last.reduce((a,b)=>a+b,0)/last.length-first.reduce((a,b)=>a+b,0)/first.length);
    }
    return {values,change,label:change===null?"Your first results are in":change>1?"Your recent results are trending upwards":change< -1?"Your recent results have dipped":"Your recent results are broadly steady"};
  }
  function chartSVG(values) {
    if(values.length<2) return '<div class="dash-empty">Log at least two assessments to reveal your performance trend.</div>';
    const w=480,h=90,pad=8,min=0,max=100;
    const points=values.map((v,i)=>({x:pad+i*(w-pad*2)/(values.length-1),y:h-pad-(Math.max(min,Math.min(max,v))/100)*(h-pad*2)}));
    const path=points.map((p,i)=>(i?"L":"M")+p.x.toFixed(1)+","+p.y.toFixed(1)).join(" ");
    const area=path+" L "+points[points.length-1].x+" "+(h-pad)+" L "+points[0].x+" "+(h-pad)+" Z";
    return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Recent assessment performance trend"><defs><linearGradient id="dashChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#a397ff" stop-opacity=".28"/><stop offset="1" stop-color="#a397ff" stop-opacity="0"/></linearGradient></defs><path d="'+area+'" fill="url(#dashChartFill)"/><path d="'+path+'" fill="none" stroke="#a397ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+points.map((p,i)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+(i===points.length-1?4:2.5)+'" fill="'+(i===points.length-1?'#69d6b4':'#b5aaff')+'"/>').join("")+'</svg>';
  }
  function topicInsights(context) {
    const map={};
    context.counted.forEach(t=>{
      const key=String(t.subject)+"::"+String(t.topic||"").toLowerCase().trim();
      if(!map[key]) map[key]={subject:t.subject,topic:t.topic||"Untitled topic",score:0,max:0,count:0};
      map[key].score+=Number(t.score||0);map[key].max+=Number(t.max||0);map[key].count++;
    });
    return Object.values(map).filter(t=>t.max>0).map(t=>Object.assign(t,{pct:Math.round(t.score/t.max*100)})).sort((a,b)=>a.pct-b.pct);
  }
  function streakCount(sessions) {
    const days=Array.from(new Set(sessions.filter(s=>s.done).map(s=>s.date).filter(Boolean))).sort();
    if(!days.length)return 0;
    const today=localISO(),last=days[days.length-1],gap=dayDiff(parseDate(last),parseDate(today));
    if(gap>1)return 0;
    let count=1;
    for(let i=days.length-1;i>0;i--){
      if(dayDiff(parseDate(days[i-1]),parseDate(days[i]))===1)count++;
      else break;
    }
    return count;
  }
  function greeting(name) {
    const hour=new Date().getHours();
    const time=hour<12?"Good morning":hour<18?"Good afternoon":"Good evening";
    return time+(name?", "+name:"");
  }
  function renderOverviewExtras() {
    const root=document.getElementById("tab-overview");
    if(!root || !root.classList.contains("active") || root.dataset.enhanced==="yes") return;
    // Remove any previous injected copy before rebuilding. The overview can
    // be refreshed by several independent data/auth hooks in quick succession.
    root.querySelectorAll(":scope > .dashboard-intro, :scope > .dash-widget-grid").forEach(node=>node.remove());
    root.dataset.enhanced="";
    const c=getContext(),now=localISO(),trend=trajectory(c),topics=topicInsights(c);
    const name=String(c.extras.profile&&c.extras.profile.name||"").trim();
    const nextEvent=c.events.map(e=>({event:e,date:parseDate(e.date)})).filter(x=>x.date && localISO(x.date)>=now && /exam|mock/i.test(String(x.event.type||""))).sort((a,b)=>a.date-b.date)[0];
    const completed=c.sessions.filter(s=>s.done);
    const streak=streakCount(c.sessions);
    const weekAgo=new Date();weekAgo.setDate(weekAgo.getDate()-6);
    const weeklyMinutes=completed.filter(s=>{const d=parseDate(s.date);return d&&d>=new Date(weekAgo.getFullYear(),weekAgo.getMonth(),weekAgo.getDate(),0)&&d<=new Date();}).reduce((n,s)=>n+Number(s.minutes||0),0);
    const goals=c.goals.map(g=>{
      const sub=c.subjects.find(s=>String(s.id)===String(g.subject));
      const avg=average(c.counted.filter(t=>String(t.subject)===String(g.subject)));
      return {goal:g,subject:sub?sub.name:"Subject",avg,target:Number(g.target)||0,gap:avg===null?null:Math.max(0,Number(g.target)-avg),daysLeft:g.date?dayDiff(new Date(),parseDate(g.date)):null};
    }).sort((a,b)=>(a.gap===null?999:a.gap)-(b.gap===null?999:b.gap)).slice(0,3);
    const recent=[];
    c.tests.forEach(t=>recent.push({date:parseDate(t.date),title:"Assessment · "+String(t.topic||"Untitled"),detail:((c.subjects.find(s=>String(s.id)===String(t.subject))||{}).name||"Subject")+" · "+(Number(t.max)>0?Math.round(Number(t.score)/Number(t.max)*100)+"%":"Result logged"),icon:"↗"}));
    c.sessions.forEach(s=>recent.push({date:parseDate(s.date),title:(s.done?"Completed revision · ":"Planned revision · ")+String(s.topic||"Study session"),detail:Number(s.minutes||0)+" minute session",icon:s.done?"✓":"◷"}));
    const activity=recent.filter(x=>x.date).sort((a,b)=>b.date-a.date).slice(0,4);
    const focus=nextEvent && dayDiff(new Date(),nextEvent.date)<=14
      ? "Prepare for "+String(nextEvent.event.title||"your upcoming exam")
      : topics.length ? "Revisit "+topics[0].topic+" in "+((c.subjects.find(s=>String(s.id)===String(topics[0].subject))||{}).name||"your subject")
      : "Log your first assessment to unlock tailored insights";
    const achievementDefs=[
      ["First result",c.counted.length>=1,"Log an assessment"],
      ["10 results",c.counted.length>=10,"Record ten assessments"],
      ["Topic explorer",topics.length>=5,"Track five topics"],
      ["Revision starter",completed.length>=1,"Complete a revision session"],
      ["Consistent effort",completed.length>=10,"Complete ten revision sessions"],
      ["Study rhythm",streak>=3,"Build a three-day revision streak"]
    ];
    const achievements=achievementDefs.map(a=>'<span class="dash-achievement '+(a[1]?"unlocked":"")+'"><b>'+(a[1]?"✦":"○")+'</b>'+escapeHTML(a[0])+'</span>').join("");
    const change=trend.change;
    const trendClass=change===null?"neutral":change>1?"":"down";
    const trendText=change===null?"Building your baseline":(change>1?"+":"")+change+" pts";
    const hero='<section class="dashboard-intro"><div class="dashboard-intro-copy"><div class="dashboard-intro-kicker">YOUR ACADEMIC COMMAND CENTRE · '+new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}).toUpperCase()+'</div><h1>'+escapeHTML(greeting(name))+'</h1><p>Your progress is taking shape. Here is what is happening across your studies.</p></div><div class="dashboard-intro-actions"><button class="btn btn-primary btn-sm" type="button" onclick="openAddTest()">＋ Log a result</button><button class="btn btn-ghost btn-sm" type="button" onclick="switchTab(\'planner\')">Plan revision ↗</button></div></section>';
    const trajectoryCard='<section class="dash-widget"><div class="dash-widget-head"><div><div class="dash-widget-title">Grade trajectory</div><div class="dash-widget-sub">'+escapeHTML(trend.label)+'</div></div><span class="dash-widget-tag">LAST 8 RESULTS</span></div><div class="dash-trajectory"><div class="dash-trajectory-stat"><strong>'+(trend.values.length?trend.values[trend.values.length-1]+'%':"—")+'</strong><small>Most recent result</small><span class="dash-trend-pill '+trendClass+'">'+(change===null?"•":change>0?"↗":change<0?"↘":"→")+' '+escapeHTML(trendText)+'</span></div><div class="dash-trajectory-chart">'+chartSVG(trend.values)+'<div class="dash-trajectory-caption"><span>EARLIER</span><span>RECENT</span></div></div></div></section>';
    const insightCard='<section class="dash-widget"><div class="dash-widget-head"><div><div class="dash-widget-title">Subject insights</div><div class="dash-widget-sub">Patterns from your recorded topic results</div></div><span class="dash-widget-tag">PERSONALISED</span></div>'+(topics.length?'<div class="dash-insight-list"><div class="dash-insight-row"><div class="dash-insight-copy"><strong>Priority to revisit</strong><small>'+escapeHTML(topics[0].topic)+' · '+escapeHTML((c.subjects.find(s=>String(s.id)===String(topics[0].subject))||{}).name||"Subject")+'</small></div><span class="dash-insight-score low">'+topics[0].pct+'%</span></div><div class="dash-insight-row"><div class="dash-insight-copy"><strong>Current strength</strong><small>'+escapeHTML(topics[topics.length-1].topic)+' · '+escapeHTML((c.subjects.find(s=>String(s.id)===String(topics[topics.length-1].subject))||{}).name||"Subject")+'</small></div><span class="dash-insight-score high">'+topics[topics.length-1].pct+'%</span></div></div>':'<div class="dash-empty">Once you have logged topic results, this space will highlight your strongest areas and topics worth revisiting.</div>')+'</section>';
    const examCard='<section class="dash-widget"><div class="dash-widget-head"><div><div class="dash-widget-title">Next exam countdown</div><div class="dash-widget-sub">Your nearest upcoming exam or mock</div></div><span class="dash-widget-tag">LOOK AHEAD</span></div>'+(nextEvent?'<div class="dash-exam"><div class="dash-countdown"><strong>'+Math.max(0,dayDiff(new Date(),nextEvent.date))+'</strong><span>DAYS TO GO</span></div><div class="dash-exam-copy"><strong>'+escapeHTML(nextEvent.event.title)+'</strong><small>'+escapeHTML(nextEvent.event.type||"Exam")+' · '+dateText(nextEvent.event.date)+(nextEvent.event.subject?' · '+escapeHTML((c.subjects.find(s=>String(s.id)===String(nextEvent.event.subject))||{}).name||""):"")+'</small></div></div>':'<div class="dash-empty">No upcoming exam is scheduled. Add an exam or mock in your Calendar tab to start a countdown.</div>')+'</section>';
    const goalsCard='<section class="dash-widget"><div class="dash-widget-head"><div><div class="dash-widget-title">Target grade progress</div><div class="dash-widget-sub">How close you are to the targets you have set</div></div><button class="btn btn-ghost btn-sm" type="button" onclick="switchTab(\'goals\')">Manage ↗</button></div>'+(goals.length?'<div class="dash-goal-list">'+goals.map(x=>{const p=x.avg===null?0:Math.min(100,Math.round(x.avg/Math.max(1,x.target)*100));const status=(x.avg===null?"No results yet":x.avg>=x.target?"Target reached":x.gap+" percentage points to go")+(x.daysLeft===null?"":x.daysLeft>=0?" · "+x.daysLeft+" days left":" · deadline passed");return '<div class="dash-goal"><div><strong>'+escapeHTML(x.goal.title||x.subject)+'</strong><small>'+escapeHTML(x.subject)+' · '+escapeHTML(status)+'</small></div><span class="dash-goal-value">'+(x.avg===null?"—":x.avg+"% / "+x.target+"%")+'</span><div class="dash-goal-track"><i style="width:'+p+'%"></i></div></div>';}).join("")+'</div>':'<div class="dash-empty">Set a target in Goals & reports to see your progress towards it here.</div>')+'</section>';
    const activityCard='<section class="dash-widget"><div class="dash-widget-head"><div><div class="dash-widget-title">Recent activity</div><div class="dash-widget-sub">Your latest recorded study activity</div></div><span class="dash-widget-tag">LATEST</span></div>'+(activity.length?'<div class="dash-activity">'+activity.map(a=>'<div class="dash-activity-row"><span class="dash-activity-icon">'+a.icon+'</span><div><strong>'+escapeHTML(a.title)+'</strong><small>'+escapeHTML(a.detail)+'</small></div><span class="dash-activity-date">'+dateText(localISO(a.date))+'</span></div>').join("")+'</div>':'<div class="dash-empty">Your recent assessments and completed revision sessions will appear here.</div>')+'</section>';
    const consistencyCard='<section class="dash-widget"><div class="dash-widget-head"><div><div class="dash-widget-title">Consistency & milestones</div><div class="dash-widget-sub">Celebrate the habits you are building</div></div><span class="dash-widget-tag">YOUR MOMENTUM</span></div><div class="dash-streak-strip"><div class="dash-streak-stat"><strong>'+streak+' days</strong><span>Revision streak</span></div><div class="dash-streak-stat"><strong>'+completed.length+'</strong><span>Sessions completed</span></div><div class="dash-streak-stat"><strong>'+weeklyMinutes+' min</strong><span>Revised this week</span></div></div><div class="dash-widget-sub" style="margin:.9rem 0 .55rem">ACHIEVEMENTS</div><div class="dash-achievements">'+achievements+'</div></section>';
    const focusCard='<section class="dash-widget wide"><div class="dash-widget-head"><div><div class="dash-widget-title">Your next best move</div><div class="dash-widget-sub">A suggested focus based on your current activity</div></div><span class="dash-widget-tag">FOCUS</span></div><div class="dash-insight-row"><div class="dash-insight-copy"><strong>'+escapeHTML(focus)+'</strong><small>Use your revision plan to turn this into a study session.</small></div><button class="btn btn-primary btn-sm" type="button" onclick="switchTab(\'planner\')">Open planner ↗</button></div></section>';
    root.insertAdjacentHTML("afterbegin",hero);
    const stats=root.querySelector(".stats-overview");
    const anchor=stats||root.querySelector(".subjects-section")||root.firstElementChild;
    if(anchor) anchor.insertAdjacentHTML("afterend",'<div class="dash-widget-grid">'+trajectoryCard+insightCard+examCard+goalsCard+activityCard+consistencyCard+focusCard+'</div>');
    else root.insertAdjacentHTML("beforeend",'<div class="dash-widget-grid">'+trajectoryCard+insightCard+examCard+goalsCard+activityCard+consistencyCard+focusCard+'</div>');
    root.dataset.enhanced="yes";
  }
  function applyThemeDefault() {
    const stored=localStorage.getItem("gt_theme");
    const dark=stored===null?true:stored==="dark";
    if(stored===null)localStorage.setItem("gt_theme","dark");
    document.body.classList.toggle("theme-dark",dark);
    document.body.classList.toggle("dark-mode",dark);
    const toggle=document.getElementById("theme-toggle");
    if(toggle)toggle.checked=dark;
    if(typeof window.setDashboardTheme!=="function")window.setDashboardTheme=function(value){document.body.classList.toggle("theme-dark",!!value);document.body.classList.toggle("dark-mode",!!value);localStorage.setItem("gt_theme",value?"dark":"light");};
  }
  const originalRender=window.render;
  if(typeof originalRender==="function") {
    window.render=function(){originalRender();const root=document.getElementById("tab-overview");if(root)root.dataset.enhanced="";renderOverviewExtras();};
  }
  const originalSet=window.setGradeTrackerData;
  if(typeof originalSet==="function") {
    window.setGradeTrackerData=function(data){originalSet(data);const root=document.getElementById("tab-overview");if(root)root.dataset.enhanced="";renderOverviewExtras();};
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",applyThemeDefault);
  else applyThemeDefault();
  window.addEventListener("load",function(){renderOverviewExtras();});
})();