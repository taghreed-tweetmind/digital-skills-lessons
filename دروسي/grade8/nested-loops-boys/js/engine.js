/* محرك العرض: كل صفحة (scene) فيها عدد من النقرات (steps).
   الصورة في كل نقرة دالة نقية من رقم النقرة، لذلك الرجوع والقفز يعطيان الصورة نفسها دائمًا. */
(function(){
var Deck=window.Deck={scenes:[],beats:[],cur:-1};
var Q=new URLSearchParams(location.search);
Deck.mode=Q.get('mode')||'';
if(Q.has('lite')||/iPhone|iPad|Android/i.test(navigator.userAgent))document.documentElement.classList.add('lite');

Deck.add=function(s){s.steps=s.steps||1;s.notes=s.notes||[];s.names=s.names||[];Deck.scenes.push(s)};

function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
Deck.$=$;Deck.$$=$$;

function fit(){var st=$('#stage'),w=innerWidth,h=innerHeight,k=Math.min(w/1920,h/1080);
  st.style.transform='translate(-50%,-50%) scale('+k+')'}

function build(){
  Deck.scenes.forEach(function(s,si){
    s.el=document.getElementById(s.id);s.page=si;
    for(var k=0;k<s.steps;k++)Deck.beats.push({s:si,k:k,name:(s.names[k]||(s.title+' · '+(k+1))),notes:s.notes[k]||''});
    if(si>0){var pn=document.createElement('div');pn.className='pagenum';pn.textContent=si;s.el.appendChild(pn)}
    if(s.init)s.init(s.el);
  });
}

function render(b){
  var B=Deck.beats[b];if(!B)return;
  Deck.scenes.forEach(function(s,si){
    var on=si===B.s;s.el.classList.toggle('active',on);
    if(!on){if(s.leave&&s._was)s.leave(s.el);s._was=false;return}
    s._was=true;var k=B.k;
    $$('[data-in]',s.el).forEach(function(e){
      var a=+e.getAttribute('data-in'),o=e.hasAttribute('data-out')?+e.getAttribute('data-out'):1e9;
      e.classList.toggle('shown',k>=a&&k<o);e.classList.toggle('gone',k>=o);
    });
    if(s.on)s.on(k,s.el);
    var st=$('#stage');if(s.glow)st.style.setProperty('--glow',s.glow);if(s.gx)st.style.setProperty('--gx',s.gx);
  });
  Deck.cur=b;
  try{history.replaceState(null,'','#'+b)}catch(e){location.hash=b}
  $('#prog').style.width=(100*b/(Deck.beats.length-1))+'%';
  send();
}
Deck.go=function(b,jump){
  b=Math.max(0,Math.min(Deck.beats.length-1,b));if(b===Deck.cur)return;
  if(jump&&Math.abs(b-Deck.cur)>1){var f=$('#flash');f.classList.add('on');setTimeout(function(){render(b);setTimeout(function(){f.classList.remove('on')},60)},160)}
  else render(b);
};
var screenCover=null;
function cover(which){var bl=$('#black'),wh=$('#white');
  if(screenCover===which){screenCover=null;bl.classList.remove('on');wh.classList.remove('on');return}
  screenCover=which;bl.classList.toggle('on',which==='b');wh.classList.toggle('on',which==='w');send()}
Deck.next=function(){if(screenCover){cover(screenCover);return}Deck.go(Deck.cur+1)};
Deck.back=function(){if(screenCover){cover(screenCover);return}Deck.go(Deck.cur-1)};

/* presenter link */
var pres=null;
function send(){var B=Deck.beats[Deck.cur],N=Deck.beats[Deck.cur+1];if(!B)return;
  var msg={type:'state',beat:Deck.cur,total:Deck.beats.length,page:B.s,title:Deck.scenes[B.s].title,name:B.name,notes:B.notes,
    nextName:N?N.name:'— النهاية —',nextNotes:N?N.notes:'',cover:screenCover};
  try{if(pres&&!pres.closed)pres.postMessage(msg,'*')}catch(e){}
  try{if(window.opener&&Deck.mode==='mirror')window.opener.postMessage(msg,'*')}catch(e){}
}
addEventListener('message',function(e){var d=e.data||{};
  if(d.type==='hello'){pres=e.source;send()}
  if(d.cmd==='next')Deck.next();if(d.cmd==='back')Deck.back();if(d.cmd==='black')cover('b');
  if(d.cmd==='go')Deck.go(d.beat,true);
});

/* overlays */
function toggle(id,on){var e=$('#'+id);var v=on===undefined?!e.classList.contains('on'):on;e.classList.toggle('on',v);return v}
function anyOv(){return ['help','over'].some(function(i){return $('#'+i).classList.contains('on')})}
var ovSel=0;
function buildOver(){var h='';Deck.scenes.forEach(function(s,si){
  h+='<div class="grp"><h3>'+(si||'البداية')+' — '+s.title+' ('+s.steps+' نقرة)</h3>';
  Deck.beats.forEach(function(B,bi){if(B.s===si)h+='<span class="bt'+(bi===Deck.cur?' cur':'')+(bi===ovSel?' sel':'')+'" data-b="'+bi+'">'+B.name+'</span>'});h+='</div>'});
  $('#over').innerHTML=h}

var digits='',jt=null;
function showJump(){var j=$('#jump');j.textContent='الانتقال إلى صفحة: '+digits;j.classList.toggle('on',!!digits)}
function keyName(e){return e.key===' '?'Space':e.key}
function tester(n,a){var k=$('#keys');k.textContent=n+' ← '+a}

addEventListener('keydown',function(e){
  if(Deck.mode==='mirror'||Deck.mode==='preview')return;
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  var k=e.key,act='غير مستخدم';
  if($('#over').classList.contains('on')){
    if(['ArrowRight','ArrowDown','PageDown'].indexOf(k)>=0){ovSel=Math.min(Deck.beats.length-1,ovSel+1);buildOver();e.preventDefault();return}
    if(['ArrowLeft','ArrowUp','PageUp'].indexOf(k)>=0){ovSel=Math.max(0,ovSel-1);buildOver();e.preventDefault();return}
    if(k==='Enter'||k===' '){toggle('over',false);Deck.go(ovSel,true);e.preventDefault();return}
  }
  if(k==='Escape'){toggle('help',false);toggle('over',false);digits='';showJump();act='إغلاق';}
  else if(/^[0-9]$/.test(k)){digits+=k;showJump();clearTimeout(jt);jt=setTimeout(function(){digits='';showJump()},3000);act='رقم';}
  else if(k==='Enter'&&digits){var p=+digits;digits='';showJump();var bi=Deck.beats.findIndex(function(B){return B.s===p});if(bi>=0)Deck.go(bi,true);act='قفز';}
  else if(anyOv()&&k!=='h'&&k!=='?'&&k!=='g'&&k!=='o'){return}
  else if(['ArrowRight','ArrowDown','PageDown',' ','n','N','Enter'].indexOf(k)>=0){Deck.next();act='التالي'}
  else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].indexOf(k)>=0){Deck.back();act='السابق'}
  else if(k==='f'||k==='F'||k==='F5'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(function(){});act='ملء الشاشة'}
  else if(k==='b'||k==='B'||k==='.'){cover('b');act='شاشة سوداء'}
  else if(k==='w'||k==='W'||k===','){cover('w');act='شاشة بيضاء'}
  else if(k==='p'||k==='P'){pres=window.open('presenter.html','presenter','width=1280,height=800');act='عرض المقدّمة'}
  else if(k==='g'||k==='G'||k==='o'||k==='O'){ovSel=Deck.cur;buildOver();toggle('over');act='نظرة عامة'}
  else if(k==='h'||k==='H'||k==='?'){toggle('help');act='مساعدة'}
  else if(k==='d'||k==='D'){toggle('keys');act='فاحص الأزرار'}
  else if(k==='l'||k==='L'){$('#prog').classList.toggle('on');act='خط التقدّم'}
  else if(k==='Home'){Deck.go(0,true);act='الأول'}
  else if(k==='End'){Deck.go(Deck.beats.length-1,true);act='الأخير'}
  else {tester(keyName(e),act);return}
  tester(keyName(e),act);e.preventDefault();
});
addEventListener('contextmenu',function(e){e.preventDefault()});
addEventListener('pointerdown',function(e){
  if(Deck.mode)return;
  var t=e.target;if(t.closest&&t.closest('#over')){var b=t.closest('.bt');if(b){toggle('over',false);Deck.go(+b.dataset.b,true)}return}
  if(anyOv())return;
  if(e.button===2){Deck.back();return}
  if(e.pointerType==='touch'&&e.clientX<innerWidth/4){Deck.back();return}
  if(e.button===0)Deck.next();
});
var idle;addEventListener('mousemove',function(){document.body.classList.remove('idle');clearTimeout(idle);idle=setTimeout(function(){document.body.classList.add('idle')},2000)});

/* background dots */
function bg(){var c=$('#bgfx'),x=c.getContext('2d');c.width=1920;c.height=1080;
  var lite=document.documentElement.classList.contains('lite')||Deck.mode;var N=lite?60:170,P=[];
  for(var i=0;i<N;i++)P.push({x:Math.random()*1920,y:Math.random()*1080,r:Math.random()*2.2+.6,vx:(Math.random()-.5)*.25,vy:(Math.random()-.5)*.25,a:Math.random()*.5+.15,h:Math.random()<.5});
  function f(){x.clearRect(0,0,1920,1080);for(var i=0;i<N;i++){var p=P[i];p.x=(p.x+p.vx+1920)%1920;p.y=(p.y+p.vy+1080)%1080;
    x.beginPath();x.arc(p.x,p.y,p.r,0,6.283);x.fillStyle=p.h?'rgba(255,138,42,'+p.a+')':'rgba(255,61,154,'+p.a+')';x.fill()}
    requestAnimationFrame(f)}f()}

Deck.start=function(){
  build();fit();addEventListener('resize',fit);bg();
  var go=function(){$('#loader').style.display='none';var h=parseInt(location.hash.slice(1));render(isNaN(h)?0:h)};
  var done=false,fin=function(){if(!done){done=true;go()}};
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fin);setTimeout(fin,5000);
  if(Deck.mode==='mirror'||Deck.mode==='preview'){addEventListener('message',function(e){var d=e.data||{};if(d.type==='show'){render(d.beat)}})}
};
})();
