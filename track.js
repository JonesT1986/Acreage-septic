(function(){try{var slug=location.pathname.replace(/\//g,'')||'home';
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="tel:"]');if(!a)return;
var d={page:slug,tel:a.getAttribute('href').replace('tel:',''),ts:Date.now()};
var u='https://YOUR-N8N-WEBHOOK/acreage-call';// TODO: set your n8n/Supabase webhook
try{navigator.sendBeacon(u,new Blob([JSON.stringify(d)],{type:'application/json'}));}catch(_){}}.bind(this),true);}catch(_){}})();