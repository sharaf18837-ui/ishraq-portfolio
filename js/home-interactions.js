/* Small, dependency-free scroll progress interaction. */
(function(){
  if(document.getElementById("isn-scroll-progress")) return;
  const bar=document.createElement("button");
  bar.id="isn-scroll-progress";
  bar.type="button";
  bar.setAttribute("aria-label","Reading progress. Activate to return to top.");
  bar.setAttribute("title","Scroll progress · tap to return to top");
  const fill=document.createElement("span");
  fill.setAttribute("aria-hidden","true");
  bar.appendChild(fill);
  document.body.appendChild(bar);
  let queued=false;
  function update(){
    queued=false;
    const root=document.documentElement;
    const max=Math.max(1,root.scrollHeight-window.innerHeight);
    const progress=Math.min(1,Math.max(0,window.scrollY/max));
    fill.style.transform="scaleX("+progress+")";
    bar.setAttribute("aria-valuenow",String(Math.round(progress*100)));
  }
  function schedule(){
    if(queued) return;
    queued=true;
    window.requestAnimationFrame(update);
  }
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule,{passive:true});
  bar.addEventListener("click",function(){
    window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  });
  update();
})();
