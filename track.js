(function(){
  try {
    var webhook = window.ACREAGE_CALL_WEBHOOK || '';
    if (!webhook) return;
    var slug = location.pathname.replace(/\//g,'') || 'home';
    document.addEventListener('click', function(e){
      var a = e.target.closest && e.target.closest('a[href^="tel:"]');
      if (!a) return;
      var data = {page:slug,tel:a.getAttribute('href').replace('tel:',''),ts:Date.now()};
      try { navigator.sendBeacon(webhook,new Blob([JSON.stringify(data)],{type:'application/json'})); } catch (_) {}
    }, true);
  } catch (_) {}
})();
