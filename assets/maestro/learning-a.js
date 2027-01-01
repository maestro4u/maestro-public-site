(() => {
 'use strict';
 const body=document.body;
 const get=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
 const title=get('.article-heading h1');
 if(!body.matches('.learning-a') || !title) return;
 const weekly=location.pathname.endsWith('/weekly-report-dashboard-36-days/');
 all('.prose h2').forEach(h=>h.classList.toggle('numbered',/^\s*\d+[.)]/.test(h.textContent)));
 const el=(tag,cls,text='')=>{let x=document.createElement(tag);x.className=cls;x.textContent=text;return x}
 
 const date=get('.article-byline time').textContent
 const cat=body.dataset.course==='education'?'교육과정':'배움과정'
 get('.eyebrow').textContent=cat+'　 /　'+date.replace('년 ','.').replace('월 ','.').replace('일','')
 get('.article-byline').innerHTML='<b>Hoon Kim</b><span>·</span><span>'+date+'</span>'
 if(weekly && title.textContent.endsWith('36일')){
  const parts=title.textContent.slice(0,-3).split(', ');
  if(parts.length===2)title.replaceChildren(parts[0]+', ',el('br'),parts[1],el('span','','36일'));
 }
 let bar=el('i','reading');body.append(bar);addEventListener('scroll',()=>bar.style.width=100*scrollY/(document.documentElement.scrollHeight-innerHeight)+'%',{passive:true})
 all('.prose table').forEach(t=>{if(t.closest('.study-scroll'))return;let box=el('div','tbox');box.tabIndex=0;t.before(box);box.append(t)})
 all('.prose pre').forEach(p=>{let box=el('div','syntax'),top=el('div','lang'),btn=el('button','','복사');btn.onclick=async()=>{try{await navigator.clipboard.writeText(p.textContent);btn.textContent='복사 완료'}catch{let r=document.createRange();r.selectNodeContents(p);getSelection().removeAllRanges();getSelection().addRange(r);btn.textContent='선택됨 · ⌘C'}};top.append((p.closest('[class*=language-]')?.className.match(/language-([\w+-]+)/)?.[1]||'code').toUpperCase(),btn);p.before(box);box.append(top,p)})
 const dialog=el('dialog','zoom'),tools=el('div','tools'),canvas=el('div','canvas'),full=new Image(),btn=el('button','','원본 크기'),close=el('button','','닫기 ×');tools.append(btn,close);canvas.append(full);dialog.append(tools,canvas);body.append(dialog);close.onclick=()=>dialog.close();btn.onclick=full.onclick=()=>{let z=canvas.classList.toggle('actual');btn.textContent=z?'화면 맞춤':'원본 크기';canvas.scrollTo(0,0)}
 let captions=['36일의 작업 기록','자료가 모이는 과정','직원용 입력 화면','부서 주간업무표','지난주와 이번 주 업무','수금 대시보드','주간업무 이월 과정','휴대폰 메모 화면','회의록 변환 시간']
 all('.prose img').forEach((im,i)=>{
 if(im.closest('a,button'))return;
 let fig=im.closest('figure')||im.closest('p')||im;
 const file=im.getAttribute('src').split('/').pop().split('.')[0];
 let size=({'timeline':'tall','weekly-input':'tall','weekly-table-detail':'small','quick-memo':'small','weekly-table':'wide','dashboard-cash':'wide','homepage-20261017':'wide','week-link':'mid','voice-time':'mid'})[file]||'normal'
 let wrap=el('div','frame '+size),b=el('button','imagebtn'),cap=el('div','caption');cap.append(el('b','','FIG. '+String(i+1).padStart(2,'0')),el('span','',weekly?captions[i]||im.alt:''),el('span','','확대 ↗'));im.before(wrap);wrap.append(b);b.append(im,cap);
 if(fig.matches('p') && fig.children.length===1 && !fig.textContent.replace(cap.textContent,'').trim())fig.replaceWith(wrap);
 
 b.onclick=()=>{full.src=im.src;full.alt=im.alt;canvas.classList.remove('actual');btn.textContent='원본 크기';dialog.showModal();canvas.scrollTo(0,0)}
 })
 all('.prose > p').filter(p=>p.children.length===1&&p.firstElementChild.tagName==='EM'&&p.textContent===p.firstElementChild.textContent).forEach(p=>p.classList.add('subcaption'))
} )();
