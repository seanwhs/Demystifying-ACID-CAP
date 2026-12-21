const $=s=>document.querySelector(s),app=$("#app");
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const CARDS=`Atomicity|All of a transaction's changes happen, or none do.
Consistency (ACID)|A transaction keeps the database's invariants intact.
Isolation|Concurrent transactions behave as if they did not interfere; the strictest form equals serial execution.
Durability|Committed data survives a crash.
MVCC|Multi-Version Concurrency Control: keeps row versions so readers and writers need not block each other.
WAL|Write-Ahead Log: changes are logged durably before data pages are written.
Dirty read|Reading another transaction's uncommitted data.
Non-repeatable read|Re-reading a row gives a different value because another transaction committed.
Phantom read|Re-running a query returns a different set of rows.
Write skew|Two transactions read overlapping data, write different rows, and together break an invariant.
CAP theorem|During a network partition, a system must give up either consistency or availability.
PACELC|If Partitioned, choose A or C; Else, choose Latency or Consistency.
BASE|Basically Available, Soft state, Eventual consistency.
Saga|A chain of local transactions, undone by compensating actions on failure.
Transactional outbox|Write the event in the same transaction as the data, then relay it.
Raft|A consensus algorithm with an elected leader and majority-replicated log.
CRDT|A data type whose replicas merge to the same state without coordination.
Vector clock|Per-node counters that reveal whether events are ordered or concurrent.`.split("\n").map(l=>l.split("|"));
// question | correct | wrong | wrong
const QUIZ=`1|A credit fails after the debit ran in one transaction. What happens?|The debit is rolled back|The debit stays|The credit is retried forever
2|Which level does PostgreSQL's REPEATABLE READ really provide?|Snapshot Isolation|Serializable|Read Uncommitted
2|Which anomaly does Snapshot Isolation still allow?|Write skew|Dirty read|Non-repeatable read
2|How does PostgreSQL implement SERIALIZABLE?|Serializable Snapshot Isolation|One global lock|Two-phase commit
1|Which setting, if off, can weaken durability?|synchronous_commit|autovacuum|work_mem
3|During a partition, a CP system will|Refuse some requests to stay consistent|Answer everything with stale data|Repair the network
4|Without a partition, PACELC says you trade|Latency against consistency|Availability against partition tolerance|Cost against durability
4|How does a saga undo completed steps?|Compensating transactions|A database rollback|Deleting the logs
4|What problem does the outbox solve?|Updating data and publishing an event reliably|Slow queries|Leader election
5|How many failed nodes can a 5-node Raft cluster tolerate?|2|3|4
3|Concurrent vector clocks mean|Neither write happened before the other|The later timestamp wins|The writes are identical
6|CRDT replicas that saw the same updates will|Hold the same state|Need a leader to agree|Keep only the first write
5|When is a Raft log entry committed by the leader?|Once a majority has stored it|As soon as the leader writes it|Only after every node has it
5|What must a Raft candidate win to become leader?|Votes from a majority|The newest timestamp|A vote from the old leader
6|How does a G-Counter merge two replicas?|Takes the maximum for each node|Adds both totals|Keeps the latest write
7|What links spans from different services into one trace?|A propagated trace ID|A shared database|Matching log file names
8|What gives a Firecracker microVM stronger isolation than a container?|Its own guest kernel|A bigger memory limit|A private Docker network
9|A 99.9% availability target allows about how much downtime in 30 days?|43 minutes|4 minutes|7 hours
10|What should an assistant do when its embeddings are known to be stale?|Say it cannot answer reliably|Answer with full confidence|Delete the source data
11|In Cedar, a permit and a forbid both match. The result is|Deny|Allow|Whichever was written last
11|What does mutual TLS add to ordinary TLS?|The client also proves its identity|Faster encryption|No need for certificates`.split("\n").map(l=>l.split("|"));
const store={get(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const parse=h=>new DOMParser().parseFromString(h,"text/html").body;
const MODES={book:"Reading",lab:"Workbook",tut:"Tutorial"};
function enhance(body,n,mode){if(mode!="lab")return;
 body.querySelectorAll("h2").forEach(h=>{if(!h.textContent.startsWith("Worked Answer"))return;
  const d=document.createElement("details"),t=document.createElement("summary");t.textContent=h.textContent+" (try the lab first)";d.append(t);
  while(h.nextElementSibling&&!/^H[12]$/.test(h.nextElementSibling.tagName))d.append(h.nextElementSibling);h.replaceWith(d)});
 let tick=false;const done=store.get("checks");
 [...body.children].forEach(el=>{if(/^H[12]$/.test(el.tagName))tick=/Checklist/.test(el.textContent);
  else if(tick)el.querySelectorAll("li").forEach(li=>{const k=n+":"+li.textContent.trim(),l=document.createElement("label"),b=document.createElement("input");
   b.type="checkbox";b.checked=!!done[k];b.onchange=()=>{const d=store.get("checks");d[k]=b.checked;store.set("checks",d)};
   l.append(b," ",...li.childNodes);li.append(l);li.className="check"})})}
function search(term){const t=term.trim().toLowerCase();if(!t)return;
 const hits=BOOK.flatMap((c,i)=>Object.keys(MODES).map(m=>{const x=parse(c[m]||"").textContent,at=x.toLowerCase().indexOf(t);
  return at<0?null:{i,m,c,s:x.slice(Math.max(0,at-60),at+100)}})).filter(Boolean);
 $("#tools").hidden=true;$("#pager").innerHTML="";const b=$("#body");b.innerHTML=`<h2></h2>`;b.firstChild.textContent=hits.length?`Results for “${term}”`:`No match for “${term}”. Try a shorter word.`;
 hits.forEach(h=>{const a=document.createElement("button"),p=document.createElement("p");a.className="opt";a.textContent=`${h.c.title} (${MODES[h.m]})`;p.textContent=h.s;a.onclick=()=>views.learn(h.i,h.m);b.append(a,p)})}
const views={
learn(n,mode="book"){const c=BOOK[n]||BOOK[0];n=BOOK.indexOf(c);const done=store.get("done");
 app.innerHTML=`<div class="row"><select id="pick" aria-label="Topic">${BOOK.map((b,i)=>`<option value="${i}">${done[i]?"✓ ":""}${b.title}</option>`).join("")}</select><input id="find" type="search" placeholder="Search all topics, then press Enter" aria-label="Search"></div><div id="tools"><div class="row" id="modes"></div><div class="row"><select id="toc" aria-label="Jump to section"></select><button id="done"></button></div></div><article id="body"></article><div class="row" id="pager"></div>`;
 const draw=()=>{const body=$("#body");body.innerHTML=c[mode];enhance(body,n,mode);
  [...$("#modes").children].forEach(b=>b.setAttribute("aria-pressed",b.value==mode));
  const hs=[...body.querySelectorAll("h2")],toc=$("#toc");toc.hidden=!hs.length;toc.innerHTML="<option>Jump to a section</option>";
  hs.forEach((h,i)=>toc.add(new Option(h.textContent,i)));toc.onchange=()=>hs[toc.value]?.scrollIntoView()};
 Object.entries(MODES).forEach(([k,label])=>{if(!c[k])return;const b=document.createElement("button");b.value=k;b.textContent=label;b.onclick=()=>{mode=k;draw()};$("#modes").append(b)});
 const mark=()=>$("#done").textContent=store.get("done")[n]?"Completed ✓ (undo)":"Mark topic as done";
 $("#done").onclick=()=>{const d=store.get("done");d[n]=!d[n];store.set("done",d);mark()};mark();
 $("#pick").value=n;$("#pick").onchange=e=>location.hash="learn/"+e.target.value;$("#find").onchange=e=>search(e.target.value);draw();
 $("#pager").innerHTML=(n?`<a href="#learn/${n-1}">Previous topic</a>`:"")+(n<BOOK.length-1?`<a href="#learn/${n+1}">Next topic</a>`:"")},
cards(){const paras=BOOK.flatMap(c=>[...parse(c.book).querySelectorAll("p")].map(p=>({c,p,b:p.querySelector("strong")})).filter(x=>x.b));
 const flat=e=>e.textContent.replace(/\s+/g," ").trim();
 const decks={"Core ideas":CARDS,
  "Glossary":paras.filter(x=>x.c.title=="Glossary").map(({p,b})=>[flat(b),flat(p).slice(flat(b).length).trim()]),
  "Common misconceptions":paras.filter(x=>/Misconception —/.test(flat(x.b))).map(({p,b})=>{const rest=p.parentElement.cloneNode(true);rest.querySelector("strong").remove();return [flat(b).split("—").slice(1).join("—").trim(),flat(rest)]})};
 let d=CARDS,i=0,back=false;
 app.innerHTML=`<h1>Flash cards</h1><div class="row"><select id="deck" aria-label="Deck">${Object.entries(decks).map(([k,v])=>`<option value="${k}">${k} (${v.length})</option>`).join("")}</select></div><button class="flash" id="f"></button><div class="row"><button id="p">Previous</button><button id="x">Next</button><button id="s">Shuffle</button><span id="c"></span></div>`;
 const draw=()=>{$("#f").textContent=d[i][+back];$("#f").classList.toggle("back",back);$("#f").classList.toggle("long",d[i][+back].length>120);$("#c").textContent=`${i+1} of ${d.length}. Select the card to flip it.`};
 const go=k=>{i=(i+k+d.length)%d.length;back=false;draw()};
 $("#deck").onchange=e=>{d=decks[e.target.value];i=0;go(0)};
 $("#f").onclick=()=>{back=!back;draw()};$("#p").onclick=()=>go(-1);$("#x").onclick=()=>go(1);$("#s").onclick=()=>{d=shuffle(d);i=0;go(0)};draw()},
quiz(pick){let qs,i,score;
 const start=ch=>{qs=shuffle(QUIZ.filter(q=>ch===""||q[0]==ch));if(ch==="")qs=qs.slice(0,10);i=score=0;draw()};
 const draw=()=>{const box=$("#box");if(i==qs.length){box.innerHTML=`<h2>You scored ${score} of ${i}</h2><button id="again">Try again</button>`;$("#again").onclick=()=>start($("#ch").value);return}
  const [ch,q,ok,...no]=qs[i];box.innerHTML=`<p>Question ${i+1} of ${qs.length}</p><h2>${q}</h2><div id="o"></div><p id="r" aria-live="polite"></p><button id="x" hidden>Next question</button>`;
  shuffle([ok,...no]).forEach(t=>{const b=document.createElement("button");b.className="opt";b.textContent=t;$("#o").append(b);
   b.onclick=()=>{[...$("#o").children].forEach(k=>{k.disabled=true;if(k.textContent==ok)k.classList.add("right")});
    if(t==ok)score++;else b.classList.add("wrong");$("#r").innerHTML=(t==ok?"Correct.":"Not quite. The correct answer is outlined.")+` <a href="#learn/${ch}">Review chapter ${ch}</a>`;$("#x").hidden=false}});
  $("#x").onclick=()=>{i++;draw()}};
 app.innerHTML=`<h1>Quiz</h1><select id="ch" aria-label="Chapter"><option value="">Mixed, 10 questions</option>${[...new Set(QUIZ.map(q=>+q[0]))].sort((a,b)=>a-b).map(n=>`<option value="${n}">${BOOK[n].title}</option>`).join("")}</select><div id="box"></div>`;
 $("#ch").onchange=e=>start(e.target.value);start("")},
game(){const R=[["Transfer $500 between accounts",1],["Withdraw the last $80 at an ATM",1],["Reserve the final concert seat",1],["Change account permissions",1],["Show the product catalogue",0],["Add a like to a post",0],["Add an item to a shopping cart",0],["Show yesterday's spending chart",0]];
 let score,lives,cur,cut,timer;
 app.innerHTML=`<h1>Partition panic</h1><p>You run Nimbus Bank's replicas. When the link is up, serve everything. When it is cut, <b>reject</b> requests that must be consistent (money, scarce stock, permissions) and <b>serve</b> those that can tolerate stale data. You have 3 lives and the clock gets faster.</p><p class="link" id="l"></p><div class="req" id="q" aria-live="polite">Ready?</div><div class="row"><button id="y" disabled>Serve</button><button id="n" disabled>Reject</button><button id="go">Start game</button><span id="s"></span></div>`;
 const q=$("#q"),lock=v=>{$("#y").disabled=$("#n").disabled=v;$("#go").hidden=!v};
 const next=msg=>{if(!q.isConnected)return;if(!lives){lock(true);q.textContent=`${msg} Game over. You scored ${score}.`;return}
  cur=R[Math.random()*R.length|0];cut=Math.random()<.6;$("#l").textContent=cut?"Network link: CUT":"Network link: up";$("#l").classList.toggle("cut",cut);
  q.textContent=(msg?msg+" Next: ":"")+cur[0];$("#s").textContent=`Score ${score}, lives ${lives}`;
  timer=setTimeout(()=>answer(null),Math.max(2500,7000-score*250))};
 const answer=serve=>{clearTimeout(timer);if(!q.isConnected)return;const want=!(cut&&cur[1]),good=serve===want;good?score++:lives--;
  next(good?"Right.":`${serve===null?"Timed out.":"Wrong."} ${want?(cut?"Stale data is acceptable there, so serve it.":"The link was up, so serve it."):"That needs consistency, so reject during a partition."}`);$("#s").textContent=`Score ${score}, lives ${lives}`};
 $("#y").onclick=()=>answer(true);$("#n").onclick=()=>answer(false);
 $("#go").onclick=()=>{score=0;lives=3;lock(false);next("")}}};
function route(){const [v,n]=(location.hash.slice(1)||"learn/0").split("/");
 if(!views.hasOwnProperty(v)){const el=document.getElementById(v);if(el)return el.scrollIntoView();if(app.children.length)return}
 (views[v]||views.learn)(+n||0);scrollTo(0,0);
 document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("on",a.hash.slice(1).split("/")[0]==(views[v]?v:"learn")))}
addEventListener("hashchange",route);route();
