'use strict';
const $ = s => document.querySelector(s);
const main = $('#main'), modal = $('dialog');
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const I = {
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 cards:'M5 8l-1-3 13-3 1 4 M3 11l1 9 2-.3 M8 9h13v13H8z',
 quiz:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9 M8 12l3 3 5-6',
 chart:'M5 20v-6 M12 20V4 M19 20V9',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
 mark:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5z',
 moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10z',
 sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5L20 20M4 20l1.5-1.5M18.5 5.5L20 4',
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
 up:'M5 19 19 5M6 5h13v13',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 close:'M5 5l14 14M19 5 5 19',yes:'M4 12l5 5L20 6',
 repeat:'M20 10a8 8 0 1 0-2 8 M20 4v6h-6',
 shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-6q2-2 4-2h3m-3-3 3 3-3 3',
 copy:'M8 8h12v13H8z M4 16V3h12'
};
const icon = (id,size=20,cls='') => `<svg aria-hidden="true" class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${I[id]}"/></svg>`;
const art = name => `<img alt="" src="./${name}.svg">`;
const tool = (id,label,act,cls='') => `<button class="icon ${cls}" aria-label="${label}" title="${label}" data-do="${act}">${icon(id,21)}</button>`;
const btn = (label,act,cls='') => `<button class="btn ${cls}" data-do="${act}">${label}</button>`;
const link = (label,url,cls='') => `<a href="#${url}" class="btn ${cls}">${label}</a>`;
const back = (label='Все разделы',url='home') => `<a href="#${url}" class="back">${icon('back',17)} ${label}</a>`;
const bar = pct => `<div class="bar"><div style="width:${pct}%"></div></div>`;
const all = tickets.map(t=>t.id);
const get = id=>tickets[id-1];
const sections = [
 ['Основы Java','basics',1,16,[[1,5,'Язык и массивы'],[6,12,'ООП'],[13,16,'Строки и I/O']]],
 ['Массивы','arrays',17,25,[[17,22,'Коллекции'],[23,25,'Stream API']]],
 ['Потоки','threads',26,35,[[26,30,'Потоки и блокировки'],[31,33,'Координация'],[34,35,'Пулы и таймеры']]],
 ['Сеть','web',36,42,[[36,38,'Адресация и UDP'],[39,42,'TCP и NIO']]],
 ['Базы данных','db',43,45,[]],
 ['Графика JavaFX','fx',46,48,[]],
 ['Практические задачи','pencil',49,72,[[49,58,'Массивы'],[59,60,'Биты и XOR'],[61,68,'ООП'],[69,72,'Строки, коллекции и RGB']]]
].map(([name,img,a,b,topics],i)=>({name,img,a,b,topics,i,ids:all.slice(a-1,b)}));
const group = id=>sections.find(s=>id>=s.a&&id<=s.b);
const intervals=[0,1,3,7,14,30];
const offlineMessage='Материалы доступны офлайн на этом устройстве.';
let offlineReady=false;
const day = () => {const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
const when = d=>new Date(d*86400000).toLocaleDateString('ru',{day:'numeric',month:'long',timeZone:'UTC'});
const key='javaprep:v1:'+location.pathname.replace(/index\.html$/,'');
const empty=()=>({version:1,records:{},marks:[],drafts:{},runs:{},exam:'',dark:false});
let state=empty(), filter=0, timer, labStep=0, lastSearch='', storageOK=true;
try {state={...state,...JSON.parse(localStorage.getItem(key))}} catch {storageOK=false}
// An old in-flight quiz used different answer options. Keep progress and
// reopen only its current question so old feedback cannot label a new option.
for(const mode of ['quiz','warm']){
 const run=state.runs[mode];
 if(run&&!run.over&&!run.variants){
  run.variants=run.ids.map(()=>0);
  delete run.pick;
  run.missed=run.missed.filter(id=>id!==run.ids[run.i]);
 }
}
for(const mode of ['quiz','warm']){
 const r=state.runs[mode];
 if(r&&!r.failed)r.failed=r.missed.map(id=>({id,v:r.variants?.[r.ids.indexOf(id)]||0}));
}
function note(msg){clearTimeout(timer);$('#notice').textContent=msg;timer=setTimeout(()=>$('#notice').textContent='',2900)}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));storageOK=true}
 catch{storageOK=false;note('Память браузера недоступна. Экспортируй прогресс перед выходом.')}
}
const rec=id=>state.records[id]||{};
const known=id=>rec(id).level>0;
const due=id=>rec(id).due<=day()&&(known(id)||rec(id).miss||rec(id).review||!rec(id).answers);
const wrong=id=>rec(id).miss;
const pct=ids=>Math.round(100*ids.filter(known).length/ids.length);
const total=(n,one='билет',few='билета',many='билетов')=>n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>1&&n%10<5?few:many);
function rate(id,ok,test=false,variant=0,position=0){
 const r=rec(id),now=day(),answers=outcomes(id);
 if(test)answers[variant]=(ok?1:-1)*(position+1);
 // The whole ticket can also be graded manually from a card.
 const complete=!test||answers.every(x=>x>0);
 let level=r.level||0;
 if(!ok)level=0;
 else if(complete&&(!level||r.last!==now))level=Math.min(5,level+1);
 const nextDate=!ok||complete?now+intervals[level]:r.due;
 state.records[id]={answers,level,first:r.first??now,last:!ok||complete?now:r.last??now,
   due:nextDate??now,review:!test?!ok:!complete&&!!r.review,miss:answers.some(x=>x<0),
   tries:(r.tries||0)+Number(test),correct:(r.correct||0)+Number(test&&ok)};
 save();
}
function shuffle(ids){
 const a=ids.slice();
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
const navItems=[['home','grid','Разделы'],['cards','cards','Карточки'],['quiz','quiz','Тесты'],['progress','chart','Прогресс']];
function header(page){
 document.documentElement.classList.toggle('dark',state.dark);
 $('meta[name=theme-color]').content=state.dark?'#191a1c':'#f8f8f5';
 $('.top').innerHTML=`<a class="brand" href="#home">${art('mug')}JavaPrep</a>
 <nav aria-label="Навигация">${navItems.map(([url,id,title])=>`<a href="#${url}" ${page===url?'class="on" aria-current="page"':''}>${icon(id,19)}${title}</a>`).join('')}</nav>
 <div class="actions">${tool('search','Поиск','search')}${tool('mark','Закладки','marks',page==='marks'?'saved':'')}${tool(state.dark?'sun':'moon',state.dark?'Светлая тема':'Тёмная тема','theme')}</div>`;
}
const homeFilters=['Все','Теория','Практика'];
function home(){
 const list=sections.filter(s=>filter===0||(filter===2)===(s.i===6));
 const run=state.runs.warm;
 return `<section class="hero"><div>
 <div class="eyebrow">${art('bolt')}Тренировка дня</div>
 <h1>Разминка по Java</h1>
 <div class="meta"><span class="row">${icon('quiz',18)}5 вопросов</span><i></i><span class="row">${icon('clock',18)}≈ 3 минуты</span></div>
 ${btn((run&&!run.over?'Продолжить':state.warmDay===day()?'Ещё разминка':'Начать разминку')+icon('arrow'),'warm')}</div>
 <img class="desk" src="./desk.svg" alt=""></section>
 <div class="sectionHead between"><h2 class="row">Разделы <span class="pill">${list.length}</span></h2>
 <div class="tabs">${homeFilters.map((x,i)=>`<button class="${filter===i?'on':''}" aria-pressed="${filter===i}" data-do="filter:${i}">${x}</button>`).join('')}</div></div>
 <div class="grid">${list.map(s=>`<a class="box tile" href="#s/${s.i}">${art(s.img)}${icon('up',22,'arrow')}
 <h3>${s.name}</h3><div class="between hint"><span>Билеты ${s.a}–${s.b}</span><span class="percent">${pct(s.ids)}%</span></div>${bar(pct(s.ids))}</a>`).join('')}</div>`;
}
const mark = id=>{const on=state.marks.includes(id);return tool('mark',on?'Убрать из закладок':'В закладки','mark:'+id,on?'saved':'')};
function rows(ids,from=''){
 return ids.map(id=>`<div class="ticket"><a href="#q/${id}${from}"><span class="number ${due(id)?'bad':known(id)?'good':''}">${String(id).padStart(2,'0')}</span>${esc(get(id).title)}</a>${mark(id)}</div>`).join('');
}
function section(s,t=0){
 const topic=s.topics[t-1],ids=topic?all.slice(topic[0]-1,topic[1]):s.ids;
 return `${back()}<div class="box flow"><div class="sectionTitle">${art(s.img)}<div><h1>${s.name}</h1>
 <p class="hint">Изучено ${ids.filter(known).length} из ${ids.length} · Билеты ${ids[0]}–${ids.at(-1)}</p></div></div>
 ${bar(pct(ids))}<div class="controls">${btn(icon('cards')+'Карточки','start:cards:'+ids,'secondary')}${link(icon('quiz')+'Пройти тест','quiz/'+s.i+'/'+t)}</div></div>
 ${s.topics.length?`<div class="chips">${['Все темы',...s.topics.map(x=>x[2])].map((x,i)=>`<button data-do="topic:${s.i}:${i}" class="${i===t?'on':''}">${x}</button>`).join('')}</div>`:''}
 <div class="flow">${rows(ids,'/s'+t)}</div>`;
}
function highlight(code){
 const re=/(\/\/[^\n]*|"[^"\n]*"|\b(?:int|byte|long|double|float|boolean|if|else|while|for|void|new|class|static|abstract|extends|implements|return|var|true|false|null|throw|throws|try|catch|finally|final|this|super|public|private|protected|interface|synchronized|volatile)\b|\b\w+(?=\())/g;
 return code.split(re).map((token,i)=>i%2?`<span class="${token.startsWith('//')?'com':token.startsWith('"')?'str':code.includes(token+'(')?'fn':'kw'}">${esc(token)}</span>`:esc(token)).join('');
}
function lab(id){
 const heap=id===21;
 const steps=heap?[
 [[2,5,4,9,7],0,'Минимум 2 стоит в корне. Запусти offer(1).'],
 [[2,5,4,9,7,1],5,'Добавили 1 в конец массива. Его родитель с индексом 2 равен 4.'],
 [[2,5,1,9,7,4],2,'1 меньше 4. Меняем их местами и сравниваем 1 с корнем.'],
 [[1,5,2,9,7,4],0,'1 меньше 2. Подъём закончен. Теперь вызовем poll().'],
 [[4,5,2,9,7],0,'Вернули 1. Последний элемент 4 занял место корня. Из детей 5 и 2 выбираем меньшего.'],
 [[2,5,4,9,7],2,'Поменяли 4 и 2. Свойство кучи восстановлено, следующий минимум равен 2.']
 ]:[
 [[], -1,'Цепочка построена. Вызов toList() запускает последовательный обход.'],
 [[],0,'3 не проходит filter. До map это число не доходит.'],
 [[40],1,'4 проходит проверку. map умножает его на 10. Получили первый результат.'],
 [[40],2,'1 нечётное. Пропускаем и запрашиваем следующий элемент.'],
 [[40,60],3,'6 превращается в 60. limit уже получил два элемента.'],
 [[40,60],-1,'Готово. Для получения [40, 60] число 8 даже не понадобилось.']
 ];
 const [arr,hot,message]=steps[labStep];
 const positions=[[140,22],[74,82],[206,82],[40,144],[108,144],[176,144]];
 const tree=heap?`<svg viewBox="0 0 280 166" class="tree" role="img" aria-label="Двоичная куча">
 ${arr.slice(1).map((_,i)=>{let [x,y]=positions[i+1],[a,b]=positions[Math.floor(i/2)];return `<path d="M${x},${y}L${a},${b}" stroke="var(--muted)" stroke-width="2"/>`}).join('')}
 ${arr.map((x,i)=>`<g transform="translate(${positions[i]})"><circle r="19" fill="${i===hot?'var(--gold)':'var(--paper)'}" stroke="var(--muted)"/><text class="${i===hot?'hottext':''}" text-anchor="middle" y="5">${x}</text></g>`).join('')}</svg>`:'';
 return `<div class="lab flow"><strong>${heap?'PriorityQueue в OpenJDK':'Stream API'} по шагам</strong>${tree}<div class="row">${(heap?arr:[3,4,1,6,8]).map((x,i)=>`<span class="number ${i===hot?'hot':''}">${x}</span>`).join('')}</div>
 ${heap?'':`<div class="row">Результат [${arr.join(', ')}]</div>`}<p>${message}</p>
 <div class="between">${tool(labStep?'back':'repeat','К началу или на шаг назад','lab:'+Math.max(0,labStep-1))}<span class="hint">${labStep+1} / 6</span>${btn(labStep===5?'Сначала':'Дальше','lab:'+((labStep+1)%6))}</div></div>`;
}
const draft=t=>t.id<49?'':`<details><summary>Написать решение</summary><label class="hint" for="draft">Черновик для самопроверки. Сохраняется на устройстве, код не запускается.</label><textarea id="draft" data-id="${t.id}" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="Напиши свой код…">${esc(state.drafts[t.id]||'')}</textarea></details>`;
function sourceBlock(block){
 if(typeof block==='string')return '<p>'+esc(block)+'</p>';
 if(block.code)return '<pre><code>'+highlight(block.code)+'</code></pre>';
 if(block.figure){
  const [name,alt]=block.figure;
  return `<a class="diagram" href="./${name}.png" target="_blank" rel="noopener" title="Открыть схему"><img src="./${name}.png" alt="${esc(alt)}"></a>`;
 }
 if(block.table){
  const rows=block.table.map((row,i)=>{
   const tag=i===0?'th':'td';
   return '<tr>'+row.map(value=>`<${tag}>${esc(value)}</${tag}>`).join('')+'</tr>';
  });
  return '<div class="table-wrap" tabindex="0"><table>'+rows.join('')+'</table></div>';
 }
 const tag=block.ol?'ol':'ul';
 return `<${tag}>${block[tag].map(x=>'<li>'+esc(x)+'</li>').join('')}</${tag}>`;
}
function codeExample(t,label){
 return `<div class="between"><strong>${label}</strong>${tool('copy','Скопировать','copy:'+t.id)}</div><pre><code>${highlight(t.code)}</code></pre>`;
}
function answer(t){
 const practical=t.id>48;
 const original=practical?codeExample(t,'Решение из Word'):'<h3>Ответ из Word</h3>'+t.original.map(sourceBlock).join('');
 return `<hr><div class="original flow">${original}</div>
 <details class="extended"><summary>${practical?'Пояснение к решению':'Дополнительный разбор'}</summary>
 <div class="flow"><p>${esc(t.short)}</p>${t.deep.split('\n').map(x=>`<p>${esc(x)}</p>`).join('')}
 ${practical?'':codeExample(t,t.id===1?'Команды':'Пример на Java')}</div></details>
 ${[21,23].includes(t.id)?lab(t.id):''}`;
}
function exercise(t){
 const snippet=t.code.replace(t.gap[0],'▰▰▰');
 return `<details class="exercise"><summary>Заполни пропуск в коде</summary>
 <div class="flow">
 <pre><code>${highlight(snippet).replace('▰▰▰','<mark> ??? </mark>')}</code></pre>
 ${shuffle([0,1,2]).map((v,i)=>`<button class="choice" data-do="gap:${v}"><span class="number">${'АБВ'[i]}</span><code>${esc(t.gap[v])}</code></button>`).join('')}
 <div class="result" aria-live="polite"></div></div></details>`;
}
function checkGap(t,picked){
 const box=$('.exercise');
 for(const opt of box.querySelectorAll('button')){
  opt.disabled=true;
  const value=Number(opt.dataset.do.split(':')[1]);
  if(!value||value===picked){
   opt.classList.add(value?'bad':'good');
   opt.querySelector('.number').textContent=value?'✕':'✓';
  }
 }
 box.querySelector('mark').textContent=t.gap[0];
 const result=box.querySelector('.result');
 result.innerHTML=`<div class="feedback flow ${picked?'bad':'good'}"><strong>${picked?'Правильный вариант — '+esc(t.gap[0]):'Верно!'}</strong><p>${esc(t.explain)}</p></div>`;
 revealIfNeeded(result);
}
function question(id,from=''){
 const s=group(id), t=get(id),topicIndex=Number(from.slice(1))||0,topic=s.topics[topicIndex-1];
 const url='s/'+s.i+'/'+topicIndex;
 const ids=topic?all.slice(topic[0]-1,topic[1]):s.ids;
 const next=id<ids.at(-1)?'q/'+(id+1)+'/'+from:url;
 return `<div class="between">${from==='marks'?back('Закладки','marks'):back(s.name,url)}${mark(id)}</div>
 <article class="box study flow"><div class="tag">Билет №${id} · ${s.name}</div>
 <h1>${esc(t.title)}</h1><p class="question">${esc(t.q)}</p>${draft(t)}${t.gap?exercise(t)+'<details><summary>Посмотреть решение из Word</summary><div class="flow">'+answer(t)+'</div></details>':answer(t)}
 <hr>${btn(icon('quiz')+'Проверить себя · '+questionCount(t.tests.length),'start:quiz:'+id,'secondary')}
 <div class="between"><span class="hint">${due(id)?'К повторению':known(id)?'Изучено · повтор '+when(rec(id).due):'Знаешь ответ?'}</span>
 ${btn(known(id)&&!due(id)?'Вернуть в повторение':'Знаю '+icon('yes',17),'rate:'+id+':'+Number(!known(id)||due(id)),'yellow')}</div></article>
 <div class="between">${id>ids[0]?back('Предыдущий','q/'+(id-1)+'/'+from):back('К списку',url)}${link((next.startsWith('q')?'Следующий':'К разделу')+icon('arrow',17),next)}</div>`;
}
const modes={cards:'Карточки',quiz:'Тесты',warm:'Разминка',oral:'Устный экзамен'};
function savedRun(mode){
 const r=state.runs[mode];
 return r&&!r.over?link('Продолжить · '+modes[mode]+' '+(r.i+1)+'/'+r.ids.length,'run/'+mode,'yellow full'):'';
}
function setup(mode,sectionId,topic){
 if(mode==='quiz')return quizSetup(sectionId,topic);
 const review=all.filter(due);
 return `<h1>Карточки</h1>${savedRun('cards')}${savedRun('oral')}
 ${review.length?btn(icon('repeat')+'Повторить сегодня · '+review.length,'start:cards:'+review,'yellow'):''}
 <section class="box flow">
 <h2>Вспомни ответ</h2>
 <p class="muted">Сначала ответь по памяти. Открой карточку и сверься с ответом из Word. Дополнительный разбор можно раскрыть отдельно.</p>
 <label for="scope">Раздел</label><select id="scope">
 <option value="all">Все разделы · 72</option><option value="theory">Вся теория · 48</option>
 ${sections.map(s=>`<option value="${s.i}">${s.name} · ${s.ids.length}</option>`).join('')}
 ${state.marks.length?`<option value="marks">Закладки · ${state.marks.length}</option>`:''}</select>
 <label for="limit">Карточек за подход</label><select id="limit">${amounts(all)}</select>
 ${btn('Начать повторение'+icon('arrow'),'begin:cards')}
 </section>
 <div class="box flow"><h3>Устный экзамен</h3><p class="muted">Два случайных вопроса по теории и одна задача. Проговори ответ и набросай решение без подсказок. Это тренировочный формат.</p>${btn(icon('shuffle')+'Вытянуть билет','oral','secondary')}</div>`;
}
function scope(){
 const v=$('#scope').value;
 if(v.includes('-')){
  const [s,t]=v.split('-').map(Number);
  const [a,b]=sections[s].topics[t-1];
  return all.slice(a-1,b);
 }
 return v==='all'?all:v==='theory'?all.slice(0,48):v==='marks'?state.marks:sections[Number(v)].ids;
}
function amounts(ids){return [5,10,20].filter(n=>n<ids.length).map(n=>`<option>${n}</option>`).join('')+`<option value="${ids.length}">Все (${ids.length})</option>`}
function priority(id){return due(id)?0:wrong(id)?1:!known(id)?2:3}
function pick(ids){return shuffle(ids).sort((a,b)=>priority(a)-priority(b))}
const quizKinds = {b:'По билету', d:'Определения', m:'Методы и API', c:'Код и задачи'};

// Each entry stores the last answer position (1..3). A minus means a mistake.
// Version 2 tracked only the last variant per ticket, not the full history.
function outcomes(id,record=rec(id)){
 const previous=record.variant||0;
 return get(id).tests.map((_,v)=>{
  if(record.answers)return record.answers[v]||0;
  if(record.miss&&v===previous)return -4;
  if(!record.miss&&record.tries>0&&v===1-previous)return 4;
  return 0;
 });
}
function pool(ids,kind='all'){
 return ids.flatMap(id=>outcomes(id).flatMap((result,v)=>{
  const test=get(id).tests[v];
  return kind==='all'||test.kind===kind?[{id,v,result}]:[];
 }));
}
function quizStats(items){
 const correct=items.filter(x=>x.result>0).length;
 const errors=items.filter(x=>x.result<0).length;
 return {correct,errors,fresh:items.length-correct-errors};
}
function questionCount(n){return total(n,'вопрос','вопроса','вопросов')}
function coverage(items){
 const {correct,errors,fresh}=quizStats(items);
 return `<div class="coverage flow"><div class="between"><strong>Решено верно</strong><b>${correct} из ${items.length}</b></div>
 ${bar(items.length?100*correct/items.length:0)}
 <p class="hint">Новых — ${fresh} · С ошибками — ${errors}</p></div>`;
}
function quizSetup(sectionId,topic){
 const groups=[['all','Все разделы',all],['theory','Вся теория',all.slice(0,48)]];
 for(const s of sections){
  groups.push([String(s.i),s.name,s.ids]);
  s.topics.forEach(([a,b,label],i)=>groups.push([s.i+'-'+(i+1),'↳ '+label,all.slice(a-1,b)]));
 }
 if(state.marks.length)groups.push(['marks','Закладки',state.marks]);
 const selected=String(sectionId)+(Number(topic)?'-'+topic:'');
 const errors=pool(all).filter(q=>q.result<0);
 return `<h1>Тесты</h1>${savedRun('quiz')}${savedRun('warm')}
 ${errors.length?btn(icon('repeat')+'Работа над ошибками · '+errors.length,'errors','yellow'):''}
 <section class="box flow">
 <label for="scope">Раздел или тема</label><select id="scope">
 ${groups.map(([key,label,ids])=>`<option value="${key}" ${key===selected?'selected':''}>${esc(label)} · ${pool(ids).length}</option>`).join('')}</select>
 <label for="kind">Тип вопросов</label><select id="kind"></select>
 <div id="coverage"></div>
 <label for="limit">Вопросов за подход</label><select id="limit"></select>
 ${btn('Начать тест'+icon('arrow'),'begin:quiz','full')}
 <p class="hint">Сначала новые вопросы, затем ошибки и повторение. Внутри подхода вопросы не повторяются.</p>
 </section>
 <div class="box flow"><h3>Разминка по Java</h3><p class="muted">5 вопросов из разных разделов. В приоритете ошибки и темы к повторению.</p>${btn(savedRun('warm')?'Продолжить разминку':'Начать разминку','warm','secondary')}</div>`;
}
function updateQuizOptions(){
 const ids=scope(), kind=$('#kind'), selected=kind.value;
 kind.innerHTML=Object.entries({all:'Все типы',...quizKinds}).map(([k,label])=>{
  const n=pool(ids,k).length;
  return n?`<option value="${k}" ${k===selected?'selected':''}>${label} · ${n}</option>`:'';
 }).join('');
 const items=pool(ids,kind.value);
 $('#coverage').innerHTML=coverage(items);
 $('#limit').innerHTML=[5,10,20,30,50].filter(n=>n<items.length).map(n=>`<option value="${n}" ${n===10?'selected':''}>${n}</option>`).join('')+`<option value="${items.length}" ${items.length<=10?'selected':''}>Все (${items.length})</option>`;
}
function draw(items,limit=items.length){
 const rank=q=>!q.result?0:q.result<0?1:due(q.id)?2:3;
 return shuffle(items).sort((a,b)=>rank(a)-rank(b)).slice(0,limit);
}
function prepareOrder(r){
 const id=r.ids[r.i], variant=r.variants[r.i];
 const last=Math.abs(outcomes(id)[variant])-1;
 const order=shuffle(get(id).tests[variant].options.map((_,i)=>i));
 if(order[last]===0){
  const shift=1+Math.floor(Math.random()*(order.length-1));
  order.push(...order.splice(0,shift));
 }
 r.order=order;
}
function startQuiz(items,mode='quiz',preferences){
 if(!items.length){note('Нет вопросов для повторения');return}
 start(mode,items.map(q=>q.id),items.map(q=>q.v),preferences);
}
function warm(){
 if(state.runs.warm&&!state.runs.warm.over)return go('run/warm');
 const candidates=sections.map(s=>shuffle(pool(s.ids)).sort((a,b)=>warmPriority(a)-warmPriority(b))[0]);
 startQuiz(shuffle(candidates).sort((a,b)=>warmPriority(a)-warmPriority(b)).slice(0,5),'warm');
}
function warmPriority(q){return q.result<0?0:due(q.id)?1:!q.result?2:3}
function go(url){if(location.hash==='#'+url)render();else location.hash=url}
function start(mode,ids,variants,preferences){
 if(mode==='quiz'&&!variants)return startQuiz(draw(pool(ids)));
 if(!ids.length)return;
 const existing=state.runs[mode];
 if(existing&&!existing.over&&!confirm('Заменить незаконченный подход «'+modes[mode]+'»? Прогресс по уже оценённым билетам сохранится.'))return;
 const origin=location.hash.slice(1).replace(/[^a-z0-9/]/gi,'');
 state.runs[mode]={ids:(variants||mode==='oral')?ids:shuffle(ids),i:0,missed:[],failed:[],origin:/^(s|q|marks|progress)(\/|$)/.test(origin)?origin:mode==='warm'?'home':mode==='oral'?'cards':mode};
 const run=state.runs[mode];
 if(variants){run.variants=variants;prepareOrder(run)}
 if(preferences){
  run.preferences=preferences;
  run.origin=preferences.origin;
 }
 save();go('run/'+mode);
}
function summary(mode,r,isTest){
 const good=r.ids.length-r.missed.length;
 const items=r.preferences?pool(r.preferences.ids,r.preferences.kind):isTest?pool(all):[];
 const remaining=items.filter(q=>!q.result).length;
 return `<h1>${modes[mode]}</h1><div class="box flow">
 <div class="score">${artSmall(r.missed.length?'basics':'mug')}<div><h2>${r.missed.length?'Подход завершён':'Всё получилось!'}</h2><p class="muted">${isTest?'Верных ответов':'Вспомнил самостоятельно'} · ${good} из ${r.ids.length}</p></div></div>
 ${bar(100*good/r.ids.length)}
 <p>${r.missed.length?'Вернись к сложным билетам и попробуй объяснить их своими словами.':isTest?'Все ответы в этом подходе верны. Проверь, сколько вопросов ещё осталось.':'Следующее повторение появится во вкладке «Прогресс».'}</p>
 ${r.missed.length?btn(icon('repeat')+(isTest?'Повторить ошибки':'Повторить сложные'),isTest?'retry:'+mode:'start:cards:'+r.missed):''}
 ${isTest?coverage(items):''}
 ${r.preferences&&remaining?btn('Дальше · '+questionCount(Math.min(remaining,r.preferences.limit)),'more','yellow'):''}
 ${link('Вернуться',r.origin,'secondary')}${mode==='warm'?btn('Ещё 5 вопросов','warm','yellow'):''}</div>
 ${r.missed.length?`<h3>Стоит разобрать</h3><div class="flow">${rows([...new Set(r.missed)])}</div>`:''}`;
}
const artSmall=id=>`<img alt="" width="55" src="./${id}.svg">`;
function session(mode){
 const r=state.runs[mode],isTest=mode==='quiz'||mode==='warm';
 if(!r)return setup(isTest?'quiz':'cards');
 if(r.over)return summary(mode,r,isTest);
 const id=r.ids[r.i],t=get(id),answered=r.pick!==undefined,correct=r.pick===0;
 const variant=r.variants?.[r.i]||0;
 const test=t.tests[variant],options=test.options;
 const snippet=test.sample?'<pre><code>'+highlight(test.sample)+'</code></pre>':test.snippet?'<pre><code>'+highlight(t.code.replace(t.gap[0],'▰▰▰')).replace('▰▰▰','<mark> ??? </mark>')+'</code></pre>':'';
 const head=`<div class="between">${back('Выйти',r.origin)}<strong>${modes[mode]} · ${r.i+1} / ${r.ids.length}</strong>${mark(id)}</div>
 <div class="box flow study"><div class="tag">${group(id).name} · Билет №${id}${isTest?' · '+quizKinds[test.kind]:''}</div>${bar(100*(r.i+Number(answered))/r.ids.length)}`;
 if(isTest)return head+`<div class="exam-prompt">${esc(t.q)}</div>
 <h2 class="focus-question">${esc(test.ask)}</h2>${snippet}
 ${r.order.map((v,i)=>`<button data-do="pick:${v}" class="choice ${answered?(v===0?'good':v===r.pick?'bad':''):''}" ${answered?'disabled':''}>
 <span class="number">${answered&&v===0?'✓':answered&&v===r.pick?'✕':'АБВ'[i]}</span><span>${esc(options[v])}</span></button>`).join('')}
 ${answered?`<div role="status" class="feedback flow ${correct?'good':'bad'}"><strong>${correct?'Верно!':'Правильный ответ — '+esc(options[0])}</strong><p>${esc(test.why)}</p></div>
 ${btn((r.i+1===r.ids.length?'К результатам':'Дальше')+icon('arrow'),'next')}
 <details><summary>Свериться с ответом из Word</summary><div class="flow">${answer(t)}</div></details>`:''}</div>`;
 return head+`<p class="question">${esc(t.q)}</p>${draft(t)}
 ${r.open?answer(t)+`<hr><strong>Получилось ответить?</strong><div class="controls">${btn('Повторить','grade:0','secondary')}${btn('Помню '+icon('yes'),'grade:1','yellow')}</div>`:
 btn('Показать '+(id>48?'решение':'ответ'),'flip')}</div>`;
}
function advance(r,mode){
 r.i++;
 r.over=r.i===r.ids.length;
 if(r.over&&mode==='warm')state.warmDay=day();
 delete r.pick;r.open=false;if(r.variants&&!r.over)prepareOrder(r);
 save();render();
}
function newToday(days){
 const fresh=all.filter(i=>!known(i)&&!due(i));
 const already=all.filter(i=>rec(i).first===day()).length;
 const count=days>0?Math.max(0,Math.ceil((fresh.length+already)/days)-already):fresh.length;
 return fresh.slice(0,count);
}
function progress(){
 const done=all.filter(known),review=all.filter(due),errors=pool(all).filter(x=>x.result<0);
 const tries=Object.values(state.records).reduce((n,r)=>n+r.tries,0);
 const score=Object.values(state.records).reduce((n,r)=>n+r.correct,0);
 const days=Date.parse(state.exam)/86400000-day();
 const newIds=all.filter(i=>!known(i)&&!due(i));
 const daily=newToday(days).length;
 const next=Math.min(...done.filter(x=>!due(x)).map(i=>rec(i).due));
 return `<h1>Прогресс</h1>
 <section class="box flow"><div class="stats">
 <div><b>${done.length}/72</b><span class="hint">Изучено</span></div>
 <div><b>${review.length}</b><span class="hint">Повторить</span></div>
 <div><b>${tries?Math.round(100*score/tries)+'%':'—'}</b><span class="hint">Точность</span></div></div>
 ${bar(pct(all))}<p class="hint">В тестах верно ${score} из ${tries}. Билет засчитывается после верных ответов на все его вопросы или отметки «Знаю» или «Помню». Прежние отметки сохранены.</p>
 ${coverage(pool(all))}
 ${review.length?btn('Повторить сегодня · '+review.length,'start:cards:'+review,'yellow'):next<Infinity?`<p>Ближайшее повторение — ${when(next)}.</p>`:link('Начать с карточек','cards')}
 ${errors.length?btn('Ошибки в тестах · '+errors.length,'errors','secondary'):''}</section>
 <div class="box flow"><h2>План до экзамена</h2>
 <label for="exam">Дата экзамена</label><input id="exam" type="date" value="${esc(state.exam)}">
 ${state.exam?`<p>${days<0?'Эта дата уже прошла. Выбери новую дату для расчёта плана.':!newIds.length?'Новых билетов не осталось. Закрепи изученное.':!daily?'План по новым билетам на сегодня выполнен.':(days===0?'Экзамен сегодня. Осталось разобрать ':'До экзамена '+total(days,'день','дня','дней')+'. Сегодня осталось разобрать ')+total(daily)+'.'}</p>
 ${days>=0&&daily?btn('Новые на сегодня · '+daily,'plan','secondary'):''}`: '<p class="hint">Укажи дату, чтобы распределить новые билеты по оставшимся дням.</p>'}
 <details><summary>Как устроены повторения</summary><p>Сначала попробуй воспроизвести ответ без подсказок. Сравни с разбором. Если не получилось, нажми «Повторить». Такой билет сразу вернётся в очередь на сегодня.</p><br>
 <p>Успех увеличивает интервал до 1, 3, 7, 14 и 30 дней. За один день можно подняться только на ступень. Это расписание тренажёра. Дата экзамена определяет темп новых билетов. Ошибки в тестах остаются в отдельном списке до верного ответа в тесте.</p><br>
 <a class="link" href="https://doi.org/10.1177/1529100612453266" target="_blank" rel="noopener">Обзор исследований методов обучения ↗</a></details></div>
 ${review.length?`<h3>Сегодня к повторению</h3><div class="flow">${rows(review)}</div>`:''}
 <div class="box flow"><h3>Перенос прогресса</h3><p class="muted">${storageOK?'Данные хранятся в этом браузере.':'Сохранение в этом браузере недоступно.'} Для другого устройства сохрани файл и загрузи его там. В нём будут и твои черновики. Незавершённые тренировки останутся на этом устройстве.</p><span id="offline" class="hint">${offlineReady?offlineMessage:""}</span>
 <div class="controls">${btn('Скачать прогресс','export','secondary')}${btn('Загрузить из файла','import','secondary')}</div>
 <input type="file" id="file" accept=".json,application/json" hidden></div>`;
}
function bookmarks(){
 return `${back()}<h1>Закладки</h1>${state.marks.length?
 `<div class="controls">${btn('Карточки','start:cards:'+state.marks,'secondary')}${btn('Тест по закладкам','start:quiz:'+state.marks)}</div><div class="flow">${rows(state.marks,'/marks')}</div>`:
 '<div class="box flow"><h3>Здесь появятся сохранённые билеты</h3><p>Нажми на значок закладки в списке или внутри билета. Собранные темы можно повторить вместе.</p>'+link('К разделам','home')+'</div>'}`;
}
function showResults(){
 const q=lastSearch.toLowerCase().trim().replace(/^№\s*/,'');
 const ids=all.filter(id=>!q||(/^\d+$/.test(q)?id===Number(q):
 [group(id).name,JSON.stringify(get(id))].join(' ').toLowerCase().includes(q)));
 $('#results').innerHTML=ids.length?rows(ids):'<p>Ничего не нашлось. Попробуй номер билета или другой термин.</p>';
}
function search(){
 modal.innerHTML=`<div class="between"><input type="search" aria-label="Поиск по билетам" id="search" placeholder="Номер, тема или фрагмент кода" value="${esc(lastSearch)}">${tool('close','Закрыть','close')}</div><div id="results" class="flow"></div>`;
 showResults();modal.showModal();$('#search').focus();
}
function transferData(){
 const {version,records,marks,drafts,exam,warmDay}=state;
 const url=URL.createObjectURL(new Blob([JSON.stringify({version,records,marks,drafts,exam,warmDay})],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='javaprep-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function restore(file){
 if(!file)return;
 try{
  if(file.size>5000000)throw Error();
  const data=JSON.parse(await file.text());
  const check=cond=>{if(!cond)throw Error()};
  check(data.version===1&&Array.isArray(data.marks)&&data.marks.every(i=>all.includes(i))&&
   typeof data.exam==='string'&&(!data.exam||/^\d{4}-\d{2}-\d{2}$/.test(data.exam)&&Number.isFinite(Date.parse(data.exam))));
  const res=empty();res.dark=state.dark;res.exam=data.exam;res.marks=[...new Set(data.marks)];
  if(Number.isInteger(data.warmDay))res.warmDay=data.warmDay;
  for(const [id,r] of Object.entries(data.records)){
   const {level,due,last,miss,tries,correct}=r;
   check(all.includes(+id)&&[level,due,last,tries,correct].every(n=>Number.isSafeInteger(n)&&n>=0)&&level<=5&&due<1e6&&correct<=tries&&typeof miss==='boolean');
   if(r.answers!==undefined)check(Array.isArray(r.answers)&&r.answers.every(x=>Number.isInteger(x)&&Math.abs(x)<=4));
   const answers=outcomes(+id,r);
   res.records[+id]={answers,level,due,last,review:r.review??(!level&&!miss),miss:answers.some(x=>x<0),tries,correct,first:Number.isSafeInteger(r.first)?r.first:last};
  }
  for(const [id,str] of Object.entries(data.drafts)){
   check(all.includes(+id)&&typeof str==='string');res.drafts[+id]=str;
  }
  if(confirm('Заменить текущий прогресс, закладки и черновики данными из файла? Незаконченные подходы будут закрыты.')){
   state=res;save();render();if(storageOK)note('Прогресс загружен');
  }
 }catch{note('Не удалось прочитать файл прогресса JavaPrep')}
}
const route=()=>location.hash.slice(1).split('/');
function render(stay=false){
 const [page,x,y]=route();
 if(modal.open)modal.close();
 labStep=0;
 const active=page==='run'?(['cards','oral'].includes(x)?'cards':'quiz'):page==='s'||page==='q'||!page?'home':page;
 header(active);
 let content;
 if(page==='s'&&sections[+x])content=section(sections[+x],sections[+x].topics[Number(y)-1]?Number(y):0);
 else if(page==='q'&&all.includes(+x))content=question(+x,/^(marks|s[0-4])$/.test(y)?y:'');
 else if(page==='quiz'||page==='cards')content=setup(page,x,y);
 else if(page==='run'&&Object.hasOwn(modes,x))content=session(x);
 else if(page==='progress')content=progress();
 else if(page==='marks')content=bookmarks();
 main.innerHTML=content?`<div class="narrow stack">${content}</div>`:home();
 document.title=(main.querySelector('h1,h2')?.textContent||'Подготовка к экзамену')+' · JavaPrep';
 if($('#kind'))updateQuizOptions();
 if(!stay)window.scrollTo(0,0);
}
function revealIfNeeded(el){
 const bottom=el.getBoundingClientRect().bottom;
 const viewport=window.innerHeight-(innerWidth<=800?94:20);
 if(bottom>viewport)window.scrollBy(0,Math.min(bottom-viewport,el.getBoundingClientRect().top-15));
}
document.addEventListener('click',async e=>{
 const item=e.target.closest('[data-do]');
 if(!item){
  if(e.target.closest('dialog a'))modal.close();
  if(e.target===modal){const box=modal.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close()}
  if(e.target.closest('a[href="#home"]')&&filter!==0){filter=0;if(location.hash==='#home')render()}
  return;
 }
 const [act,a,b]=item.dataset.do.split(':'),id=Number(a),mode=route()[1],r=state.runs[mode];
 switch(act){
 case 'search':search();break;
 case 'close':modal.close();break;
 case 'marks':go('marks');break;
 case 'theme':state.dark=!state.dark;save();header($('.top .saved')?'marks':$('nav .on')?.hash.slice(1));break;
 case 'filter':filter=id;render(true);break;
 case 'topic':go('s/'+a+'/'+b);break;
 case 'warm':warm();break;
 case 'oral':start('oral',[...shuffle(all.slice(0,48)).slice(0,2),shuffle(all.slice(48))[0]]);break;
 case 'begin':
  if(a==='quiz'){
   const prefs={ids:scope(),kind:$('#kind').value,limit:+$('#limit').value,origin:'quiz/'+$('#scope').value.replace('-','/')};
   startQuiz(draw(pool(prefs.ids,prefs.kind),prefs.limit),'quiz',prefs);
  }
  else start(a,pick(scope()).slice(0,+$('#limit').value));
  break;
 case 'more':{
  const prefs=r.preferences;
  startQuiz(draw(pool(prefs.ids,prefs.kind).filter(q=>!q.result),prefs.limit),'quiz',prefs);
  break;
 }
 case 'errors':startQuiz(shuffle(pool(all).filter(x=>x.result<0)));break;
 case 'retry':startQuiz(shuffle(state.runs[a].failed));break;
 case 'plan':{
  start('cards',newToday(Date.parse(state.exam)/86400000-day()));break;
 }
 case 'start':start(a,b.split(',').map(Number));break;
 case 'rate':rate(id,!!+b);{
  const open=[...document.querySelectorAll('details')].map(d=>d.open);
  const y=scrollY;render(true);
  document.querySelectorAll('details').forEach((el,i)=>el.open=open[i]);
  window.scrollTo(0,y);
 }note(+b?'Следующий повтор — '+when(rec(id).due):'В очереди на сегодня');break;
 case 'mark':{
  const was=state.marks.includes(id);
  state.marks=was?state.marks.filter(x=>x!==id):[...state.marks,id];save();
  document.querySelectorAll('[data-do="mark:'+id+'"]').forEach(el=>el.outerHTML=mark(id));
  if(route()[0]==='marks')main.innerHTML='<div class="narrow stack">'+bookmarks()+'</div>';
  if(!modal.open)note(was?'Закладка удалена':'Билет сохранён');
  break;
 }
 case 'lab':{
  const node=item.closest('.lab'),y=node.getBoundingClientRect().top;
  labStep=id;node.outerHTML=lab(route()[0]==='q'?+route()[1]:r.ids[r.i]);
  window.scrollBy(0,$('.lab').getBoundingClientRect().top-y);
  break;
 }
 case 'copy':
  try{await navigator.clipboard.writeText(get(id).code);note('Код скопирован')}
  catch{const range=document.createRange();range.selectNodeContents(item.parentElement.nextElementSibling);getSelection().removeAllRanges();getSelection().addRange(range);note('Код выделен для копирования')}
  break;
 case 'gap':checkGap(get(+route()[1]),id);break;
 case 'pick':
  if(r.pick!==undefined||r.over)break;
  r.pick=id;
  if(id!==0){
   r.missed.push(r.ids[r.i]);
   r.failed.push({id:r.ids[r.i],v:r.variants[r.i]});
  }
  rate(r.ids[r.i],id===0,true,r.variants[r.i],r.order.indexOf(0));render(true);revealIfNeeded($('[data-do="next"]'));break;
 case 'next':if(r.pick!==undefined)advance(r,mode);break;
 case 'flip':{
  r.open=true;save();
  const node=document.createElement('div');
  node.innerHTML=session(mode);
  const old=$('#draft')?.closest('details');
  if(old)node.querySelector('details').replaceWith(old);
  $('.narrow').replaceChildren(...node.children);
  revealIfNeeded($('.original'));
  break;
 }
 case 'grade':
  if(!r.open||r.over)break;
  if(!id)r.missed.push(r.ids[r.i]);
  rate(r.ids[r.i],!!id);advance(r,mode);break;
 case 'export':transferData();break;
 case 'import':$('#file').click();break;
 }
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='search'){lastSearch=el.value;showResults()}
 if(el.id==='draft'){state.drafts[el.dataset.id]=el.value;save()}
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='scope'||el.id==='kind'){if($('#kind'))updateQuizOptions();else $('#limit').innerHTML=amounts(scope())}
 if(el.id==='exam'){state.exam=el.value;save();render(true)}
 if(el.id==='file'){restore(el.files[0]);el.value=''}
});
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!modal.open)search()}
});
modal.addEventListener('close',()=>{modal.replaceChildren()});
window.addEventListener('hashchange',()=>render());
render();
if('serviceWorker' in navigator && location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
   offlineReady=true;if($('#offline'))$('#offline').textContent=offlineMessage;
 }).catch(()=>{if($('#offline'))$('#offline').textContent='Офлайн-копия недоступна.'});
}
