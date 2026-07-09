
(function(){
  const towns=window.ACREAGE_TOWNS||[];
  const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  document.querySelectorAll('[data-town-search]').forEach(box=>{
    const input=box.querySelector('input'); const results=box.querySelector('.site-search-results'); const form=box.querySelector('form');
    let matches=[]; let active=-1;
    function render(){
      const q=norm(input.value);
      if(!q){results.classList.remove('open');results.innerHTML='';return;}
      matches=towns.filter(t=>norm(t.town+' '+t.province+' '+t.code).includes(q)).slice(0,12);
      results.innerHTML=matches.length?matches.map((t,i)=>`<a class="site-search-result${i===active?' active':''}" href="${t.url}" data-i="${i}"><b>${escapeHtml(t.town)}</b><small>${escapeHtml(t.province)}</small></a>`).join(''):'<div class="site-search-empty">No matching town found. Try another spelling or nearby community.</div>';
      results.classList.add('open');
    }
    function escapeHtml(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
    input.addEventListener('input',()=>{active=-1;render();});
    input.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'){e.preventDefault();active=Math.min(active+1,matches.length-1);render();}
      else if(e.key==='ArrowUp'){e.preventDefault();active=Math.max(active-1,0);render();}
      else if(e.key==='Enter'&&active>=0&&matches[active]){e.preventDefault();location.href=matches[active].url;}
      else if(e.key==='Escape'){results.classList.remove('open');}
    });
    form.addEventListener('submit',e=>{e.preventDefault(); const q=norm(input.value); const exact=towns.find(t=>norm(t.town)===q||norm(t.town+' '+t.code)===q); const first=exact||matches[0]||towns.find(t=>norm(t.town).includes(q)); if(first) location.href=first.url; else render();});
    document.addEventListener('click',e=>{if(!box.contains(e.target))results.classList.remove('open');});
  });
})();
