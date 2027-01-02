'use strict';
(()=>{
  const key='chem-language';
  const locales={ja:{},zh:null,en:null},pending={};
  const html=document.documentElement;
  const names={ja:'日本語',zh:'中文',en:'English'};
  const tags={ja:'ja',zh:'zh-Hans',en:'en'};
  const saved=()=>{
    try {const v=sessionStorage.getItem(key);return Object.hasOwn(tags,v)?v:'ja'}catch{return 'ja'}
  };
  // Only carry a language choice through navigation within this visit.
  const navigation=performance.getEntriesByType('navigation')[0]?.type;
  if(navigation!=='reload' && navigation!=='back_forward' &&
     !document.referrer.startsWith(location.origin+'/')){
    try{sessionStorage.removeItem(key)}catch{}
  }
  const hasJP=/[ぁ-ヿ一-鿿]/;
  let active='ja',requested=saved(),ready=false;
  const originals=new WeakMap();
  const norm=s=>s.trim().replace(/\s+/g,' ');
  const get=s=>{const table=locales[active],k=norm(s);return table&&Object.hasOwn(table,k)?table[k]:undefined};
  const local=(zh,en)=>active==='zh'?zh:en;
  function translate(raw){
    if(!raw||active==='ja'||(!hasJP.test(raw)&&!get(raw)))return raw;
    const s=raw.trim(),value=get(s)??dynamic(s);
    if(!value)return raw;
    return raw.slice(0,raw.indexOf(s))+value+raw.slice(raw.indexOf(s)+s.length);
  }
  function dynamic(s){
    let m;
    if(m=s.match(/^第(\d+)版$/))return local("第 "+m[1]+" 版","Version "+m[1]);
    if(m=s.match(/^(\d+)個$/))return m[1]+local(' 个',m[1]==='1'?' atom':' atoms');
    if(m=s.match(/^(\[[\d−-]+\]) 方向$/))return m[1]+local(' 方向',' direction');
    if(m=s.match(/^第(\d+)層 (.+)$/))return local('第 '+m[1]+' 层','Layer '+m[1])+' '+m[2];
    if(m=s.match(/^(\d+)層$/))return m[1]+local(' 层',m[1]==='1'?' layer':' layers');
    if(m=s.match(/^(六方|立方)最密充填 (\d+)層$/))return translate(m[1]+'最密充填')+' · '+translate(m[2]+'層');
    if(m=s.match(/^(.+)、(\d+)配位$/))return translate(m[1])+' · '+translate(m[2]+'配位');
    if(m=s.match(/^(.+)の(構造|単位格子|積層|繰り返し|立体模型|配位数)$/))return translate(m[1])+' · '+translate(m[2]);
    if(s.length>'赤い球が中心原子。'.length&&s.startsWith('赤い球が中心原子。'))return translate('赤い球が中心原子。')+' '+translate(s.substring('赤い球が中心原子。'.length));
    if(m=s.match(/^(0 より大|\d\.\d+) ～ ([\d.]+) 未満$/))return (m[1]==='0 より大'?'0 < ':m[1]+' ≤ ')+'r/R < '+m[2];
    if(m=s.match(/^(.+)を拡大$/))return local('放大','Enlarge ')+translate(m[1]);
    if(m=s.match(/^エポキシドの(.+)$/))return local('环氧化物的','Epoxide · ')+translate(m[1]);
    if(m=s.match(/^Michael 付加・(.+)$/))return local('迈克尔加成','Michael addition')+' · '+translate(m[1]);
    if(m=s.match(/^全(\d+)件を見る$/))return local('查看全部 '+m[1]+' 项','Show all '+m[1]);
    if(m=s.match(/^(全|検索結果\s*)(\d+) 件$/))return local('共 '+m[2]+' 项',m[2]+(m[2]==='1'?' result':' results'));
    if(m=s.match(/^([\d /]+) 件$/))return m[1]+local(' 项',' items');
    if(m=s.match(/^(.+)の解説$/))return local(translate(m[1])+'的说明','Explanation of '+translate(m[1]));
    if(m=s.match(/^(.+)の構造式$/))return local(translate(m[1])+'的结构式','Structure of '+translate(m[1]));
    if(m=s.match(/^(\d+)配位の断面を見る$/))return local('查看 '+m[1]+' 配位截面','Section for CN '+m[1]);
    if(m=s.match(/^(\d+)配位( → (\d+)配位)?$/))return local(m[1]+' 配位','CN '+m[1])+(m[3]?' → '+local(m[3]+' 配位','CN '+m[3]):'');
    if(m=s.match(/^紫色の陰イオンが(\d+)個近づき、配置が変わる。$/))return local(m[1]+' 个紫色阴离子靠近，改变了配位构型。','The geometry changes as '+m[1]+' purple anion'+(m[1]==='1'?' approaches.':'s approach.'));
    if(m=s.match(/^酢酸の (.+) が反応し、エタノールは (.+) mol 残る。$/))return local('乙酸反应了 '+m[1]+'，剩余乙醇 '+m[2]+' mol。',m[1]+' of the acetic acid reacts, leaving '+m[2]+' mol of ethanol.');
    if(m=s.match(/^空隙に入る最大半径 \/ 母体球の半径 = (.+)$/))return local('最大间隙球半径 / 母体球半径','Largest interstitial radius / host sphere radius')+' = '+m[1];
    for(const sep of [' | ','　','｜','\n',' → ']){
      if(s.includes(sep))return s.split(sep).map(translate).join(sep==='｜'?' · ':sep);
    }
    if(m=s.match(/^([＋→⇌] )(.+)$/))return m[1]+translate(m[2]);
    return s;
  }
  function record(node,prop,value,set){
    if(!value)return;
    let prev=originals.get(node);
    const before=prev?.[prop];
    const source=before?.out===value ? before.source:value;
    const out=translate(source);
    if(out!==source){
      if(!prev){prev={};originals.set(node,prev)}
      prev[prop]={source,out};
    }else if(before)delete prev[prop];
    if(out!==value)set(out);
  }
  const skip='script,style,noscript,textarea,[data-no-i18n],#site-language,code';
  const attrs=['title','aria-label','placeholder','alt','label','aria-valuetext'];
  function text(node){
    if(node.parentElement?.closest(skip))return;
    record(node,'data',node.data,v=>node.data=v);
  }
  function attributes(n){
    if(n.matches(skip))return;
    for(const a of attrs)if(n.hasAttribute(a))record(n,a,n.getAttribute(a),v=>n.setAttribute(a,v));
  }
  function walk(root){
    if(root.nodeType===3){text(root);return}
    if(root.nodeType!==1||root.closest(skip))return;
    attributes(root);
    const it=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    for(let n=it.nextNode();n;n=it.nextNode())n.nodeType===3?text(n):attributes(n);
  }
  const observer=new MutationObserver(records=>{
    observer.disconnect();
    try{
      for(const r of records){
        if(!r.target.isConnected)continue;
        if(r.type==='attributes')attributes(r.target);
        else if(r.type==='characterData')text(r.target);
        else for(const n of r.addedNodes)if(n.isConnected)walk(n);
      }
    }finally{watch()}
  });
  function watch(){
    observer.observe(html,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs});
  }
  const bar=document.createElement('div'),tools=document.createElement('div');
  tools.className='site-toolbar';
  bar.id='site-language';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','言語 / 语言 / Language');
  for(const code of ['ja','zh','en']){
    const b=document.createElement('button');
    b.type='button';b.lang=tags[code];b.dataset.language=code;
    b.textContent=names[code];
    // Share the in-flight request with the click, including touch and keyboard.
    const warm=()=>{if(!locales[code])load(code).catch(()=>{})};
    b.addEventListener('pointerenter',warm);
    b.addEventListener('pointerdown',warm);
    b.addEventListener('focus',warm);
    b.addEventListener('click',()=>switchTo(code,true));
    bar.append(b);
  }
  function mark(){
    for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.language===requested));
  }
  function load(code){
    if(locales[code])return Promise.resolve();
    return pending[code]??=fetch('/assets/locale-'+code+'.json?v=496163ce6255')
      .then(r=>{if(!r.ok)throw Error();return r.json()})
      .then(d=>{locales[code]=d}).finally(()=>delete pending[code]);
  }
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let transition, fade, revision=0;
  motion.addEventListener('change',()=>{
    if (!motion.matches) {transition?.skipTransition();fade?.cancel()}
  });
  async function switchTo(code,persist){
    if(!Object.hasOwn(tags,code))return;
    requested=code;
    mark();
    const request=++revision;
    transition?.skipTransition();
    fade?.cancel();
    bar.setAttribute('aria-busy','true');
    tools.querySelector('.site-language-error')?.remove();
    try{await load(code)}catch{
      if(request!==revision)return;
      bar.setAttribute('aria-busy','false');
      requested=active;
      mark();
      const error=document.createElement('div');
      error.className='site-language-error';error.setAttribute('role','alert');
      error.textContent=code==='zh'?'语言包加载失败，请重试。':'Unable to load English. Please try again.';
      tools.append(error);return;
    }
    if(request!==revision)return;
    if(persist)try{sessionStorage.setItem(key,code)}catch{}
    bar.setAttribute('aria-busy','false');
    if(ready&&code===active)return;
    // Load the dictionary first. Only animate explicit switches, never initial
    // navigation. A newer selection can supersede a pending snapshot.
    if (persist && ready && motion.matches && document.startViewTransition) {
      const next=document.startViewTransition(()=>{
        if (request===revision && active!==code) applyLanguage(code);
      });
      transition=next;
      next.ready.catch(()=>{}); // Skipping an in-flight transition rejects ready.
      const clear=()=>{if (transition===next) transition=null};
      next.finished.then(clear,clear);
    } else {
      applyLanguage(code);
      if (persist && motion.matches) {
        fade=document.querySelector('main')?.animate?.([{opacity:.85},{opacity:1}],{duration:160,easing:'ease-out'});
      }
    }
  }
  function applyLanguage(code){
    // Keep the same passage in view if translation changes the height above it.
    const passage=scrollY>innerHeight/2
      ? document.elementFromPoint(innerWidth/2,innerHeight*.25)?.closest('p,h2,h3,li,figure,[data-formula],section')
      : null;
    const before=passage?.getBoundingClientRect().top;
    const first=!ready;
    ready=true;active=code;
    observer.disconnect();
    html.lang=tags[code];
    if(!first||code!=='ja'){
      walk(html);
      document.dispatchEvent(new CustomEvent('chem-language',{detail:code}));
      walk(html);
    }
    if(!first||code!=='ja')watch();
    if (!first && passage?.getClientRects().length) {
      window.scrollBy({top:passage.getBoundingClientRect().top-before,behavior:'instant'});
    }
    if(first&&location.hash&&!history.state?.guideSearch&&code!=='ja'){
      const anchor=document.getElementById(location.hash.slice(1));
      if(anchor&&anchor.getClientRects().length&&!location.search.includes('locate='))anchor.scrollIntoView({block:'start'});
    }
  }
  // Keep search and point-and-click navigation based on the same source
  // keys. Only extend matches, leaving the chapter's ranking untouched.
  function search(hits,entries,value){
    if(active==='ja'||!value.trim())return hits;
    const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\-·,，、]/g,'');
    const words=value.trim().split(/\s+/).map(clean);
    const seen=new Set(hits.map(e=>e.href));
    const extra=entries.filter(e=>{
      if(seen.has(e.href))return false;
      const label=clean([e.title,e.label,e.group,e.chapter].filter(Boolean).map(translate).join(' '));
      if(!words.every(w=>label.includes(w)))return false;
      seen.add(e.href);return true;
    });
    return hits.concat(extra);
  }
  window.ChemLanguage={translate,search,get language(){return active},
    original:el=>Array.from(el.childNodes,n=>originals.get(n)?.data?.source??n.textContent).join('')};
  const nav=document.querySelector('main > .lesson-head,main > nav:first-child, .wrap > .home-link');
  if(nav){nav.before(tools);tools.append(nav)}else document.body.prepend(tools);
  tools.append(bar);switchTo(requested,false);
  window.addEventListener('pageshow',e=>{if(e.persisted&&saved()!==requested)switchTo(saved(),false)});
})();
