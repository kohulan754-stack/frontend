const STORAGE_KEY = "movemate.v1";

const missions = [
  { id:"walk-10", title:"Take a comfortable walk", category:"Walking", duration:10, difficulty:"Easy", levels:["Beginner","Regular","Active"], description:"Take a short movement break at a comfortable pace. Choose a safe, familiar route." },
  { id:"stretch-5", title:"Try a gentle stretch break", category:"Stretching", duration:5, difficulty:"Easy", levels:["Beginner","Regular","Active"], description:"Gently move through a few comfortable stretches. Avoid forcing any movement." },
  { id:"dance-10", title:"Put on a favourite song and move", category:"Dancing", duration:10, difficulty:"Easy", levels:["Beginner","Regular","Active"], description:"Enjoy a few minutes of movement to music, at a pace that feels comfortable." },
  { id:"walk-15", title:"Take a brisk but comfortable walk", category:"Walking", duration:15, difficulty:"Moderate", levels:["Regular","Active"], description:"Walk at a pace that feels purposeful but still comfortable for you." },
  { id:"sport-20", title:"Play a light game with a friend", category:"Sports", duration:20, difficulty:"Flexible", levels:["Regular","Active"], description:"Choose a familiar, enjoyable game and take breaks whenever you need them." },
  { id:"mobility-10", title:"Take a mobility break", category:"Stretching", duration:10, difficulty:"Easy", levels:["Beginner","Regular","Active"], description:"Move your shoulders, ankles and hips gently within a comfortable range." },
  { id:"body-10", title:"Try a gentle body-weight circuit", category:"Body-weight", duration:10, difficulty:"Moderate", levels:["Regular","Active"], description:"Choose comfortable movements and rest between them. Stop if anything hurts." }
];

function defaultState() {
  return { profile:{name:"Campus mover",level:"Beginner",activity:"Any",time:10}, logs:[], missionByDate:{} };
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !saved.profile || !Array.isArray(saved.logs)) return defaultState();
    return {...defaultState(), ...saved, profile:{...defaultState().profile,...saved.profile}};
  } catch { return defaultState(); }
}
let state = loadState();
let currentMission = null;
const $ = id => document.getElementById(id);
const todayKey = () => new Date().toISOString().slice(0,10);
const dateFromKey = key => new Date(`${key}T12:00:00`);
const saveState = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showToast(message) {
  const toast=$("toast"); toast.textContent=message; toast.classList.add("show");
  clearTimeout(showToast.timer); showToast.timer=setTimeout(()=>toast.classList.remove("show"),2400);
}
function initials(name) { return (name.trim()[0] || "M").toUpperCase(); }
function weekKeys() {
  const keys=[]; const now=new Date(); now.setHours(12,0,0,0);
  for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(now.getDate()-i);keys.push(d.toISOString().slice(0,10));}
  return keys;
}
function logsForWeek() { const keys=weekKeys(); return state.logs.filter(log=>keys.includes(log.date)); }
function dayTotals() {
  const totals={}; weekKeys().forEach(k=>totals[k]=0);
  logsForWeek().forEach(log=>totals[log.date]=(totals[log.date]||0)+Number(log.duration||0));
  return totals;
}
function getMission() {
  const key=todayKey();
  const stored=state.missionByDate[key];
  if(stored){const found=missions.find(m=>m.id===stored);if(found)return found;}
  const p=state.profile;
  let choices=missions.filter(m=>m.levels.includes(p.level) && m.duration<=Number(p.time));
  if(p.activity && p.activity!=="Any") choices=choices.filter(m=>m.category===p.activity);
  if(!choices.length) choices=missions.filter(m=>m.levels.includes(p.level));
  const index=(new Date().getDate()+new Date().getMonth())%choices.length;
  const chosen=choices[index];
  state.missionByDate[key]=chosen.id; saveState(); return chosen;
}
function renderMission() {
  currentMission=getMission(); const m=currentMission; const completed=state.logs.some(l=>l.date===todayKey()&&l.missionId===m.id);
  $("missionTitle").textContent=m.title; $("missionDescription").textContent=m.description;
  $("missionCategory").textContent=`${m.category.toUpperCase()} · ${m.difficulty.toUpperCase()}`;
  $("missionDuration").textContent=`${m.duration} min`; $("missionDifficulty").textContent=m.difficulty;
  $("missionType").textContent=m.category; $("missionLevel").textContent=`${state.profile.level} friendly`;
  $("completeMission").disabled=completed; $("completeMission").style.opacity=completed?".55":"1";
  $("completeMission").innerHTML=completed?"Completed today ✓":'Mark as completed <span>✓</span>';
  $("missionStatus").textContent=completed?"You've logged this mission today. Nice work!":"Remember: move at a comfortable pace. You can skip or modify this mission.";
  $("prefLevel").textContent=state.profile.level; $("prefActivity").textContent=state.profile.activity==="Any"?"Open to anything":state.profile.activity;
  $("prefTime").textContent=`${state.profile.time} minutes`;
  $("heroMissionTitle").textContent=m.title; $("heroMissionDescription").textContent=m.description;
}
function renderBars(containerId, large=false) {
  const container=$(containerId); if(!container)return;
  const totals=dayTotals(); const keys=weekKeys(); const max=Math.max(20,...Object.values(totals));
  container.innerHTML=keys.map(key=>{
    const d=dateFromKey(key); const mins=totals[key]||0; const pct=mins?Math.max(5,mins/max*100):2;
    return `<div class="bar-column" title="${mins} minutes"><div class="bar-track"><div class="bar-fill" style="height:${pct}%"></div></div><span class="bar-day">${d.toLocaleDateString(undefined,{weekday:"short"}).slice(0,2)}</span></div>`;
  }).join("");
}
function renderHistory() {
  const box=$("activityHistory"); const logs=[...state.logs].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,12);
  if(!logs.length){box.innerHTML='<div class="empty-state">No activities logged yet. Complete your first mission to see it here.</div>';return;}
  box.innerHTML=logs.map(log=>`<div class="history-row"><div class="history-symbol">✓</div><div class="history-main"><strong>${escapeHTML(log.title)}</strong><small>${escapeHTML(dateFromKey(log.date).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}))} · Self-reported</small></div><div class="history-minutes">${Number(log.duration)} min</div></div>`).join("");
}
function render() {
  const p=state.profile; const week=logsForWeek(); const minutes=week.reduce((sum,l)=>sum+Number(l.duration||0),0);
  const days=new Set(week.map(l=>l.date)).size;
  $("sidebarName").textContent=p.name; $("sidebarAvatar").textContent=initials(p.name); $("topAvatar").textContent=initials(p.name);
  $("welcomeTitle").textContent=`A little movement goes a long way, ${p.name}.`;
  $("statCompleted").textContent=state.logs.length; $("statDays").innerHTML=`${days}<span class="stat-unit">/ 7</span>`; $("statMinutes").textContent=minutes;
  $("progressTotal").textContent=state.logs.length; $("progressWeek").textContent=week.length; $("progressMinutes").textContent=minutes;
  $("weekSummary").textContent=days?`${days} active day${days===1?"":"s"} this week`:"Your week starts with one step.";
  renderBars("weekBars"); renderBars("progressBars"); renderHistory(); renderMission();
  $("teamMinutes").textContent="180"; $("teamProgressFill").style.width="60%";
  $("teamProgressText").textContent="60% of the illustrative weekly goal";
  $("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"});
  fillProfileForm();
}
function fillProfileForm() {
  $("displayName").value=state.profile.name; $("activityLevel").value=state.profile.level;
  $("preferredActivity").value=state.profile.activity; $("availableTime").value=String(state.profile.time);
}
function navigate(page) {
  document.querySelectorAll(".page").forEach(el=>el.classList.toggle("active",el.id===`page-${page}`));
  document.querySelectorAll(".nav-item[data-page]").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
  const labels={dashboard:"Overview",mission:"Daily mission",progress:"My progress",team:"Team challenge",profile:"Profile & settings"};
  $("pageCrumb").textContent=labels[page]||"Overview"; $("sidebar").classList.remove("open");
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("[data-page]").forEach(button=>button.addEventListener("click",()=>navigate(button.dataset.page)));
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("completeMission").addEventListener("click",()=>{
  if(!currentMission)return;
  if(state.logs.some(l=>l.date===todayKey()&&l.missionId===currentMission.id)){showToast("This mission is already logged today.");return;}
  state.logs.push({id:`log-${Date.now()}`,missionId:currentMission.id,title:currentMission.title,duration:currentMission.duration,date:todayKey(),createdAt:new Date().toISOString(),source:"self-reported"});
  saveState();render();showToast("Mission completed. Well done!");
});
$("anotherMission").addEventListener("click",()=>{
  const available=missions.filter(m=>m.levels.includes(state.profile.level)&&m.duration<=Number(state.profile.time));
  const filtered=state.profile.activity==="Any"?available:available.filter(m=>m.category===state.profile.activity);
  const choices=filtered.length?filtered:available;
  const next=choices.find(m=>m.id!==currentMission?.id)||choices[0];
  if(!next){showToast("No alternative found for these preferences.");return;}
  state.missionByDate[todayKey()]=next.id;saveState();render();showToast("Here's another option for today.");
});
$("profileForm").addEventListener("submit",event=>{
  event.preventDefault();
  const name=$("displayName").value.trim(); if(!name){$("profileStatus").textContent="Please enter a display name.";return;}
  state.profile={name,level:$("activityLevel").value,activity:$("preferredActivity").value,time:Number($("availableTime").value)};
  // Re-select today's mission when preferences change.
  delete state.missionByDate[todayKey()]; saveState(); render();
  $("profileStatus").textContent="Preferences saved on this device.";showToast("Your preferences have been saved.");
});
$("resetData").addEventListener("click",()=>{
  if(!confirm("Reset all MOVE MATE demo profile and activity data saved in this browser?"))return;
  state=defaultState();saveState();render();navigate("dashboard");showToast("Demo data has been reset.");
});
render();
