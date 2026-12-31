/* Caminho da Palavra — movimentos discretos e acessíveis (2027) */
(()=>{
  'use strict';
  const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const selector=[
    '.hero-copy','.hero-art','.welcome-strip','.section-block','.today-card',
    '.page-intro','.calendar-card','.plan-day-list','.plan-note',
    '.book-grid > *','.journal-paper','.journal-sidecard','.prayer-stage',
    '.closing-quote'
  ].join(',');
  const seen=new WeakSet();
  let observer=null;
  if(!reduceMotion&&'IntersectionObserver'in window){
    observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          entry.target.classList.add('cw-visible');
          observer.unobserve(entry.target);
        }
      });
    },{threshold:.12,rootMargin:'0px 0px -28px 0px'});
  }
  function scan(root){
    if(!root)return;
    const items=[];
    if(root.nodeType===1&&root.matches&&root.matches(selector))items.push(root);
    if(root.querySelectorAll)items.push(...root.querySelectorAll(selector));
    items.forEach((el,index)=>{
      if(seen.has(el))return;
      seen.add(el);
      if(reduceMotion||!observer){el.classList.add('cw-visible');return;}
      el.classList.add('cw-reveal');
      el.style.setProperty('--cw-delay',Math.min(index%5,4)*65+'ms');
      observer.observe(el);
    });
  }
  scan(document);
  if('MutationObserver'in window){
    const mutations=new MutationObserver(records=>{
      records.forEach(record=>{
        if(record.type==='childList')record.addedNodes.forEach(node=>{if(node.nodeType===1)scan(node);});
        else if(record.type==='attributes')scan(record.target);
      });
    });
    mutations.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  }
})();
