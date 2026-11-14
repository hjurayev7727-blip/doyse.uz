/* ---------- v11 (291–298): premium animatsiyalar — so'zma-so'z sarlavha, 3D ish kartasi, oltin chang, stol kartalari tushishi ---------- */
var _hm11=V.home;V.home=function(a){var h=_hm11(a);return h.replace(/<h1>([\s\S]*?)<\/h1>/,function(m,t){var i=0;
 return '<h1>'+t.split(/(<br>|<span class="acc8">[^<]*<\/span>|\s+)/).map(function(p){if(!p||/^\s+$/.test(p))return p?' ':'';if(p=='<br>')return p;
  return '<span class="w11" style="--i:'+(i++)+'">'+p+'</span>'}).join('')+'</h1>'})};
var _rt11=route;route=function(){_rt11.apply(this,arguments);var d=document.querySelector('.desk10');if(d&&!d.classList.contains('rv9')&&IO9){d.classList.add('rv9');IO9.observe(d)}};
/* 3D egilish (faqat sichqoncha) */
document.addEventListener('pointermove',function(e){if(e.pointerType!='mouse')return;var c=document.querySelector('.case10');if(!c)return;var r=c.getBoundingClientRect();
 var x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;if(Math.abs(x)>1.2||Math.abs(y)>1.2){c.style.setProperty('--tx','0deg');c.style.setProperty('--ty','0deg');return}
 c.style.setProperty('--ty',(x*8).toFixed(2)+'deg');c.style.setProperty('--tx',(-y*6).toFixed(2)+'deg');c.style.setProperty('--gx',((x+.5)*100)+'%');c.style.setProperty('--gy',((y+.5)*100)+'%')},{passive:true});
/* oltin chang: sekin suzuvchi zarrachalar (tun temasida) */
(function(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var cv=document.createElement('canvas');cv.id='dust11';document.body.appendChild(cv);
 var x=cv.getContext('2d'),P=[],W,H,dpr=Math.min(2,devicePixelRatio||1);function rs(){W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr}rs();addEventListener('resize',rs);
 var n=innerWidth<860?28:60;for(var i=0;i<n;i++)P.push({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.4,v:Math.random()*.00025+.00008,a:Math.random()*Math.PI*2});
 (function f(){if(document.documentElement.dataset.theme=='light'||document.hidden){x.clearRect(0,0,W,H);return requestAnimationFrame(f)}
  x.clearRect(0,0,W,H);for(var i=0;i<P.length;i++){var p=P[i];p.y-=p.v;p.a+=.01;if(p.y<-.02){p.y=1.02;p.x=Math.random()}
   var al=.35+.35*Math.sin(p.a);x.beginPath();x.arc((p.x+Math.sin(p.a)*.004)*W,p.y*H,p.r*dpr,0,6.283);x.fillStyle='rgba(240,214,150,'+al+')';x.shadowColor='rgba(227,194,126,.9)';x.shadowBlur=8*dpr;x.fill()}
  requestAnimationFrame(f)})()})();
