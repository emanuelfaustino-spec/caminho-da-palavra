/* Caminho da Palavra — livro vivo e movimentos de página */
(()=>{
  'use strict';

  function buildOpenBible(){
    const host=document.querySelector('.open-book-art');
    if(!host||host.dataset.cwBible==='ready')return;
    host.dataset.cwBible='ready';
    host.classList.add('cw-open-bible');
    host.innerHTML='<svg viewBox="0 0 760 480" role="img" aria-label="Bíblia aberta com páginas manuscritas" xmlns="http://www.w3.org/2000/svg">'+
      '<defs>'+
        '<linearGradient id="cw-cover" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#34483d"/><stop offset=".5" stop-color="#24382f"/><stop offset="1" stop-color="#172b24"/></linearGradient>'+
        '<linearGradient id="cw-page-left" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fffdf5"/><stop offset=".55" stop-color="#f1e8d6"/><stop offset="1" stop-color="#d9cbb2"/></linearGradient>'+
        '<linearGradient id="cw-page-right" x1="1" y1="0" x2=".1" y2="1"><stop stop-color="#fffdf8"/><stop offset=".55" stop-color="#f0e6d3"/><stop offset="1" stop-color="#d5c4a8"/></linearGradient>'+
        '<linearGradient id="cw-gilt" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e7d5ad"/><stop offset=".48" stop-color="#a98a58"/><stop offset="1" stop-color="#dfc99e"/></linearGradient>'+
        '<radialGradient id="cw-light"><stop stop-color="#f0d9ad" stop-opacity=".5"/><stop offset="1" stop-color="#f0d9ad" stop-opacity="0"/></radialGradient>'+
        '<filter id="cw-soft-shadow" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="13"/></filter>'+
        '<clipPath id="cw-left-clip"><path d="M95 142 C166 101 263 111 365 166 L365 371 C263 323 171 317 96 349Z"/></clipPath>'+
        '<clipPath id="cw-right-clip"><path d="M365 166 C468 111 571 101 665 142 L664 349 C571 317 468 323 365 371Z"/></clipPath>'+
      '</defs>'+
      '<ellipse cx="380" cy="395" rx="285" ry="41" fill="#17231d" opacity=".2" filter="url(#cw-soft-shadow)"/>'+
      '<ellipse cx="380" cy="384" rx="280" ry="33" fill="url(#cw-light)"/>'+
      '<g class="cw-book-body">'+
        '<path d="M72 149 Q213 85 369 158 L369 393 Q218 330 81 371Z" fill="url(#cw-cover)" stroke="#15281f" stroke-width="5"/>'+
        '<path d="M368 158 Q530 85 686 149 L678 371 Q527 330 368 393Z" fill="url(#cw-cover)" stroke="#15281f" stroke-width="5"/>'+
        '<path d="M81 143 Q218 82 368 152 L368 379 Q223 318 82 357Z" fill="none" stroke="url(#cw-gilt)" stroke-width="2.1" opacity=".7"/>'+
        '<path d="M368 152 Q526 82 677 143 L676 357 Q522 318 368 379Z" fill="none" stroke="url(#cw-gilt)" stroke-width="2.1" opacity=".7"/>'+
        '<path d="M355 154 Q368 147 381 154 L381 392 Q368 384 355 392Z" fill="#1a2b23"/>'+
        '<path d="M366 157 Q375 154 381 159 L381 383 Q374 379 366 383Z" fill="#b18f5c" opacity=".6"/>'+
      '</g>'+
      '<g class="cw-book-pages">'+
        '<path d="M95 142 C166 101 263 111 365 166 L365 371 C263 323 171 317 96 349Z" fill="url(#cw-page-left)" stroke="#c9b99e" stroke-width="2"/>'+
        '<path d="M365 166 C468 111 571 101 665 142 L664 349 C571 317 468 323 365 371Z" fill="url(#cw-page-right)" stroke="#c9b99e" stroke-width="2"/>'+
        '<path d="M105 147 C190 112 279 127 357 171" fill="none" stroke="#fff" stroke-width="5" opacity=".8"/>'+
        '<path d="M375 171 C472 127 565 112 655 147" fill="none" stroke="#fff" stroke-width="5" opacity=".8"/>'+
        '<path d="M365 166 L365 371" stroke="#8b7657" stroke-width="2" opacity=".55"/>'+
        '<g clip-path="url(#cw-left-clip)" class="cw-manuscript cw-manuscript-left" fill="none" stroke="#76694f" stroke-linecap="round">'+
          '<path d="M130 174 q22 -11 42 -3 t42 1 q19 -7 35 1 M131 190 q28 -8 49 2 t40 -1 q27 -8 44 3 M130 207 q18 -9 37 -3 t38 0 q19 -7 41 1 M130 225 q27 -6 53 2 t42 -3 q16 -5 30 0 M128 244 q20 -9 40 -2 t43 0 q24 -6 39 2 M128 262 q30 -8 54 2 t37 -2 q21 -7 38 0 M126 280 q24 -7 44 0 t42 -2 q25 -7 43 2 M124 298 q19 -7 42 0 t37 -1 q26 -7 43 2 M123 316 q29 -8 52 0 t40 -1" stroke-width="2.2"/>'+
          '<path d="M154 156 q18 -8 38 -5 q13 1 27 8 M167 166 q26 -6 52 1" stroke-width="1.2" opacity=".7"/>'+
        '</g>'+
        '<g clip-path="url(#cw-right-clip)" class="cw-manuscript cw-manuscript-right" fill="none" stroke="#76694f" stroke-linecap="round">'+
          '<path d="M397 174 q24 -9 45 0 t43 -1 q23 -8 42 1 M397 191 q18 -8 40 -1 t43 -1 q25 -7 45 2 M399 208 q26 -8 46 1 t38 -2 q21 -7 44 1 M397 226 q18 -8 42 1 t47 -2 q17 -7 36 0 M399 244 q29 -8 51 1 t42 -2 q19 -6 37 1 M398 262 q20 -7 44 0 t45 -2 q20 -6 40 1 M399 280 q25 -8 45 1 t43 -2 q20 -7 40 1 M398 298 q18 -7 44 0 t42 -2 q23 -7 42 1 M400 316 q27 -8 47 0 t45 -2" stroke-width="2.2"/>'+
          '<path d="M415 156 q23 -7 44 -1 q16 3 26 8 M431 166 q25 -5 48 2" stroke-width="1.2" opacity=".7"/>'+
        '</g>'+
        '<g class="cw-ink-writing" fill="none" stroke="#9b764d" stroke-width="2" stroke-linecap="round">'+
          '<path d="M164 239 q10 -13 18 0 t16 -1 q9 -8 15 2" />'+
          '<path d="M466 258 q12 -13 21 1 t17 -3 q10 -9 16 2" />'+
          '<path d="M500 287 q11 -12 19 -1 t14 -1" />'+
        '</g>'+
        '<g fill="none" stroke="url(#cw-gilt)" stroke-width="2" opacity=".9">'+
          '<path d="M222 339 q38 -14 81 -1 M448 340 q39 -14 83 -1"/>'+
          '<path d="M354 353 q11 -8 22 0 q-11 8 -22 0Z"/>'+
        '</g>'+
        '<path class="cw-page-turn" d="M551 124 Q603 106 652 137 Q622 159 572 166 Q555 153 551 124Z" fill="#fffaf0" stroke="#c9b99e" stroke-width="1.5"/>'+
        '<path d="M565 128 Q600 116 642 138" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>'+
      '</g>'+
      '<path d="M91 143 Q228 87 365 158 Q502 87 669 143" fill="none" stroke="#d6c39f" stroke-width="1.7" opacity=".7"/>'+
      '<path d="M75 155 Q216 96 365 170 M365 170 Q515 96 688 155" fill="none" stroke="#f5e5c6" stroke-width="1" opacity=".7"/>'+
    '</svg>';
  }

  function installReveals(){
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
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',()=>{buildOpenBible();installReveals();},{once:true});
  }else{
    buildOpenBible();
    installReveals();
  }
})();
