/* Swift English Reports v3: Stage 2 class lists and staff management. */
(function(){
  'use strict';
  window.createClassDirectory=function(bridge){
    const $=id=>document.getElementById(id), panel=$('directoryView');
    // Static interface only. All user data is inserted via textContent or value.
    panel.innerHTML='<h2 class="bar">Class lists &amp; completion <span class="bar-sub">Teaching groups and reporting progress</span></h2><div class="content">'+
      '<p class="note">Build your own class lists. Students from previous reports appear automatically as suggestions. Only confirmed lists count towards completion.</p>'+
      '<div class="form-grid"><div class="field"><label for="dPeriod">Reporting period</label><input id="dPeriod" maxlength="70"></div><div class="field"><label for="dDate">Report date</label><input id="dDate" type="date"></div></div>'+
      '<button class="secondary" type="button" id="dLoad">Load / refresh</button><div id="dNotice" class="alert" role="status" style="display:none"></div>'+
      '<div id="dContent" hidden><div id="dMetrics"></div>'+
      '<p id="dCoverage" class="note"></p><div class="form-grid"><div class="field"><label for="dGroupChoice">Teaching group</label><select id="dGroupChoice"></select></div><div class="field"><label for="dSearch">Find a student</label><input id="dSearch" placeholder="Search selected class"></div></div>'+
      '<div class="directory-grid"><details class="directory-pane directory-disclosure" id="rosterEditor" open><summary id="rosterEditorHeading">Edit class list</summary><button type="button" class="secondary" id="dNew">New class list</button>'+
      '<div class="form-grid"><div class="field"><label for="dTeacher">Teacher</label><select id="dTeacher" required><option value="">Choose teacher</option></select></div><div class="field"><label for="dGroup">Group / Days</label><input id="dGroup" maxlength="80"></div><div class="field"><label for="dLevel">Level</label><select id="dLevel"></select></div></div>'+
      '<div class="field"><label for="dNames">Students — one full name per line</label><textarea id="dNames" rows="7" style="width:100%;padding:10px" placeholder="Paste or type a class list"></textarea></div>'+
      '<p class="note" id="dSuggestionCount"></p><button id="dImport" type="button" class="secondary">Add known students to list</button>'+
      '<label style="display:flex;align-items:flex-start;gap:8px;margin:14px 0"><input type="checkbox" id="dConfirmed" style="width:auto;margin-top:3px"> I confirm this is the complete class list for this reporting period and date.</label>'+
      '<button type="button" id="dSave">Save class list</button><p class="note" id="dRosterNote"></p>'+
      '</details><section class="directory-pane" aria-labelledby="studentStatusHeading"><h2 id="studentStatusHeading">Students &amp; reporting status</h2><div id="dStudents"></div><div id="dHistory"></div></section></div></div>'+
      '<div id="dStaffPanel" hidden style="margin-top:28px;border-top:1px solid #DDE6EC;padding-top:20px"><details class="directory-disclosure" id="staffDisclosure" open><summary>Staff access</summary><p class="note">Google teacher accounts only. Administrator accounts and fallback access codes are managed separately by the Apps Script owner. Use the primary Gmail address of each teacher. New staff may also need Google Cloud Audience approval.</p><button id="dStaffLoad" class="secondary" type="button">Load staff</button><div id="dStaffRows"></div><div class="form-grid"><div class="field"><label for="dEmail">Teacher Gmail</label><input id="dEmail" type="email" maxlength="254"></div><div class="field"><label for="dStaffName">Teacher name</label><input id="dStaffName" maxlength="80"></div></div><button id="dStaffAdd" type="button">Add teacher</button></details></div></div>';
    let state=null,selected=null,epoch=0,running=false,staff=[],dirty=false;
    const notice=(t,kind='error')=>{ const n=$('dNotice');n.textContent=t||'';n.dataset.kind=kind;n.style.display=t?'block':'none'; };
    const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
    const button=(label,fn)=>{const b=el('button',label);b.type='button';b.className='secondary';b.style.margin='3px';b.addEventListener('click',fn);return b;};
    const context=()=>({period:$('dPeriod').value.trim(),date:$('dDate').value});
    const sameContext=()=>state&&state.context.period===context().period&&state.context.date===context().date;
    const config=()=>bridge.getConfig();
    const phone=()=>window.matchMedia('(max-width: 700px)').matches;
    function lock(flag){
      running=flag;panel.querySelectorAll('button,input,select,textarea').forEach(n=>n.disabled=flag);
      if(!flag)applyLocks();
    }
    function applyLocks(){
      const g=current();
      $('dTeacher').disabled=running||!!g||config()?.role==='teacher';$('dGroup').readOnly=!!g;$('dLevel').disabled=running||!!g;
      $('dImport').disabled=running||!g||!g.suggestions.length;
      $('dSave').disabled=running||!sameContext();
    }
    function current(){return state&&state.groups.find(g=>g.key===selected);}
    async function run(action,args,success){
      if(running||!config())return;
      const requestEpoch=epoch;lock(true);
      const loading={getDirectory:'Loading class lists…',saveRoster:'Saving class list…',directoryHistory:'Loading report history…',listDirectoryStaff:'Loading staff…',saveDirectoryStaff:'Saving staff access…'};
      notice(loading[action]||'Loading…','info');
      try{
        const result=await bridge.call(action,...args);
        if(requestEpoch!==epoch||!config())return;
        notice('');success(result);
      }catch(e){if(requestEpoch!==epoch||!config())return;if(bridge.expired(e)){bridge.signOut();return;}notice(e.message||'Class list operation failed.');}
      finally{if(requestEpoch===epoch&&config())lock(false);}
    }
    function setDirty(flag){dirty=flag;bridge.onDirtyChange?.(flag);}
    function confirmDiscard(){return !dirty||confirm('Discard unsaved class list changes?');}
    function metrics(){
      const t=state.totals, items=[['Expected',t.confirmed?t.expected:'—'],['Completed',t.confirmed?t.completed:'—'],['Outstanding',t.confirmed?t.outstanding:'—'],['Completion',t.completion===null?'—':t.completion+'%']];
      const nodes=items.map(([label,val])=>{const box=el('div');const num=el('strong',String(val));box.append(el('small',label),num);return box;});
      $('dMetrics').replaceChildren(...nodes);
      $('dCoverage').textContent=t.confirmed+' confirmed class list(s); '+t.unconfirmed+' unconfirmed or historical group(s). Metrics exclude unconfirmed groups and count revisions once. This is not a school-wide completion rate unless all expected groups are confirmed.';
    }
    function groupOptions(){
      const choice=$('dGroupChoice');choice.replaceChildren(new Option('— New class / choose group —',''));
      state.groups.forEach(g=>choice.add(new Option(g.teacher+' · '+g.group+' · '+g.level+(g.confirmed?' ✓':' · unconfirmed'),g.key)));
      choice.value=selected||'';
    }
    function editor(){
      const g=current(), c=config();setDirty(false);$('dGroupChoice').value=selected||'';
      bridge.populateTeacherControl($('dTeacher'),g?g.teacher:c.staffName,!!g);$('dGroup').value=g?g.group:'';$('dLevel').replaceChildren(...c.levels.map(l=>new Option(l,l)));$('dLevel').value=g?g.level:c.defaultLevel;
      $('dNames').value=g?g.students.map(s=>s.name).join('\n'):'';$('dConfirmed').checked=!!(g&&g.confirmed);
      $('dSuggestionCount').textContent=g?g.suggestions.length+' known student(s) not included in this period’s list. Review before adding.':'Enter a group and its students.';
      $('dRosterNote').textContent=g?(g.confirmed?'Confirmed list. ':'Not confirmed. ')+(g.unlistedCompleted?g.unlistedCompleted+' report(s) this period are outside the saved list. ':''):'A new class list is not counted until confirmed.';
      $('rosterEditor').open=!phone()||!g;
      $('dSearch').value='';$('dHistory').replaceChildren();renderStudents();applyLocks();
    }
    function renderStudents(){
      const g=current(),root=$('dStudents');root.replaceChildren();
      if(!g){root.append(el('p','Save a class list, or select a known group.'));return;}
      const q=$('dSearch').value.trim().toLowerCase(),rows=[...g.students.map(s=>({...s,listed:true})),...g.suggestions.map(s=>({...s,listed:false}))].filter(s=>!q||s.name.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
      if(!rows.length){root.append(el('p','No matching students.'));return;}
      for(const s of rows){
        const row=el('div');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-top:1px solid #DDE6EC;padding:9px 0';
        const info=el('div');info.append(el('strong',s.name),el('div',s.completed?'Report generated':s.listed?'No report for selected period/date':'Historical suggestion — not in confirmed list'));info.lastChild.className='note';
        const actions=el('div');actions.append(button('Create report',()=>{if(running||!confirmDiscard())return;bridge.useStudent({student:s.name,teacher:g.teacher,group:g.group,level:g.level,period:state.context.period,date:state.context.date});}),button('History',()=>run('directoryHistory',[{student:s.name,teacher:g.teacher,group:g.group,level:g.level}],r=>showHistory(s.name,r))));
        row.append(info,actions);root.append(row);
      }
    }
    function showHistory(name,r){
      const root=$('dHistory');root.replaceChildren(el('h3',name+' — report history'),el('p',r.total+' report(s); showing latest '+r.rows.length+'.'));
      for(const x of r.rows){const p=el('p',x.date+' · '+x.period+' · '+x.name+' ');if(typeof x.url==='string'&&/^https:\/\/drive\.google\.com\//.test(x.url)){const link=el('a','Open PDF');link.href=x.url;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label','Open PDF for '+name+', '+x.date+' (new tab)');p.append(link);}root.append(p);}
    }
    function accept(result,key){
      state=result;selected=state.groups.some(g=>g.key===key)?key:null;$('dPeriod').value=state.context.period;$('dDate').value=state.context.date;$('dContent').hidden=false;groupOptions();metrics();editor();
    }
    function load(){
      if(!confirmDiscard())return;const c=context();if(!c.period||!c.date){notice('Enter the reporting period and report date.');return;}
      run('getDirectory',[c],r=>accept(r,selected));
    }
    function save(){
      if(!sameContext()){notice('Load the selected period and date before saving.');return;}
      if(!$('dTeacher').value){notice('Choose a teacher from the staff list.');return;}
      const g=current(), names=$('dNames').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean), confirmed=$('dConfirmed').checked;
      if(confirmed&&!confirm('Confirm that the list includes every expected student in this class for this reporting date?'))return;
      const payload={...state.context,teacher:$('dTeacher').value,group:$('dGroup').value,level:$('dLevel').value,names,confirmed,revision:g?g.revision:0};
      run('saveRoster',[payload],r=>{
        const norm=v=>String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
        const match=r.groups.find(x=>norm(x.teacher)===norm(payload.teacher)&&norm(x.group)===norm(payload.group)&&x.level===payload.level);
        accept(r,match?match.key:null);notice('Class list saved.','success');
      });
    }
    function renderStaff(){
      const root=$('dStaffRows');root.replaceChildren();
      staff.forEach(a=>{const row=el('div');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-top:1px solid #DDE6EC;padding:10px 0';const info=el('div');info.append(el('strong',a.name),el('div',a.email+' · '+a.role+' · '+(a.enabled?'Enabled':'Disabled')));info.lastChild.className='note';row.append(info);if(a.role==='teacher')row.append(button(a.enabled?'Disable Google access':'Enable Google access',()=>{if(confirm((a.enabled?'Disable':'Enable')+' Google sign-in for '+a.name+'? Fallback access codes are separate.'))run('saveDirectoryStaff',[{action:'toggle',email:a.email,enabled:!a.enabled}],r=>{bridge.setStaff(r);notice('Staff access updated.','success');});}));root.append(row);});
    }
    $('dLoad').addEventListener('click',load);
    $('dGroupChoice').addEventListener('change',()=>{if(!confirmDiscard()){$('dGroupChoice').value=selected||'';return;}selected=$('dGroupChoice').value||null;editor();});
    $('dNew').addEventListener('click',()=>{if(confirmDiscard()){selected=null;editor();}});
    $('dSearch').addEventListener('input',renderStudents);
    $('dImport').addEventListener('click',()=>{const g=current();if(!g)return;const names=$('dNames').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const seen=new Set(names.map(x=>x.toLowerCase()));g.suggestions.forEach(s=>{if(!seen.has(s.name.toLowerCase())){names.push(s.name);seen.add(s.name.toLowerCase());}});$('dNames').value=names.join('\n');$('dConfirmed').checked=false;setDirty(true);});
    $('dNames').addEventListener('input',()=>{$('dConfirmed').checked=false;setDirty(true);});
    ['dTeacher','dGroup','dLevel','dConfirmed'].forEach(id=>$(id).addEventListener('input',()=>{setDirty(true);}));
    ['dPeriod','dDate'].forEach(id=>$(id).addEventListener('input',()=>{applyLocks();if(state){$('dContent').hidden=!sameContext();notice(sameContext()?'':'Period or date changed. Load it to view the correct class lists and metrics.','info');}}));
    $('dSave').addEventListener('click',save);
    $('dStaffLoad').addEventListener('click',()=>run('listDirectoryStaff',[],r=>{bridge.setStaff(r);}));
    $('dStaffAdd').addEventListener('click',()=>run('saveDirectoryStaff',[{action:'add',email:$('dEmail').value,name:$('dStaffName').value}],r=>{bridge.setStaff(r);$('dEmail').value='';$('dStaffName').value='';notice('Teacher Google account added.','success');}));
    return {
      setStaff(rows){if(config()?.role!=='admin')return;staff=rows;renderStaff();const g=current(),control=$('dTeacher'),before=control.value;bridge.populateTeacherControl(control,g?g.teacher:before||config().staffName,!!g);applyLocks();},
      open(){if(!config())return;$('dStaffPanel').hidden=config().role!=='admin';if(!state){$('staffDisclosure').open=!phone();const c=bridge.getReportContext();$('dPeriod').value=c.period;$('dDate').value=c.date;load();}else if(!dirty&&sameContext())load();},
      clear(){epoch++;running=false;setDirty(false);state=null;selected=null;staff=[];panel.querySelectorAll('button').forEach(n=>{n.disabled=false;});panel.querySelectorAll('input,textarea,select').forEach(n=>{if(n.type==='checkbox')n.checked=false;else n.value='';n.disabled=false;});['dGroupChoice','dTeacher','dLevel','dMetrics','dStudents','dHistory','dStaffRows'].forEach(id=>$(id).replaceChildren());['dCoverage','dSuggestionCount','dRosterNote'].forEach(id=>$(id).textContent='');$('dContent').hidden=true;$('dStaffPanel').hidden=true;$('rosterEditor').open=true;$('staffDisclosure').open=true;notice('');}
    };
  };
})();
