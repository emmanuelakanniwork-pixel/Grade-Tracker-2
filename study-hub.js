(() => {
  let extras={events:[],sessions:[],goals:[],profile:{name:"",bio:"",avatar:"",accent:"#9185ef",banner:"",background:"#f2efff",achievements:[]},dark:false,notifications:false,classAverage:null};
  try{const saved=JSON.parse(localStorage.getItem("gt_extras")||"null");if(saved)extras=Object.assign(extras,saved);}catch(e){}
  let timer={seconds:1500,mode:"focus",running:false,id:null};
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dateNow=(d=new Date())=>{return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
  const dateLabel=d=>d?new Date(d+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):"";
  const oldSave=window.save;
  window.save=function(){oldSave();localStorage.setItem("gt_extras",JSON.stringify(extras));};
  const oldGet=window.getGradeTrackerData;
  window.getGradeTrackerData=function(){return Object.assign({},oldGet(),{extras:extras});};
  const oldSet=window.setGradeTrackerData;
  window.setGradeTrackerData=function(data){extras=data&&data.extras&&typeof data.extras==="object"?Object.assign({events:[],sessions:[],goals:[],profile:{name:"",bio:"",avatar:"",accent:"#9185ef",banner:"",background:"#f2efff",achievements:[]},dark:false,notifications:false,classAverage:null},data.extras):{events:[],sessions:[],goals:[],profile:{name:"",bio:"",avatar:"",accent:"#9185ef",banner:"",background:"#f2efff",achievements:[]},dark:false,notifications:false,classAverage:null};oldSet(data);const dark=localStorage.getItem("gt_theme")==="dark";document.body.classList.toggle("dark-mode",dark);document.body.classList.toggle("theme-dark",dark);hubRender();};
  document.body.classList.toggle("dark-mode",!!extras.dark);
  const oldRender=window.render;
  window.render=function(){oldRender();hubRender();};
  function subjectsOptions(){return (subjects||[]).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join("");}
  function average(list){if(!list.length)return null;const a=list.reduce((x,t)=>x+Number(t.score||0),0),b=list.reduce((x,t)=>x+Number(t.max||0),0);return b?Math.round(a/b*100):null;}
  function counted(){return (tests||[]).filter(t=>t.includeInAverage!==false);}
  function topicStats(){const m={};counted().forEach(t=>{const k=t.subject+"::"+String(t.topic).toLowerCase();if(!m[k])m[k]={subject:t.subject,topic:t.topic,total:0,max:0};m[k].total+=Number(t.score);m[k].max+=Number(t.max);});return Object.values(m).map(t=>Object.assign(t,{pct:t.max?Math.round(t.total/t.max*100):0}));}
  function hubRender(){
    const page=typeof activeTab==="string"?activeTab:"overview";
    if(page==="account"){try{renderAccount();}catch(e){console.error("Account page render failed:",e);}return;}
    const renderers={calendar:renderCalendar,planner:renderPlanner,goals:renderGoals,boundaries:renderBoundaries,tools:renderTools};
    const renderer=renderers[page];
    if(renderer){try{renderer();}catch(e){console.error("Study section render failed:",e);}}
  }
  window.editTestNote=function(id){const t=tests.find(x=>String(x.id)===String(id));if(!t)return;const note=prompt("Assessment notes:",t.notes||"");if(note===null)return;t.notes=note.trim().slice(0,240);window.save();window.render();};
  let calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);
  function calendarDraftDate(){
    try{
      const saved=JSON.parse(sessionStorage.getItem("gt_calendar_date_draft")||"null");
      if(saved&&saved.date&&Date.now()-saved.savedAt<5*60*1000)return saved.date;
      sessionStorage.removeItem("gt_calendar_date_draft");
    }catch(e){}
    return dateNow();
  }
  function rememberCalendarDate(value){
    try{sessionStorage.setItem("gt_calendar_date_draft",JSON.stringify({date:value,savedAt:Date.now()}));}catch(e){}
  }
  function eventTypes(){
    return ["Exam","Mock","A-Levels","GCSEs","T-Levels","University exam","BTEC","Cambridge Technicals","International Baccalaureate","Scottish Highers","Advanced Highers","National 5s","Functional Skills","Apprenticeship assessment","International equivalent","Homework","Coursework","Revision","Other"].concat(Array.isArray(extras.customEventTypes)?extras.customEventTypes:[]);
  }

  function datePickerHTML(value,events){
    const parts=String(value||"").split("-").map(Number);
    if(parts.length===3&&parts[0]>1900&&parts[1]>=1&&parts[1]<=12)calendarMonth=new Date(parts[0],parts[1]-1,1);
    return '<div class="gt-date-picker"><input type="hidden" id="hub-event-date" value="'+esc(value)+'"><button type="button" class="gt-date-trigger" id="hub-date-trigger" onclick="hubToggleDatePicker()"><span class="gt-date-trigger-icon">▦</span><span><small>EXAM DATE</small><strong>'+dateLabel(value)+'</strong></span><span>⌄</span></button><div class="gt-date-popover" id="hub-date-popover" hidden>'+calendarMonthHTML(events)+'</div></div>';
  }
  window.hubToggleDatePicker=function(){const pop=document.getElementById("hub-date-popover");if(pop)pop.hidden=!pop.hidden;};
  function calendarMonthHTML(events){
    const year=calendarMonth.getFullYear(),month=calendarMonth.getMonth();
    const first=new Date(year,month,1),offset=(first.getDay()+6)%7,days=new Date(year,month+1,0).getDate();
    const cells=[];
    for(let i=0;i<offset;i++)cells.push('<span class="gt-cal-day is-empty"></span>');
    for(let day=1;day<=days;day++){
      const date=year+"-"+String(month+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
      const hits=events.filter(e=>e.date===date);
      cells.push('<button type="button" class="gt-cal-day '+(date===dateNow()?'is-today ':'')+(hits.length?'has-events':'')+'" onclick="hubChooseCalendarDate(\''+date+'\')" title="'+esc(hits.map(e=>e.title).join(", "))+'"><span>'+day+'</span>'+(hits.length?'<span class="gt-cal-dots">'+hits.map(e=>'<i class="gt-cal-dot" style="background:'+(window.gtSubjectEventColour?window.gtSubjectEventColour(e):"#9185ef")+'"></i>').join("")+'</span>':'')+'</button>');
    }
    return '<div class="gt-calendar-widget"><div class="gt-calendar-head"><button type="button" class="btn btn-ghost btn-sm" onclick="hubCalendarMonth(-1)">‹</button><strong>'+calendarMonth.toLocaleDateString("en-GB",{month:"long",year:"numeric"})+'</strong><button type="button" class="btn btn-ghost btn-sm" onclick="hubCalendarMonth(1)">›</button></div><div class="gt-cal-weekdays">'+["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>'<span>'+x+'</span>').join("")+'</div><div class="gt-cal-grid">'+cells.join("")+'</div></div>';
  }
  window.hubCalendarMonth=function(delta){calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+delta,1);hubRender();};
  window.hubChooseCalendarDate=function(date){rememberCalendarDate(date);const input=document.getElementById("hub-event-date");if(input)input.value=date;hubRender();const next=document.getElementById("hub-event-date"),trigger=document.querySelector("#tab-calendar #hub-date-trigger strong");if(next)next.value=date;if(trigger)trigger.textContent=dateLabel(date);};
  function renderCalendar(){
    const el=document.getElementById("tab-calendar");if(!el)return;
    const events=extras.events.slice().sort((a,b)=>a.date.localeCompare(b.date));
    const types=eventTypes();
    if(extras.notifications&&"Notification"in window&&Notification.permission==="granted"){
      let seen=[];try{seen=JSON.parse(localStorage.getItem("gt_notified_events")||"[]");}catch(e){}
      events.filter(e=>e.date===dateNow()).forEach(e=>{const key=String(e.id)+"-"+dateNow();if(!seen.includes(key)){new Notification("Due today: "+e.title,{body:"You have a "+e.type+" scheduled for today."});seen.push(key);}});
      localStorage.setItem("gt_notified_events",JSON.stringify(seen));
    }
    const dateValue=calendarDraftDate();
    const list=events.length?events.map(e=>'<div class="study-row gt-event-row" style="--exam-colour:'+(window.gtSubjectEventColour?window.gtSubjectEventColour(e):"#9185ef")+'"><div><strong><i class="gt-exam-colour-dot"></i>'+esc(e.title)+'</strong><small>'+dateLabel(e.date)+' · '+esc(e.type)+(e.subject?' · '+esc((subjects.find(s=>String(s.id)===String(e.subject))||{}).name||"Subject"):"")+(e.topic?' · '+esc(e.topic):"")+'</small></div><div class="study-actions"><button class="btn btn-ghost btn-sm" onclick="hubEditEvent(\''+String(e.id)+'\')">Edit</button><button class="del-btn" onclick="hubDeleteEvent(\''+String(e.id)+'\')">Remove</button></div></div>').join(""):'<div class="chart-empty">No events yet. Add your next exam or deadline above.</div>';
    el.innerHTML='<div class="study-grid gt-calendar-page"><section class="study-card study-wide"><div class="study-title">Assessment calendar</div><div class="study-sub">Plan GCSEs, A-levels, mocks, university exams and your own assessment types. Select a date on the calendar to use it in the form.</div><div class="study-form"><div class="field"><label>Exam / event name</label><input id="hub-event-title" maxlength="90" placeholder="e.g. Physics mock exam"></div><div class="field"><label>Date</label>'+datePickerHTML(dateValue,events)+'</div><div class="field"><label>Subject</label><select id="hub-event-subject"><option value="">General</option>'+subjectsOptions()+'</select></div><div class="field"><label>Topic (optional)</label><input id="hub-event-topic" maxlength="70" placeholder="e.g. Mechanics"></div><div class="field"><label>Type</label><select id="hub-event-type" onchange="document.getElementById(\'hub-event-custom-type-wrap\').hidden=this.value!==\'__custom__\'">'+types.map(t=>'<option>'+esc(t)+'</option>').join("")+'<option value="__custom__">＋ Add my own type…</option></select></div><div class="field" id="hub-event-custom-type-wrap" hidden><label>Custom type</label><input id="hub-event-custom-type" maxlength="40" placeholder="e.g. STEP, IB, Scottish Highers"></div><button class="btn btn-primary" onclick="hubAddEvent()">Add to calendar</button></div><label class="include-toggle"><input type="checkbox" '+(extras.notifications?"checked":"")+' onchange="hubNotifications(this.checked)"> Enable browser reminders</label></section><section class="study-card"><div class="study-title">Calendar view</div><div class="study-sub">A live month view of all your scheduled assessments.</div>'+(window.gtCountdownMarkup?window.gtCountdownMarkup(events,"gt-calendar-countdown"):"")+calendarMonthHTML(events)+'</section><section class="study-card"><div class="study-title">Exam & assessment list</div><div class="study-sub">'+events.length+' scheduled event'+(events.length===1?'':'s')+' · select Edit to customise an entry.</div><div class="study-list">'+list+'</div></section></div>';
  }
    if(window.gtRefreshCountdowns)window.gtRefreshCountdowns();
  window.hubAddEvent=function(){
    const title=document.getElementById("hub-event-title").value.trim(),date=document.getElementById("hub-event-date").value,subject=document.getElementById("hub-event-subject").value,topic=document.getElementById("hub-event-topic").value.trim();
    const selected=document.getElementById("hub-event-type").value,custom=(document.getElementById("hub-event-custom-type")||{}).value||"",type=selected==="__custom__"?custom.trim():selected;
    if(!title||!date||!type){alert("Add an event name, date and type.");return;}
    if(selected==="__custom__"){extras.customEventTypes=Array.isArray(extras.customEventTypes)?extras.customEventTypes:[];if(!extras.customEventTypes.some(x=>x.toLowerCase()===type.toLowerCase()))extras.customEventTypes.push(type);}
    extras.events.push({id:Date.now(),title,date,type,subject,topic});rememberCalendarDate(date);window.save();hubRender();
  };
  window.hubEditEvent=function(id){
    const item=extras.events.find(e=>String(e.id)===String(id));if(!item)return;
    const title=prompt("Exam / event name:",item.title||"");if(title===null)return;
    const date=prompt("Date (YYYY-MM-DD):",item.date||dateNow());if(date===null)return;
    const dateParts=date.split("-").map(Number),parsedDate=dateParts.length===3?new Date(dateParts[0],dateParts[1]-1,dateParts[2],12):null;
    if(date.length!==10||!parsedDate||parsedDate.getFullYear()!==dateParts[0]||parsedDate.getMonth()+1!==dateParts[1]||parsedDate.getDate()!==dateParts[2]){alert("Enter a valid date in YYYY-MM-DD format.");return;}
    const type=prompt("Type (e.g. A-Levels, GCSEs, T-Levels, University exam, Mock):",item.type||"Exam");if(type===null)return;
    const currentSubject=(subjects.find(s=>String(s.id)===String(item.subject))||{}).name||"";
    const subjectName=prompt("Subject name (leave blank for general):",currentSubject);if(subjectName===null)return;
    const subject=subjects.find(s=>s.name.trim().toLowerCase()===subjectName.trim().toLowerCase())?.id||"";
    if(subjectName.trim()&&!subject){alert("That subject was not found. The event has not been changed.");return;}
    const topic=prompt("Topic (optional):",item.topic||"");if(topic===null)return;
    const finalType=type.trim()||item.type;
    extras.customEventTypes=Array.isArray(extras.customEventTypes)?extras.customEventTypes:[];
    if(!eventTypes().some(x=>x.toLowerCase()===finalType.toLowerCase()))extras.customEventTypes.push(finalType);
    Object.assign(item,{title:title.trim()||item.title,date,type:finalType,subject,topic:topic.trim()});rememberCalendarDate(date);window.save();hubRender();
  };
  window.hubNotifications=async function(on){if(on&&"Notification"in window){const p=await Notification.requestPermission();extras.notifications=p==="granted";if(!extras.notifications)alert("Notifications were not enabled. The calendar will still work without them.");}else extras.notifications=false;window.save();hubRender();};
  function revisionStreak(){const days=[...new Set(extras.sessions.filter(x=>x.done).map(x=>x.date))].sort();if(!days.length)return 0;let n=1;for(let i=days.length-1;i>0;i--){const d1=new Date(days[i]+"T12:00:00"),d0=new Date(days[i-1]+"T12:00:00");if((d1-d0)/86400000===1)n++;else break;}return n;}
  function renderPlanner(){
    const el=document.getElementById("tab-planner");if(!el)return;
    const examSubjects=extras.events.filter(e=>(e.type==="Exam"||e.type==="Mock")&&e.subject&&e.date>=dateNow()&&e.date<=dateNow(new Date(Date.now()+21*86400000))).map(e=>e.subject);const weak=topicStats().sort((a,b)=>(a.pct-(examSubjects.includes(a.subject)?100:0))-(b.pct-(examSubjects.includes(b.subject)?100:0))).slice(0,6),sessions=extras.sessions.slice().sort((a,b)=>a.date.localeCompare(b.date));
    el.innerHTML='<div class="study-grid"><section class="study-card study-wide"><div class="study-title">Smart revision planner</div><div class="study-sub">Your weakest tracked topics appear first. Use them to prioritise revision, then add sessions to your own plan.</div><div class="study-list">'+(weak.length?weak.map((t,i)=>'<div class="study-row"><div><strong>'+(i+1)+'. '+esc(t.topic)+'</strong><small>'+esc((subjects.find(s=>s.id===t.subject)||{}).name||"Subject")+' · '+t.pct+'% average</small></div><span class="study-chip">'+(t.pct<50?"High priority":t.pct<70?"Develop":"Maintain")+'</span></div>').join(""):'<div class="chart-empty">Log topic results to generate personalised revision priorities.</div>')+'</div><div class="study-form"><div class="field"><label>Subject</label><select id="hub-session-subject">'+subjectsOptions()+'</select></div><div class="field"><label>Topic / task</label><input id="hub-session-topic" placeholder="e.g. Electricity exam questions"></div><div class="field"><label>Date</label><input id="hub-session-date" type="date" value="'+dateNow()+'"></div><div class="field"><label>Minutes</label><input id="hub-session-mins" type="number" min="10" max="240" value="45"></div><button class="btn btn-primary" onclick="hubAddSession()">Add session</button><button class="btn btn-ghost" onclick="hubGenerateWeek()">Generate 5-session week</button></div></section><section class="study-card study-wide"><div class="study-title">Your revision sessions</div><div class="study-list">'+(sessions.length?sessions.map(s=>'<div class="study-row"><div><strong>'+esc(s.topic)+'</strong><small>'+esc((subjects.find(x=>x.id===s.subject)||{}).name||"Subject")+' · '+dateLabel(s.date)+' · '+s.minutes+' min</small></div><div class="study-actions"><span class="study-chip">'+(s.done?"Completed":"Planned")+'</span><button class="btn btn-ghost btn-sm" onclick="hubToggleSession('+s.id+')">'+(s.done?"Undo":"Done")+'</button><button class="del-btn" onclick="hubDeleteSession('+s.id+')">×</button></div></div>').join(""):'<div class="chart-empty">No sessions planned yet.</div>')+'</div></section></div>';
  }
  window.hubAddSession=function(){const topic=document.getElementById("hub-session-topic").value.trim(),date=document.getElementById("hub-session-date").value,minutes=Number(document.getElementById("hub-session-mins").value);if(!topic||!date||minutes<10||minutes>240){alert("Enter a task, date and duration between 10 and 240 minutes.");return;}extras.sessions.push({id:Date.now(),subject:document.getElementById("hub-session-subject").value,topic,date,minutes,done:false});window.save();hubRender();};
  window.hubGenerateWeek=function(){const ranked=topicStats().sort((a,b)=>{const exam=extras.events.filter(e=>(e.type==="Exam"||e.type==="Mock")&&e.subject&&e.date>=dateNow()&&e.date<=new Date(Date.now()+21*86400000).toISOString().slice(0,10)).map(e=>e.subject);return (a.pct-(exam.includes(a.subject)?100:0))-(b.pct-(exam.includes(b.subject)?100:0));}).slice(0,5);if(!ranked.length){alert("Log some topic results first so the planner can prioritise your revision.");return;}let d=new Date();d.setDate(d.getDate()+1);ranked.forEach((t,i)=>{while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()+1);const date=dateNow(d);extras.sessions.push({id:Date.now()+i,subject:t.subject,topic:"Revise "+t.topic,date,minutes:45,done:false});d.setDate(d.getDate()+1);});window.save();hubRender();};
  window.hubToggleSession=function(id){const s=extras.sessions.find(x=>x.id===id);if(s)s.done=!s.done;window.save();hubRender();};
  window.hubDeleteSession=function(id){const item=extras.sessions.find(x=>String(x.id)===String(id));if(!item)return;window.showConfirmDialog({title:"Delete this revision session?",message:'“'+item.topic+'” will be removed from your revision plan.',confirmText:"Delete session",onConfirm:function(){extras.sessions=extras.sessions.filter(x=>String(x.id)!==String(id));window.save();hubRender();}});};
  function achievements(){const n=counted().length,topics=topicStats().length,done=extras.sessions.filter(s=>s.done).length;const a=[["First result",n>=1,"Log your first assessment"],["10 assessments",n>=10,"Log ten assessments"],["Topic explorer",topics>=5,"Track five topics"],["Revision starter",done>=1,"Complete a revision session"],["Revision rhythm",done>=10,"Complete ten sessions"]];return a.map(x=>'<span class="study-chip" style="opacity:'+(x[1]?1:.4)+'">'+(x[1]?"★ ":"○ ")+esc(x[0])+'</span><small style="display:block;color:var(--muted);margin:.2rem 0 .5rem">'+x[2]+'</small>').join("");}
  function renderGoals(){
    const el=document.getElementById("tab-goals");if(!el)return;
    const goals=extras.goals;
    el.innerHTML='<div class="study-grid"><section class="study-card"><div class="study-title">Academic goals</div><div class="study-sub">Set subject targets and track them against your included assessment results.</div><div class="study-form"><div class="field"><label>Goal</label><input id="hub-goal-title" placeholder="e.g. Reach an A in Physics"></div><div class="field"><label>Subject</label><select id="hub-goal-subject">'+subjectsOptions()+'</select></div><div class="field"><label>Target average (%)</label><input id="hub-goal-target" type="number" min="1" max="100" value="80"></div><div class="field"><label>Target date (optional)</label><input id="hub-goal-date" type="date"></div><button class="btn btn-primary" onclick="hubAddGoal()">Set goal</button></div><div class="study-form"><div class="field"><label>Student display name (optional)</label><input id="hub-profile-name" maxlength="40" value="'+esc(extras.profile.name||"")+'" placeholder="Your name"></div><button class="btn btn-ghost" onclick="hubSaveProfile()">Save profile</button><button class="btn btn-ghost" onclick="hubDarkMode()">Toggle dark mode</button></div></section><section class="study-card"><div class="study-title">Achievements</div><div class="study-sub">Private milestones based on your activity.</div>'+achievements()+'</section><section class="study-card study-wide"><div class="study-title">Your goals</div><div class="study-list">'+(goals.length?goals.map(g=>{const av=average(counted().filter(t=>t.subject===g.subject)),p=av===null?0:Math.min(100,Math.round(av/g.target*100));const deadline=g.date?" · "+(g.date>=dateNow()?Math.ceil((new Date(g.date+"T12:00:00")-new Date(dateNow()+"T12:00:00"))/86400000)+" days left":"deadline passed"):"";return '<div class="study-row"><div style="flex:1"><strong>'+esc(g.title)+'</strong><small>'+esc((subjects.find(s=>s.id===g.subject)||{}).name||"Subject")+' · target '+g.target+'% · current '+(av===null?"No results":av+"%")+deadline+'</small><div class="progress-track"><span style="width:'+p+'%"></span></div></div><button class="del-btn" onclick="hubDeleteGoal('+g.id+')">Remove</button></div>';}).join(""):'<div class="chart-empty">No goals yet. Set a target above.</div>')+'</div></section><section class="study-card study-wide"><div class="study-title">Reports & data exports</div><div class="study-sub">Create a printable student/parent/teacher report or export your records. Reports are generated locally and are not shared automatically.</div><div class="study-actions"><button class="btn btn-primary" onclick="hubPrintReport()">Print / Save as PDF</button><button class="btn btn-ghost" onclick="hubCSV()">Export assessments CSV</button><button class="btn btn-ghost" onclick="hubJSON()">Export full backup</button><button class="btn btn-ghost" onclick="hubCopyTransfer()">Copy transfer code</button><button class="btn btn-ghost" onclick="hubICS()">Export calendar</button></div><div class="study-sub" style="margin-top:1rem">Move all your assessment records from Grade Tracker 1 or another account. On the old tracker, copy its transfer code; paste it here. Existing Grade Tracker 2 records will be kept and matching tests will not be duplicated.</div><textarea id="hub-transfer-input" rows="5" placeholder="Paste your Grade Tracker 1 transfer code here..." style="width:100%;box-sizing:border-box;padding:.8rem;border:1px solid var(--border);border-radius:8px;background:var(--surface2);color:var(--text);font: .78rem monospace"></textarea><div class="study-actions" style="margin-top:.6rem"><button class="btn btn-primary" onclick="hubImportTransfer()">Import and merge records</button></div><div id="hub-transfer-status" class="study-sub" aria-live="polite"></div><p class="study-sub" style="margin-top:1rem">Private class comparison (optional): enter a class average. It stays in your account; no student leaderboard is published.</p><div class="study-form"><div class="field"><label>Class average (%)</label><input id="hub-class-average" type="number" min="0" max="100" value="'+(extras.classAverage==null?"":extras.classAverage)+'"></div><button class="btn btn-ghost" onclick="hubClassCompare()">Compare privately</button><span>'+(extras.classAverage==null?"":("Your overall average: "+(average(counted())??"—")+"% · Class: "+extras.classAverage+"%"))+'</span></div></section></div>';
  }
  window.hubAddGoal=function(){const title=document.getElementById("hub-goal-title").value.trim(),subject=document.getElementById("hub-goal-subject").value,target=Number(document.getElementById("hub-goal-target").value),date=document.getElementById("hub-goal-date").value;if(!title||!subject||target<1||target>100){alert("Enter a goal and a target between 1 and 100%.");return;}extras.goals.push({id:Date.now(),title,subject,target,date:date||""});window.save();hubRender();};
  window.hubDeleteGoal=function(id){const item=extras.goals.find(g=>String(g.id)===String(id));if(!item)return;window.showConfirmDialog({title:"Delete this goal?",message:'“'+item.title+'” will be removed from your academic goals.',confirmText:"Delete goal",onConfirm:function(){extras.goals=extras.goals.filter(g=>String(g.id)!==String(id));window.save();hubRender();}});};
  

function renderAccount(){
 const el=document.getElementById("tab-account");if(!el)return;
 const p=extras.profile||(extras.profile={name:"",bio:"",avatar:"",accent:"#9185ef",banner:"",background:"#f2efff",achievements:[]});
 p.achievements=Array.isArray(p.achievements)?p.achievements:[];
 const previous=(id,fallback)=>{const n=el.querySelector("#"+id);return n?n.value:fallback;};
 const name=previous("gt-profile-name",p.name||""),bio=previous("gt-profile-bio",p.bio||"");
 const accent=previous("gt-profile-accent",p.accent||"#9185ef"),background=previous("gt-profile-background",p.background||"#f2efff");
 const initials=(String(name||"").trim().split(/\s+/).map(x=>x[0]).join("").slice(0,2)||"GT").toUpperCase();
 const photo=p.avatar?'<img src="'+esc(p.avatar)+'" alt="Your profile picture">':esc(initials);
 const email=(document.getElementById("account-label")?.textContent||"").trim();
 const safeAccent=/^#[0-9a-f]{6}$/i.test(accent)?accent:"#9185ef",safeBackground=/^#[0-9a-f]{6}$/i.test(background)?background:"#f2efff";
 const bannerStyle=p.banner?'background-image:linear-gradient(90deg,rgba(12,12,22,.34),rgba(12,12,22,.08)),url(&quot;'+esc(p.banner)+'&quot;)':'';
 const cards=p.achievements.length?p.achievements.map((a,i)=>'<article class="profile-achievement"><div class="profile-achievement-icon">'+esc(a.icon||"✦")+'</div><div class="profile-achievement-copy"><strong>'+esc(a.title)+'</strong><p>'+esc(a.description||"")+'</p></div><button class="profile-achievement-remove" type="button" aria-label="Remove achievement" onclick="gtRemoveAchievement('+i+')">×</button></article>').join(""):'<div class="profile-achievement-empty"><span>✧</span><strong>Your milestones will live here</strong><p>Add awards, personal bests, completed projects or academic milestones.</p></div>';
 el.innerHTML='<div class="account-page account-page-wide"><section class="account-profile-card account-hero-card" style="--profile-accent:'+safeAccent+';--profile-background:'+safeBackground+'"><div class="account-cover" style="'+bannerStyle+'"><div class="account-cover-label">YOUR ACADEMIC PROFILE</div><div class="account-cover-actions"><label class="account-cover-upload" for="gt-profile-banner-file">↥ Change cover</label><button class="account-cover-remove" type="button" onclick="gtRemoveProfileBanner()">Remove</button></div><input id="gt-profile-banner-file" type="file" accept="image/*" hidden onchange="gtProfileBannerChanged(this)"></div><div class="account-identity"><div class="profile-photo account-hero-avatar" id="gt-profile-preview">'+photo+'</div><div class="account-identity-copy"><div class="account-display-name">'+esc(name||"Your name")+'</div><div class="account-bio-preview">'+esc(bio||"Your academic journey, all in one place.")+'</div></div><span class="account-profile-badge">PERSONAL PROFILE</span></div><div class="account-editor"><div class="account-section-heading"><div><span class="account-section-kicker">MAKE IT YOURS</span><h3>Personalise your profile</h3></div><span class="account-section-note">Changes save to your account</span></div><div class="profile-photo-row"><div class="profile-photo" style="--profile-accent:'+safeAccent+'">'+photo+'</div><div><strong>Profile picture</strong><p class="account-help">Choose a photo or avatar. It is resized before saving.</p><div class="profile-photo-actions"><label class="btn btn-ghost btn-sm" for="gt-profile-file" style="cursor:pointer">Choose picture</label><input id="gt-profile-file" type="file" accept="image/*" hidden onchange="gtProfileImageChanged(this)"><button class="btn btn-ghost btn-sm" type="button" onclick="gtRemoveProfileImage()">Remove</button></div></div></div><div class="profile-form-grid"><div class="field"><label for="gt-profile-name">Display name</label><input id="gt-profile-name" maxlength="40" value="'+esc(name)+'" placeholder="What should we call you?"></div><div class="field"><label for="gt-profile-accent">Accent colour</label><input id="gt-profile-accent" type="color" value="'+safeAccent+'" onchange="gtPreviewProfileAccent(this.value)"></div><div class="field field-full"><label for="gt-profile-bio">Short biography</label><textarea id="gt-profile-bio" maxlength="180" placeholder="A little about your studies, interests or goals...">'+esc(bio)+'</textarea><p class="account-help">Up to 180 characters.</p></div><div class="field"><label for="gt-profile-background">Profile background</label><input id="gt-profile-background" type="color" value="'+safeBackground+'" onchange="gtPreviewProfileBackground(this.value)"></div><div class="field"><label>Cover image</label><p class="account-help">Use the Change cover control above to upload a wide banner image.</p></div></div><div class="profile-save-row"><button class="btn btn-primary" type="button" onclick="gtSaveAccountProfile()">Save profile</button></div><p class="account-help" id="gt-profile-status" role="status" aria-live="polite" style="margin-top:.7rem"></p></div></section><section class="account-side-card account-achievements-card"><div class="account-section-heading"><div><span class="account-section-kicker">THE HIGHLIGHTS</span><h3>Achievement showcase</h3><p class="account-help">Celebrate the milestones you want to remember.</p></div><span class="achievement-count">'+p.achievements.length+'</span></div><div class="profile-achievement-list">'+cards+'</div><div class="achievement-add-form"><div class="field"><label for="gt-achievement-title">Achievement title</label><input id="gt-achievement-title" maxlength="55" placeholder="e.g. Physics Olympiad — Bronze"></div><div class="field"><label for="gt-achievement-description">Details (optional)</label><input id="gt-achievement-description" maxlength="110" placeholder="A short description or date"></div><div class="field achievement-icon-field"><label for="gt-achievement-icon">Symbol</label><select id="gt-achievement-icon"><option value="✦">✦ Star</option><option value="🏆">🏆 Trophy</option><option value="🎓">🎓 Graduation</option><option value="⚙">⚙ Project</option><option value="🚀">🚀 Milestone</option><option value="📚">📚 Learning</option></select></div><button class="btn btn-primary" type="button" onclick="gtAddAchievement()">Add achievement</button></div></section><aside class="account-side-card account-overview-card"><span class="account-section-kicker">ACCOUNT</span><h3 class="profile-side-card-title">Account overview</h3><div class="profile-side-stat"><span>Signed in as</span><strong>'+esc(email||"Your account")+'</strong></div><div class="profile-side-stat"><span>Profile status</span><strong>'+(p.name?"Personalised":"Ready to personalise")+'</strong></div><div class="profile-side-stat"><span>Achievements</span><strong>'+p.achievements.length+'</strong></div><p class="account-help account-privacy-note">Your profile is private to your Grade Tracker account. It is not a public social profile.</p></aside></div>';
}
window.renderGTAccount=renderAccount;
window.gtPreviewProfileAccent=function(value){const card=document.querySelector(".account-hero-card");if(card)card.style.setProperty("--profile-accent",value);};
window.gtPreviewProfileBackground=function(value){const card=document.querySelector(".account-hero-card");if(card)card.style.setProperty("--profile-background",value);};
window.gtProfileBannerChanged=function(input){
 const file=input.files&&input.files[0];if(!file)return;const status=document.getElementById("gt-profile-status");
 if(!file.type||!file.type.startsWith("image/")){if(status)status.textContent="Please choose an image file.";input.value="";return;}
 if(file.size>10*1024*1024){if(status)status.textContent="Please choose a banner image smaller than 10 MB.";input.value="";return;}
 const reader=new FileReader();reader.onload=function(){const img=new Image();img.onload=function(){
  const canvas=document.createElement("canvas"),scale=Math.min(1,1440/img.width,520/img.height);canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
  extras.profile.banner=canvas.toDataURL("image/jpeg",.76);renderAccount();const msg=document.getElementById("gt-profile-status");if(msg)msg.textContent="Cover image ready. Select Save profile to sync it.";
 };img.onerror=function(){if(status)status.textContent="That image could not be opened.";};img.src=reader.result;};reader.onerror=function(){if(status)status.textContent="Could not read that image.";};reader.readAsDataURL(file);
};
window.gtProfileImageChanged=function(input){
 const file=input.files&&input.files[0];if(!file)return;const status=document.getElementById("gt-profile-status");
 if(!file.type||!file.type.startsWith("image/")){if(status)status.textContent="Please choose an image file.";input.value="";return;}
 if(file.size>8*1024*1024){if(status)status.textContent="Please choose a profile image smaller than 8 MB.";input.value="";return;}
 const reader=new FileReader();reader.onload=function(){const img=new Image();img.onload=function(){
  const canvas=document.createElement("canvas"),scale=Math.min(1,420/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
  extras.profile.avatar=canvas.toDataURL("image/jpeg",.78);renderAccount();const msg=document.getElementById("gt-profile-status");if(msg)msg.textContent="Picture ready. Select Save profile to sync it.";
 };img.onerror=function(){if(status)status.textContent="That image could not be opened.";};img.src=reader.result;};reader.onerror=function(){if(status)status.textContent="Could not read that image.";};reader.readAsDataURL(file);
};
window.gtRemoveProfileImage=function(){extras.profile.avatar="";renderAccount();const msg=document.getElementById("gt-profile-status");if(msg)msg.textContent="Picture removed. Select Save profile to sync the update.";};
window.gtRemoveProfileBanner=function(){extras.profile.banner="";renderAccount();const msg=document.getElementById("gt-profile-status");if(msg)msg.textContent="Cover removed. Select Save profile to sync the update.";};
window.gtSaveAccountProfile=function(){
 const name=document.getElementById("gt-profile-name")?.value.trim()||"",bio=document.getElementById("gt-profile-bio")?.value.trim()||"",accent=document.getElementById("gt-profile-accent")?.value||"#9185ef",background=document.getElementById("gt-profile-background")?.value||"#f2efff";
 extras.profile=Object.assign({},extras.profile,{name:name.slice(0,40),bio:bio.slice(0,180),accent,background});
 window.save();renderAccount();const msg=document.getElementById("gt-profile-status");if(msg)msg.textContent="Profile saved. Your changes will sync to your account.";if(window.syncAccountSidebar)window.syncAccountSidebar();
};
window.gtAddAchievement=function(){
 const title=document.getElementById("gt-achievement-title")?.value.trim()||"",description=document.getElementById("gt-achievement-description")?.value.trim()||"",icon=document.getElementById("gt-achievement-icon")?.value||"✦";
 if(!title){const field=document.getElementById("gt-achievement-title");if(field){field.focus();field.setCustomValidity("Add an achievement title.");field.reportValidity();}return;}
 extras.profile.achievements=Array.isArray(extras.profile.achievements)?extras.profile.achievements:[];extras.profile.achievements.push({title:title.slice(0,55),description:description.slice(0,110),icon});window.save();renderAccount();
};
window.gtRemoveAchievement=function(index){
 const item=extras.profile.achievements[index];if(!item)return;
 window.showConfirmDialog({title:"Remove this achievement?",message:"“"+item.title+"” will be removed from your profile showcase.",confirmText:"Remove",onConfirm:function(){extras.profile.achievements.splice(index,1);window.save();renderAccount();}});
};
window.getGTProfile=function(){return Object.assign({name:"",bio:"",avatar:"",accent:"#9185ef",banner:"",background:"#f2efff",achievements:[]},extras.profile||{});};
window.gtPreviewProfileAccent=function(value){const preview=document.getElementById("gt-profile-preview");if(preview)preview.style.setProperty("--profile-accent",value);};
window.gtProfileImageChanged=function(input){
 const file=input.files&&input.files[0];if(!file)return;
 const status=document.getElementById("gt-profile-status");
 if(!file.type||!file.type.startsWith("image/")){if(status)status.textContent="Please choose an image file.";input.value="";return;}
 if(file.size>8*1024*1024){if(status)status.textContent="Please choose an image smaller than 8 MB.";input.value="";return;}
 const reader=new FileReader();
 reader.onload=function(){
  const img=new Image();
  img.onload=function(){
   const canvas=document.createElement("canvas"),max=420,scale=Math.min(1,max/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
   extras.profile.avatar=canvas.toDataURL("image/jpeg",.78);
   renderAccount();
   const msg=document.getElementById("gt-profile-status");if(msg)msg.textContent="Picture ready. Select Save changes to sync it to your account.";
  };
  img.onerror=function(){if(status)status.textContent="That image could not be opened. Try another file.";};
  img.src=reader.result;
 };
 reader.onerror=function(){if(status)status.textContent="Could not read that image. Please try again.";};
 reader.readAsDataURL(file);
};
window.gtRemoveProfileImage=function(){extras.profile.avatar="";renderAccount();const msg=document.getElementById("gt-profile-status");if(msg)msg.textContent="Picture removed. Select Save changes to sync the update.";};
window.gtSaveAccountProfile=function(){
 const name=document.getElementById("gt-profile-name")?.value.trim()||"";
 const bio=document.getElementById("gt-profile-bio")?.value.trim()||"";
 const accent=document.getElementById("gt-profile-accent")?.value||"#9185ef";
 extras.profile=Object.assign({},extras.profile,{name:name.slice(0,40),bio:bio.slice(0,180),accent:accent});
 window.save();
 const msg=document.getElementById("gt-profile-status");if(msg)msg.textContent="Profile saved. Your changes will sync to your account.";
 if(window.syncAccountSidebar)window.syncAccountSidebar();
};
window.getGTProfile=function(){return Object.assign({name:"",bio:"",avatar:"",accent:"#9185ef"},extras.profile||{});};

window.hubSaveProfile=function(){extras.profile.name=document.getElementById("hub-profile-name").value.trim();window.save();alert("Profile saved.");};
  window.hubDarkMode=function(){extras.dark=!extras.dark;document.body.classList.toggle("dark-mode",extras.dark);document.body.classList.toggle("theme-dark",extras.dark);localStorage.setItem("gt_theme",extras.dark?"dark":"light");window.save();hubRender();};
  window.hubClassCompare=function(){const n=Number(document.getElementById("hub-class-average").value);if(!Number.isFinite(n)||n<0||n>100){alert("Enter a percentage from 0 to 100.");return;}extras.classAverage=n;window.save();hubRender();};
  function download(name,type,data){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
  window.hubCSV=function(){const rows=[["Date","Subject","Topic","Type","Score","Maximum","Percentage","Included","Notes"],...(tests||[]).map(t=>[t.date,(subjects.find(s=>s.id===t.subject)||{}).name||"",t.topic,t.type||"Assessment",t.score,t.max,Math.round(t.score/t.max*100),t.includeInAverage===false?"No":"Yes",t.notes||""])];download("grade-tracker-assessments.csv","text/csv;charset=utf-8",rows.map(r=>r.map(v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"').join(",")).join("\r\n"));};
  window.hubJSON=function(){download("grade-tracker-backup.json","application/json",JSON.stringify(window.getGradeTrackerData(),null,2));};
  function transferPayload(){
    return {format:"grade-tracker-transfer",version:1,exportedAt:new Date().toISOString(),source:"Grade Tracker",data:window.getGradeTrackerData()};
  }
  window.hubCopyTransfer=async function(){
    const code=JSON.stringify(transferPayload());
    try{await navigator.clipboard.writeText(code);alert("Transfer code copied. Open Grade Tracker 1 and paste it into its transfer box, or keep it ready for Grade Tracker 2.");}
    catch(e){const area=document.createElement("textarea");area.value=code;document.body.appendChild(area);area.select();const ok=document.execCommand("copy");area.remove();if(ok)alert("Transfer code copied.");else{const box=document.getElementById("hub-transfer-input");box.value=code;box.focus();box.select();alert("Copy the selected transfer code manually.");}}
  };
  window.hubImportTransfer=function(){
    const status=document.getElementById("hub-transfer-status");
    try{
      const raw=document.getElementById("hub-transfer-input").value.trim();
      if(!raw)throw new Error("Paste the transfer code first.");
      let parsed=JSON.parse(raw);
      const incoming=parsed&&parsed.data&&parsed.format==="grade-tracker-transfer"?parsed.data:(parsed&&parsed.data&&Array.isArray(parsed.data.tests)?parsed.data:parsed);
      if(!incoming||!Array.isArray(incoming.tests)||!Array.isArray(incoming.subjects))throw new Error("This does not look like a Grade Tracker export. Copy the complete transfer code, including the opening and closing braces.");
      const map={};
      let addedSubjects=0,addedTests=0,skippedTests=0;
      incoming.subjects.forEach((source,index)=>{
        if(!source||!source.name)return;
        let target=subjects.find(x=>String(x.name).trim().toLowerCase()===String(source.name).trim().toLowerCase());
        if(!target){
          let id=String(source.id||("imported-"+Date.now()+"-"+index));
          while(subjects.some(x=>String(x.id)===id))id+="-copy";
          target={...source,id};subjects.push(target);addedSubjects++;
        }
        map[String(source.id)]=target.id;
      });
      const fingerprint=t=>[t.subject,String(t.date||""),String(t.topic||t.title||""),Number(t.score),Number(t.max)].join("|").toLowerCase();
      const existing=new Set(tests.map(fingerprint));
      incoming.tests.forEach((source,index)=>{
        if(!source||!Number.isFinite(Number(source.score))||!Number.isFinite(Number(source.max))||Number(source.max)<=0){skippedTests++;return;}
        const subject=map[String(source.subject)]||subjects.find(x=>String(x.name).toLowerCase()===String(source.subjectName||"").toLowerCase())?.id;
        if(!subject){skippedTests++;return;}
        const item={...source,id:Date.now()+index+Math.floor(Math.random()*100000),subject};
        const key=fingerprint(item);
        if(existing.has(key)){skippedTests++;return;}
        tests.push(item);existing.add(key);addedTests++;
      });
      if(incoming.topicMeta&&typeof incoming.topicMeta==="object")topicMeta=Object.assign({},incoming.topicMeta,topicMeta);
      if(incoming.extras&&typeof incoming.extras==="object"){
        ["events","sessions","goals"].forEach(k=>{
          if(Array.isArray(incoming.extras[k]))incoming.extras[k].forEach(x=>{const target=extras[k];if(!target.some(y=>String(y.title||y.topic||"")===String(x.title||x.topic||"")&&String(y.date||"")===String(x.date||"")))target.push({...x,id:Date.now()+Math.floor(Math.random()*100000)});});
        });
        if(incoming.extras.profile&&!extras.profile.name)extras.profile=incoming.extras.profile;
      }
      save();
      window.render();
      document.getElementById("hub-transfer-input").value="";
      document.getElementById("hub-transfer-status").textContent="Import complete: "+addedTests+" tests and "+addedSubjects+" subjects added. "+skippedTests+" duplicate or invalid tests skipped. Your existing records were kept.";
    }catch(e){status.textContent=e.message||"Could not import this transfer code.";}
  };
  window.hubICS=function(){const ev=extras.events.map(e=>"BEGIN:VEVENT\r\nUID:"+e.id+"@gradetracker\r\nDTSTART;VALUE=DATE:"+e.date.replace(/-/g,"")+"\r\nSUMMARY:"+e.title.replace(/[\\;,]/g,"\\$&")+"\r\nEND:VEVENT");download("grade-tracker-calendar.ics","text/calendar",["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Grade Tracker 2//EN",...ev,"END:VCALENDAR"].join("\r\n"));};
  window.hubPrintReport=function(){const name=extras.profile.name||"Student",rows=subjects.map(s=>{const a=average(counted().filter(t=>t.subject===s.id));return "<tr><td>"+esc(s.name)+"</td><td>"+(a===null?"—":a+"%")+"</td><td>"+(a===null?"—":grade(a))+"</td></tr>";}).join(""),weak=topicStats().sort((a,b)=>a.pct-b.pct).slice(0,12).map(t=>"<li>"+esc((subjects.find(s=>s.id===t.subject)||{}).name||"")+" — "+esc(t.topic)+": "+t.pct+"%</li>").join("");const w=window.open("","_blank");if(!w){alert("Allow pop-ups to create the report.");return;}w.document.write("<!doctype html><html><head><title>Grade Tracker report</title><style>body{font:14px Arial;max-width:850px;margin:40px auto;color:#222}h1,h2{font-family:Georgia}table{width:100%;border-collapse:collapse}td,th{padding:9px;border-bottom:1px solid #ddd;text-align:left}</style></head><body><h1>Academic progress report</h1><p>"+esc(name)+" · "+new Date().toLocaleDateString("en-GB")+"</p><h2>Subject overview</h2><table><tr><th>Subject</th><th>Average</th><th>Indicative grade</th></tr>"+rows+"</table><h2>Revision priorities</h2><ul>"+weak+"</ul><p>Indicative tracker grades are not official exam-board grades. Check the official grade boundaries.</p><script>window.onload=function(){window.print()}<\/script></body></html>");w.document.close();};
  function renderBoundaries(){
    const el=document.getElementById("tab-boundaries");if(!el)return;
    const boards={"AQA":["https://www.aqa.org.uk/exams-administration/results-days/grade-boundaries","Subject-level raw-mark tables and downloadable files."],"Pearson Edexcel":["https://qualifications.pearson.com/en/support/support-topics/results-certification/grade-boundaries.html","GCSE and GCE/A-level raw-mark tables and component information."],"OCR":["https://www.ocr.org.uk/administration/grade-boundaries/","GCSE and A-level qualification boundaries; component boundaries are notional."],"WJEC / Eduqas":["https://www.wjec.co.uk/home/administration/results-grade-boundaries-and-prs/grade-boundaries/","GCSE and A-level grade-point documents; some specifications use UMS."],"CCEA":["https://ccea.org.uk/assessment","GCSE and GCE subject information and published boundary documents."]};
    const subjects=["Art and Design","Biology","Business","Chemistry","Computer Science","Design and Technology","Drama","Economics","English Language","English Literature","French","Further Mathematics","Geography","German","History","Mathematics","Music","Physics","Psychology","Religious Studies","Sociology","Spanish","Statistics"];
    el.innerHTML='<div class="study-grid"><section class="study-card study-wide"><div class="study-title">GCSE & A-level grade boundaries</div><div class="study-sub">Choose your qualification, exam board and subject, then open the official source for the correct exam series. Boards publish the maximum raw mark and minimum mark for each grade where applicable.</div><div class="study-form"><div class="field"><label>Qualification</label><select id="hub-level"><option>GCSE</option><option>A-level</option></select></div><div class="field"><label>Exam board</label><select id="hub-board">'+Object.keys(boards).map(b=>'<option>'+b+'</option>').join("")+'</select></div><div class="field"><label>Subject</label><select id="hub-boundary-subject">'+subjects.map(s=>'<option>'+s+'</option>').join("")+'</select></div></div><div id="hub-boundary-link"></div></section><section class="study-card study-wide"><div class="study-title">Official exam-board directories</div><div class="study-list">'+Object.keys(boards).map(b=>'<div class="study-row"><div><strong>'+b+'</strong><small>'+boards[b][1]+'</small></div><a class="study-link" href="'+boards[b][0]+'" target="_blank" rel="noopener">Official boundaries ↗</a></div>').join("")+'</div></section><section class="study-card study-wide"><div class="study-title">Important when checking marks</div><p class="study-sub">Use the whole-qualification subject total, not an individual paper&#39;s notional component boundary. Check the specification code and tier (where relevant). GCSEs usually use 9–1; A-levels usually use A*–E. CCEA and some WJEC specifications may use UMS or different grade scales. Raw-mark boundaries change by exam series, so never assume last year&#39;s mark is guaranteed to give the same grade this year.</p></section></div>';
    const update=()=>{const b=document.getElementById("hub-board").value,l=document.getElementById("hub-level").value,s=document.getElementById("hub-boundary-subject").value;document.getElementById("hub-boundary-link").innerHTML='<div class="study-card" style="background:var(--surface2);box-shadow:none"><strong>'+esc(l)+' · '+esc(s)+' · '+esc(b)+'</strong><p class="study-sub" style="margin:.5rem 0">Open the board&#39;s official archive and select '+esc(l)+' → '+esc(s)+' → your exam series. Confirm the subject specification code on your exam entry statement before using the raw-mark table.</p><a class="btn btn-primary" style="display:inline-block;text-decoration:none" href="'+boards[b][0]+'" target="_blank" rel="noopener">Find '+esc(s)+' boundaries ↗</a></div>';};
    ["hub-level","hub-board","hub-boundary-subject"].forEach(id=>document.getElementById(id).addEventListener("change",update));update();
  }
  function advice(){const topics=topicStats().sort((a,b)=>a.pct-b.pct),items=[];if(!counted().length)items.push("Log assessments to unlock performance insights.");else{if(topics[0])items.push("Prioritise "+esc(topics[0].topic)+" in "+esc((subjects.find(s=>s.id===topics[0].subject)||{}).name||"your subject")+" ("+topics[0].pct+"%).");const upcoming=extras.events.filter(e=>e.date>=dateNow()).sort((a,b)=>a.date.localeCompare(b.date))[0];if(upcoming)items.push("Next deadline: "+esc(upcoming.title)+" on "+dateLabel(upcoming.date)+".");if(topics.length>1)items.push("Your strongest tracked topic is "+esc(topics[topics.length-1].topic)+" ("+topics[topics.length-1].pct+"%). Keep revisiting it.");}return "<ul style='padding-left:1.2rem;line-height:1.8;font-size:.82rem'>"+items.map(x=>"<li>"+x+"</li>").join("")+"</ul>";}
  function renderTools(){
    const el=document.getElementById("tab-tools");if(!el)return;
    const mm=String(Math.floor(timer.seconds/60)).padStart(2,"0"),ss=String(timer.seconds%60).padStart(2,"0");
    el.innerHTML='<div class="study-grid"><section class="study-card"><div class="study-title">Pomodoro focus timer</div><div class="study-sub">Use a 25-minute focus block or a 5-minute break.</div><div class="timer-face" id="hub-timer-face">'+mm+':'+ss+'</div><div class="study-actions" style="justify-content:center"><button class="btn btn-primary" onclick="hubTimerToggle()">'+(timer.running?"Pause":"Start")+'</button><button class="btn btn-ghost" onclick="hubTimerReset()">Reset</button></div><div class="study-actions" style="justify-content:center;margin-top:.8rem"><button class="btn btn-ghost btn-sm" onclick="hubTimerMode(25)">25 min focus</button><button class="btn btn-ghost btn-sm" onclick="hubTimerMode(5)">5 min break</button></div></section><section class="study-card"><div class="study-title">Performance insights</div><div class="study-sub">Recommendations based on the results you have logged.</div>'+advice()+'</section><section class="study-card study-wide"><div class="study-title">Streak & profile</div><p class="study-sub">Assessment streak: '+(typeof calcStreak==="function"?calcStreak():0)+' day(s) · revision streak: '+revisionStreak()+' day(s) · completed revision sessions: '+extras.sessions.filter(s=>s.done).length+'. Your profile, dark mode and achievements are private to your account.</p><button class="btn btn-ghost" onclick="hubDarkMode()">Toggle '+(extras.dark?"light":"dark")+' mode</button> <button class="btn btn-ghost" onclick="hubPrintReport()">Create parent / teacher report</button></section></div>';
  }
  function timerPaint(){const el=document.getElementById("hub-timer-face");if(el)el.textContent=String(Math.floor(timer.seconds/60)).padStart(2,"0")+":"+String(timer.seconds%60).padStart(2,"0");}
  window.hubTimerToggle=function(){if(timer.running){clearInterval(timer.id);timer.running=false;}else{timer.running=true;timer.id=setInterval(()=>{timer.seconds--;if(timer.seconds<=0){clearInterval(timer.id);timer.running=false;timer.seconds=0;if(extras.notifications&&"Notification"in window&&Notification.permission==="granted")new Notification("Grade Tracker",{body:"Your timer has finished."});alert("Timer finished.");}timerPaint();},1000);}renderTools();};
  window.hubTimerReset=function(){clearInterval(timer.id);timer.running=false;timer.seconds=timer.mode==="focus"?1500:300;renderTools();};
  window.hubTimerMode=function(mins){clearInterval(timer.id);timer.running=false;timer.mode=mins===25?"focus":"break";timer.seconds=mins*60;renderTools();};
  hubRender();
document.head.insertAdjacentHTML("beforeend",'<style>.gt-event-row{border-left:3px solid var(--exam-colour,#9185ef);padding-left:.75rem!important;background:color-mix(in srgb,var(--exam-colour,#9185ef) 7%,transparent)}.gt-event-row strong{display:flex;align-items:center}.gt-exam-colour-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--exam-colour,#9185ef);margin-right:.45rem;flex:0 0 8px}</style>');
document.head.insertAdjacentHTML("beforeend",'<style>.gt-date-picker{position:relative}.gt-date-trigger{width:100%;min-height:46px;display:flex;align-items:center;gap:.7rem;padding:.6rem .8rem;border:1px solid var(--border);border-radius:13px;background:linear-gradient(135deg,rgba(145,125,255,.13),rgba(69,194,190,.08)),var(--surface2);color:var(--text);text-align:left;cursor:pointer}.gt-date-trigger-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:rgba(145,125,255,.18);color:#a995ff}.gt-date-trigger>span:nth-child(2){display:flex;flex-direction:column;gap:2px;flex:1}.gt-date-trigger small{font-size:.56rem;letter-spacing:.12em;font-weight:800;color:var(--muted)}.gt-date-trigger strong{font-size:.85rem}.gt-date-popover{position:absolute;z-index:70;top:calc(100% + 8px);left:0;width:min(340px,calc(100vw - 48px));padding:.65rem;border:1px solid var(--border);border-radius:16px;background:var(--surface);box-shadow:0 18px 48px rgba(0,0,0,.24)}.gt-date-popover[hidden]{display:none}.gt-date-popover .gt-calendar-widget{padding:0;box-shadow:none;border:0}</style>');
document.head.insertAdjacentHTML("beforeend",'<style>.gt-cal-day{position:relative;padding-bottom:9px}.gt-cal-dots{position:absolute;left:50%;bottom:3px;transform:translateX(-50%);display:flex;gap:2px}.gt-cal-dot{display:block;width:5px;height:5px;border-radius:50%}</style>');
})();