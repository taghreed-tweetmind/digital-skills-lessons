/* تصميم الدرس: كل صفحة وعدد نقراتها وملاحظات المعلمة لكل نقرة */
(function(){
var $=Deck.$,$$=Deck.$$;

/* تلوين كود Python */
function hl(s,vars){
  s=s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  return s.replace(/("[^"]*")|(#.*$)|\b(for|in|while)\b|\b(range|print)\b|\b(\d+)\b|\b([A-Za-z_]\w*)\b/g,function(m,st,cm,kw,fn,nm,id){
    if(st)return '<span class="st">'+st+'</span>';if(cm)return '<span class="cm">'+cm+'</span>';
    if(kw)return '<span class="kw">'+kw+'</span>';if(fn)return '<span class="fn">'+fn+'</span>';
    if(nm)return '<span class="nm">'+nm+'</span>';if(vars&&vars[id])return '<span class="'+vars[id]+'">'+id+'</span>';return id});
}
/* lines: [نص، صنف الحد، نقرة الظهور] */
function code(id,lines,vars){var el=document.getElementById(id);
  el.innerHTML=lines.map(function(l,n){return '<span class="ln '+(l[1]||'')+'" id="'+id+'-'+n+'"'+(l[2]!=null?' data-in="'+l[2]+'"':'')+'>'+hl(l[0],vars)+'</span>'}).join('')}
function lit(id,n){$$('#'+id+' .ln').forEach(function(e,x){e.classList.toggle('hl',n.indexOf(x)>=0)})}

/* مؤقت Plickers */
var tm=null;
function timer(el,run,dur){dur=dur||60;var t=$('.timer',el),arc=$('.arc',el),tx=$('.t',el);clearInterval(tm);tm=null;
  if(!t)return;t.classList.remove('end');
  if(!run){tx.textContent='✓';arc.style.strokeDashoffset=276.5;return}
  var end=Date.now()+dur*1000;arc.style.transition='none';
  function fmt(s){return dur>60?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):String(s)}
  function f(){var left=Math.max(0,end-Date.now());tx.textContent=fmt(Math.ceil(left/1000));arc.style.strokeDashoffset=276.5*(1-left/(dur*1000));
    if(!left){clearInterval(tm);t.classList.add('end')}}
  f();tm=setInterval(f,200)}
function pq(id,title,notes,noReveal,dur){
  Deck.add({id:id,title:title,steps:noReveal?1:2,names:['السؤال','كشف الإجابة'],notes:notes,glow:'#3a2f12',
    on:function(k,el){el.classList.toggle('reveal',k===1&&!noReveal);timer(el,k===0,dur)},
    leave:function(el){clearInterval(tm);tm=null}});
}

/* 0-2 */
Deck.add({id:'s-start',title:'البداية',notes:['انتظري حتى تجلس الطالبات، ثم اضغطي للبدء.']});
Deck.add({id:'s-rules',title:'القوانين الصفية',glow:'#1f3a5c',notes:['(دقيقة واحدة) راجعي القوانين بسرعة، وركّزي على القانون 3 لأننا سنستخدم Plickers اليوم.']});
Deck.add({id:'s-title',title:'العنوان',glow:'#5a1f4a',notes:['اليوم نتعلم كيف نضع حلقة داخل حلقة. لكن قبل ذلك عندنا ضيوف!']});

/* 3 سؤال التوقع */
pq('s-q0','سؤال التوقّع',['(دقيقتان) اختاري 3 طالبات ضيفات واجلسيهن أمام الفصل، وطالبة مضيّفة تحمل الصينية. اقرئي السؤال، وامسحي البطاقات. لا تكشفي الإجابة؛ سنعرفها بعد التمثيل.'],true);

/* 4 مشهد الضيافة */
var HSTEPS=[
 {m:'ثلاث ضيفات في المجلس، والضيافة خارج الغرفة: <b class="g">قهوة</b> ثم <b style="color:#ff9a76">شاي</b>.',tray:'out',d:'c',c:[0,0,0],t:[0,0,0],log:[]},
 {m:'<b class="o">الحلقة الخارجية:</b> دخلت القهوة.',tray:'door',d:'c',c:[0,0,0],t:[0,0,0],log:[]},
 {m:'<b class="i">الحلقة الداخلية:</b> القهوة للضيفة 1.',tray:0,d:'c',c:[1,0,0],t:[0,0,0],log:['c1']},
 {m:'<b class="i">الحلقة الداخلية:</b> القهوة للضيفة 2.',tray:1,d:'c',c:[1,1,0],t:[0,0,0],log:['c1','c2']},
 {m:'<b class="i">الحلقة الداخلية:</b> القهوة للضيفة 3.',tray:2,d:'c',c:[1,1,1],t:[0,0,0],log:['c1','c2','c3']},
 {m:'أخذت جميع الضيفات القهوة. <b class="o">تنتقل الخارجية إلى الشاي</b>، و<b class="i">تبدأ الداخلية من الضيفة 1 من جديد</b>.',tray:'door',d:'t',c:[1,1,1],t:[0,0,0],log:['c1','c2','c3','|']},
 {m:'<b class="i">الحلقة الداخلية:</b> الشاي للضيفة 1.',tray:0,d:'t',c:[1,1,1],t:[1,0,0],log:['c1','c2','c3','|','t1']},
 {m:'<b class="i">الحلقة الداخلية:</b> الشاي للضيفة 2.',tray:1,d:'t',c:[1,1,1],t:[1,1,0],log:['c1','c2','c3','|','t1','t2']},
 {m:'<b class="i">الحلقة الداخلية:</b> الشاي للضيفة 3.',tray:2,d:'t',c:[1,1,1],t:[1,1,1],log:['c1','c2','c3','|','t1','t2','t3']},
 {m:'انتهت الضيافة: وقفت المضيّفة <b class="g lat">2 × 3 = 6</b> مرات. إجابة سؤال التوقّع: <b class="okc">B</b>',tray:'door',d:'t',c:[1,1,1],t:[1,1,1],log:['c1','c2','c3','|','t1','t2','t3']},
 {m:'لنعد المشهد… لكن المضيّفة هذه المرة مستعجلة!',tray:1,d:'c',c:[1,1,0],t:[0,0,0],log:['c1','c2']},
 {m:'',tray:'door',d:'t',c:[1,1,0],t:[0,0,0],log:['c1','c2','x'],warn:1},
 {m:'<b class="g">القاعدة:</b> لا تنتقل الحلقة الخارجية إلى التكرار التالي إلا بعد أن تُكمل الداخلية جميع تكراراتها.',tray:'door',d:'c',c:[1,1,1],t:[1,1,1],log:['c1','c2','c3','|','t1','t2','t3']}
];
var GX=[1040,640,240]; /* بعد الضيفة عن يسار الغرفة */
Deck.add({id:'s-host',title:'مشهد الضيافة',steps:HSTEPS.length,glow:'#4a3412',gx:'20%',
  names:['المجلس','دخلت القهوة','قهوة 1','قهوة 2','قهوة 3','الانتقال إلى الشاي','شاي 1','شاي 2','شاي 3','النتيجة 6','المضيّفة المستعجلة','خطأ!','القاعدة'],
  notes:['(4 دقائق للمشهد كله) قدّمي المشهد، والطالبات يمثّلن مع كل نقرة.','المضيّفة تدخل بالقهوة. اسألي: ما الحلقة الخارجية هنا؟ (نوع الضيافة)','تقف أمام الضيفة 1. الحلقة الداخلية = الضيفات.','الضيفة 2.','الضيفة 3. اسألي: هل نبدأ الشاي الآن؟','اسألي: من أين تبدأ المضيّفة مع الشاي؟ (من الضيفة 1 من جديد).','الضيفة 1.','الضيفة 2.','الضيفة 3.','اكشفي إجابة سؤال التوقع: 6 لا 5، لأننا نضرب ولا نجمع.','اطلبي من المضيّفة أن تخطئ عمدًا: تقدّم القهوة لضيفتين فقط ثم تعود بالشاي.','دعي الطالبات يكتشفن الخطأ: الضيفة 3 لم تأخذ قهوتها.','هذا هو هدف الدرس الأهم. اطلبي من طالبة أن تعيده بلغتها.'],
  init:function(el){var r=$('#room');
    r.insertAdjacentHTML('beforeend',[0,1,2].map(function(g){return '<div class="guest" id="g'+g+'" style="left:'+(GX[g]-115)+'px"><svg viewBox="0 0 170 200"><circle cx="85" cy="52" r="38" fill="#3a4170"/><path d="M20 196c0-52 28-86 65-86s65 34 65 86z" fill="#3a4170"/><rect x="8" y="150" width="154" height="46" rx="14" fill="#262c55"/></svg><div class="cups"><div class="cup c">ق</div><div class="cup t">ش</div></div><div class="nm">الضيفة '+(g+1)+'</div></div>'}).join(''))},
  on:function(k){var S=HSTEPS[k],tr=$('#tray');
    $('#hmsg').innerHTML=S.m;
    var x=S.tray==='out'?1420:S.tray==='door'?1270:GX[S.tray]-100;tr.style.left=x+'px';
    tr.className='tray '+(S.d==='c'?'coffee':'tea')+(S.tray==='out'?' out':'');$('#pot').textContent=S.d==='c'?'قهوة':'شاي';
    [0,1,2].forEach(function(g){var e=$('#g'+g);e.classList.toggle('hl',S.tray===g);
      $('.cup.c',e).classList.toggle('on',!!S.c[g]);$('.cup.t',e).classList.toggle('on',!!S.t[g])});
    $('#hlog').innerHTML=S.log.map(function(l){if(l==='|')return '<span style="border:0;background:none;color:#9aa3c2">←</span>';
      if(l==='x')return '<span style="border-color:#ff5a5a;color:#ff5a5a">شاي؟!</span>';
      return '<span class="'+(l[0]==='c'?'cf':'tf')+'">'+(l[0]==='c'?'قهوة':'شاي')+' ← الضيفة '+l[1]+'</span>'}).join('');
    $('#warn').classList.toggle('on',!!S.warn);
  }});

/* 5-7 */
Deck.add({id:'s-crit',title:'معايير النجاح',glow:'#1f3a5c',notes:['(دقيقة) اقرئي المعايير. سنعود إليها في بطاقة الخروج.']});
Deck.add({id:'s-def',title:'المفهوم',steps:3,glow:'#5a1f4a',names:['التعريف','أي نوع داخل أي نوع','for الأكثر شيوعًا'],
  notes:['(دقيقتان) اربطي: الضيافة حلقة، وبداخلها حلقة الضيفات.','مثال: for داخل while، وسنراه بعد قليل.','أغلب أمثلتنا اليوم for داخل for.']});

/* 8 لعبة الصناديق */
var GR=3,GC=2,EV=[{t:'start'}];
for(var i=0;i<GR;i++){EV.push({t:'row',i:i});for(var j=0;j<GC;j++)EV.push({t:'cell',i:i,j:j});EV.push({t:'end',i:i})}EV.push({t:'done'});
Deck.add({id:'s-grid',title:'جولة الصفوف والأعمدة',steps:EV.length,glow:'#3a1f5c',gx:'80%',
  names:EV.map(function(e){return e.t==='start'?'الشبكة':e.t==='row'?'بدء الصف '+e.i:e.t==='cell'?'الزوج '+e.i+e.j:e.t==='end'?'نهاية الصف '+e.i:'اكتملت الجولة'}),
  notes:EV.map(function(e){return e.t==='start'?'(4 دقائق) الصفوف = الحلقة الخارجية، والأعمدة = الداخلية. قبل كل نقرة اسألي: أي زوج سيظهر الآن؟':
    e.t==='row'?'بدأ صف جديد: الأعمدة تبدأ من 0.':e.t==='cell'?'اطلبي من الطالبات قول الزوج بصوت واحد قبل أن تضغطي.':e.t==='end'?'انتهت الداخلية على هذا الصف، فتتقدم الخارجية خطوة.':'3 صفوف × عمودان = 6 أزواج. الآن نكتشف ذلك في Python.'}),
  init:function(){var h='<div class="cn">الصف ↓<br>العمود →</div>';for(var j=0;j<GC;j++)h+='<div class="hd" id="gh'+j+'">'+j+'</div>';
    for(var i=0;i<GR;i++){h+='<div class="rh" id="gr'+i+'">'+i+'</div>';for(var j=0;j<GC;j++)h+='<div class="bx" id="gb'+i+j+'"><span class="p"><b>'+i+'</b>'+j+'</span></div>'}
    $('#ggrid').innerHTML=h},
  on:function(k){
    $$('#ggrid .on,#ggrid .act,#ggrid .row,#ggrid .seen').forEach(function(e){e.classList.remove('on','act','row','seen')});
    var log='',msg='',e=EV[k],pa='–',pb='–';
    for(var x=1;x<=k;x++){var v=EV[x];
      if(v.t==='cell'){$('#gb'+v.i+v.j).classList.add('seen');log+='<span class="ch'+(x===k?' cur':'')+'"><b>'+v.i+'</b><i>'+v.j+'</i></span>'}
      if(v.t==='end')log+='<span class="et">← نهاية الصف '+v.i+'</span><span class="sep"></span>'}
    if(e.t==='start')msg='الصفوف <b class="o">i</b> هي الحلقة الخارجية، والأعمدة <b class="i">j</b> هي الحلقة الداخلية.';
    if(e.t==='row'||e.t==='cell'){$('#gr'+e.i).classList.add('on');for(var j=0;j<GC;j++)$('#gb'+e.i+j).classList.add('row');pa=e.i}
    if(e.t==='row')msg='<b class="o">الحلقة الخارجية:</b> بدأ الصف '+e.i+'، وتمرّ الداخلية على أعمدته من 0 إلى '+(GC-1)+'.';
    if(e.t==='cell'){$('#gh'+e.j).classList.add('on');$('#gb'+e.i+e.j).classList.add('act');pb=e.j;msg='<b class="i">الحلقة الداخلية:</b> الصف '+e.i+'، العمود '+e.j+'.'}
    if(e.t==='end'){$('#gr'+e.i).classList.add('on');msg=e.i<GR-1?'انتهى الصف '+e.i+'. <b class="o">تنتقل الخارجية إلى الصف '+(e.i+1)+'</b>، وتبدأ الأعمدة من 0 من جديد.':'انتهى الصف '+e.i+'، وهو الصف الأخير.'}
    if(e.t==='done')msg='اكتملت الجولة: <b class="lat">3 × 2 = 6</b> أزواج. هيا نكتشفها في Python!';
    $('#glog').innerHTML=log;var g=$('#gmsg');g.innerHTML=msg;g.classList.toggle('done',e.t==='done');
    $('#pa').textContent=pa;$('#pb').textContent=pb;$('#pa').classList.toggle('on',pa!=='–');$('#pb').classList.toggle('on',pb!=='–');
  }});

/* 9 مثال 1 */
Deck.add({id:'s-ex1',title:'مثال الكتاب 1',steps:6,glow:'#5a1f4a',names:['السطر الخارجي','السطر الداخلي','أمر الطباعة','توقّعي','المخرجات','3 × 2'],
  notes:['(4 دقائق) هذه هي جولة الصناديق نفسها: i رقم الصف.','j رقم العمود. لاحظن المسافة البادئة: الداخلية أبعد من الخارجية.','أمر الطباعة داخل الحلقتين.','دعيهن يتوقعن قبل كشف المخرجات.','قارني بسجل جولة الصناديق: 00، 01، 10…','الداخلية تتكرر بالكامل مع كل تكرار من الخارجية.'],
  init:function(){code('c1',[['for i in range(3):','L1',0],['    for j in range(2):','L2',1],['        print("i= ",i,"j= ",j)','L3',2]],{i:'vo',j:'vi'})},
  on:function(k){lit('c1',k<3?[k]:[])}});

/* الربط بالرياضيات: الملابس */
var BL=['#ff6fae','#ffb14a'],PN=['#4a7bd8','#2b2f3a','#d8c39a'];
function blouse(c){return '<svg viewBox="0 0 120 110"><path d="M38 8 L18 18 L4 44 L22 52 L30 38 L30 104 L90 104 L90 38 L98 52 L116 44 L102 18 L82 8 Q60 26 38 8Z" fill="'+c+'" stroke="#0006" stroke-width="2"/></svg>'}
function pants(c){return '<svg viewBox="0 0 120 110"><path d="M28 4 L92 4 L100 106 L70 106 L60 40 L50 106 L20 106Z" fill="'+c+'" stroke="#0006" stroke-width="2"/></svg>'}
function outfit(b,p){return '<svg viewBox="0 0 120 190"><g transform="translate(0,72) scale(1,1.08)"><path d="M28 4 L92 4 L100 106 L70 106 L60 40 L50 106 L20 106Z" fill="'+p+'" stroke="#0006" stroke-width="2"/></g><path d="M38 8 L18 18 L4 44 L22 52 L30 38 L30 84 L90 84 L90 38 L98 52 L116 44 L102 18 L82 8 Q60 26 38 8Z" fill="'+b+'" stroke="#0006" stroke-width="2"/></svg>'}
var MM=['في خزانتي <b class="o">بلوزتان</b> و<b class="i">ثلاثة بناطيل</b>. كم طريقة للتنسيق؟',
 '<b class="o">البلوزة 1</b> مع كل بنطلون: 1، 2، 3.',
 '<b class="o">البلوزة 2</b> مع كل بنطلون: 1، 2، 3.',
 '<b class="g">مبدأ العد في الرياضيات:</b> لكل بلوزة نجرّب كل البناطيل، فعدد الطرق <b class="lat g">2 × 3 = 6</b>، نضرب ولا نجمع.',
 '<b class="g">مبدأ العد</b> هو طريقتنا لمعرفة عدد المخرجات في الحلقات المتداخلة:<br><b class="o">تكرارات الخارجية</b> × <b class="i">تكرارات الداخلية</b>. في مثال الكتاب: <b class="lat">3 × 2 = 6</b> أسطر.'];
Deck.add({id:'s-math',title:'الربط بالرياضيات',steps:5,glow:'#5a1f4a',names:['الخزانة','البلوزة 1','البلوزة 2','2 × 3 = 6','مبدأ العد والحلقات'],
  notes:['(3 دقائق) اسألي: كم طريقة للتنسيق؟ دعيهن يتوقعن (الخطأ الشائع: 5).','البلوزة هي الحلقة الخارجية، والبناطيل هي الداخلية.','البلوزة الثانية تمر على البناطيل الثلاثة كلها من جديد.','هذا هو مبدأ العد في الرياضيات.','اربطي: البلوزات = الحلقة الخارجية، والبناطيل = الحلقة الداخلية. بمبدأ العد نعرف عدد المخرجات دون أن نشغّل البرنامج.'],
  init:function(){$('#wb').innerHTML=BL.map(function(c,i){return '<span id="wb'+i+'">'+blouse(c)+'</span>'}).join('');$('#wp').innerHTML=PN.map(function(c,i){return '<span id="wp'+i+'">'+pants(c)+'</span>'}).join('');
    $('#outs').innerHTML=BL.map(function(b,i){return '<div class="orow" id="or'+i+'"><div class="rl">البلوزة '+(i+1)+'</div>'+PN.map(function(p,j){return '<div class="oft" id="of'+i+j+'">'+outfit(b,p)+'<span>'+(i*3+j+1)+'</span></div>'}).join('')+'</div>'}).join('')},
  on:function(k){for(var i=0;i<2;i++){$('#or'+i).classList.toggle('off',k<i+1);for(var j=0;j<3;j++)$('#of'+i+j).classList.toggle('on',k>=i+1)}
    $$('.wrow svg').forEach(function(s){s.classList.remove('pick')});if(k===1||k===2)$('#wb'+(k-1)+' svg').classList.add('pick');
    $('#mmsg').innerHTML=MM[k];$('#mmsg').classList.toggle('done',k>=3)}});
/* 10 سؤال 1 */
code('cq1',[['for i in range(3):','L1'],['    for j in range(4):','L2 hl'],['        print("i= ",i,"j= ",j)','L3']],{i:'vo',j:'vi'});
pq('s-q1','تقويم مرحلي جماعي',['(3 دقائق، والعداد دقيقتان) جماعي: تتناقش كل مجموعة وتتفق على إجابة واحدة، ثم ترفع كل طالبة بطاقتها بإجابة مجموعتها، وامسحي البطاقات. 80% فأكثر: أكملي. أقل من ذلك: أعيدي جولة الصناديق.','A (7): جمعت 3 + 4. B (6): لم تنتبه للتغيير. D (4): حسبت الداخلية فقط.'],false,120);

/* 11 while + for */
Deck.add({id:'s-ex2',title:'for داخل while',steps:4,glow:'#1f3a5c',on:function(k,el){timer(el,k===1,180)},leave:function(){clearInterval(tm);tm=null},names:['الكود','حلٌّ جماعي','المخرجات','الخلاصة'],
  notes:['(4 دقائق) حلٌّ جماعي: الخارجية هنا while، والداخلية for.','(العداد 3 دقائق يبدأ تلقائيًا) اطلبي من الطالبات كتابة الناتج معًا على السبورة. اسألي: متى تتوقف while؟ (حين تصبح a أكبر من 12).','4 ثم 7 ثم 10، وكل قيمة تتكرر 3 مرات.','أي نوع من الحلقات يمكن أن يدخل في أي نوع.'],
  init:function(){code('c2',[['a=4',''],['while a<=12:','L1'],['    for i in range(3):','L2'],['        print("a= ",a,"i= ",i)','L3'],['    a=a+3','L1']],{a:'vo',i:'vi'})}});


/* 12 المسافة البادئة */
Deck.add({id:'s-ind',title:'المسافة البادئة',steps:4,glow:'#4a1f2a',names:['الكودان','هل تتغير؟','المخرجات','الخلاصة'],
  notes:['(دقيقتان) الفرق الوحيد: موضع السطر الأخير.','دعي طالبتين تتوقعان.','في اليمين تزيد a داخل for، فتنتهي while بعد دورة واحدة.','المسافة البادئة ليست شكلًا، بل تحدد الحلقة التي ينتمي إليها الأمر.'],
  init:function(){code('c3a',[['a=4',''],['while a<=12:','L1'],['    for i in range(3):','L2'],['        print("a= ",a,"i= ",i)','L3'],['    a=a+3','L1 hl']],{a:'vo',i:'vi'});
    code('c3b',[['a=4',''],['while a<=12:','L1'],['    for i in range(3):','L2'],['        print("a= ",a,"i= ",i)','L3'],['        a=a+3','L2 hl']],{a:'vo',i:'vi'})}});

/* 13 سؤال 2 */

/* 14 القواعد */
Deck.add({id:'s-nrules',title:'قواعد الحلقات المتداخلة',steps:4,glow:'#4a3412',names:['القاعدة 1','القاعدة 2','القاعدة 3','القاعدة 4'],
  notes:['(دقيقتان) كل قاعدة نربطها بمشهد الضيافة.','لكل حلقة متغير خاص بها، مثل i وj في مثال الكتاب.','تذكّرن المضيّفة المستعجلة!','هذه القاعدة هي سبب الضرب: 2 × 3.']});

/* 18 الساعة: خطوة بخطوة */
var CS=[
 [0,0,0,[],'','ثلاث حلقات: <b class="o">hour</b> الخارجية، و<b style="color:#8fe3ff">min</b> الوسطى، و<b class="i">sec</b> الداخلية.'],
 [0,0,0,[2,3],'s','تبدأ الحلقة الداخلية: <b class="i">sec = 0</b>، فيُطبع <span class="lat">0 : 0 : 0</span>'],
 [0,0,1,[2,3],'s','تتقدم الثواني: <b class="i">sec = 1</b>، والدقيقة ما زالت 0.'],
 [0,0,2,[2,3],'s','<b class="i">sec = 2</b>… الثواني وحدها تتحرك.'],
 [0,0,59,[2,3],'s','تستمر الثواني حتى <b class="i">59</b>، ثم تنتهي حلقتها.'],
 [0,1,0,[1],'ms','انتهت حلقة الثواني، فتتقدم <b style="color:#8fe3ff">الدقيقة إلى 1</b>، وتبدأ <b class="i">الثواني من 0</b> من جديد.'],
 [0,1,1,[2,3],'s','تعود الثواني إلى الدوران: 0، 1، 2، …'],
 [0,59,59,[2,3],'ms','وهكذا… حتى تصل الدقائق إلى 59 والثواني إلى 59.'],
 [1,0,0,[0],'hms','انتهت حلقة الدقائق، فتتقدم <b class="o">الساعة إلى 1</b>، وتبدأ الدقائق والثواني من 0.'],
 [23,59,59,[],'hms','آخر سطر <span class="lat">23 : 59 : 59</span>، وتُنفَّذ <span class="lat">print</span> عدد <b class="lat g">24 × 60 × 60 = 86400</b> مرة، أي يومًا كاملًا.']
];
Deck.add({id:'s-clock',title:'الساعة الرقمية',steps:CS.length,glow:'#1f3a5c',
  names:['الكود','sec = 0','sec = 1','sec = 2','sec = 59','الدقيقة 1','الثواني من جديد','0:59:59','الساعة 1','86400'],
  notes:['(5 دقائق) ثلاث حلقات بدل حلقتين. اسألي: أي حلقة ستتحرك أولًا؟','الحلقة الأعمق تبدأ أولًا.','اسألي: هل تغيّرت الدقيقة؟','الثواني وحدها تتحرك.','اسألي قبل النقرة: ماذا سيُطبع بعد 0 : 0 : 59؟','هذا هو هدف الدرس: الوسطى لا تتقدم حتى تُكمل الداخلية دورتها.','الثواني تبدأ من 0 من جديد.','قفزنا إلى نهاية الساعة الأولى. اسألي: ماذا بعدها؟','الخارجية تتقدم بعد أن تُكمل الوسطى دورتها كاملة.','24 × 60 × 60 = 86400. الحلقة الأعمق هي الأسرع دائمًا.'],
  init:function(){code('c7',[['for hour in range(24):','L1'],['    for min in range(60):','L2'],['        for sec in range(60):','L3'],['            print(hour,":",min,":",sec)','']],{hour:'vo',min:'v3',sec:'vi'})},
  on:function(k){var S=CS[k],c=$('#clk');
    c.querySelector('.h').textContent=S[0];c.querySelector('.m').textContent=S[1];c.querySelector('.s').textContent=S[2];
    c.querySelector('.h').classList.toggle('chg',S[4].indexOf('h')>=0);c.querySelector('.m').classList.toggle('chg',S[4].indexOf('m')>=0);c.querySelector('.s').classList.toggle('chg',S[4].indexOf('s')>=0);
    lit('c7',S[3]);var g=$('#cmsg');g.innerHTML=S[5];g.classList.toggle('done',k===CS.length-1)}});

var NM=['نبدأ بحلقة كبيرة: <b style="color:#ff5a5a">السنة</b>، وهي دورة كاملة للأرض حول الشمس، فيها 12 شهرًا، وكل شهر فيه أسابيع. ثلاث حلقات متداخلة.','نضيف حلقة أعمق: كل أسبوع فيه <b style="color:#3ddc97">7 أيام</b>.','وكل يوم فيه <b style="color:#8fe3ff">24 ساعة</b>.','وكل ساعة فيها <b style="color:#a99bff">60 دقيقة</b>.','وكل دقيقة فيها <b class="i">60 ثانية</b>. سبع حلقات متداخلة!','مثل برنامج الساعة الرقمية، لكن بحلقات أكثر: كل حلقة داخلية تُكمل دورتها قبل أن تتقدم الحلقة التي تحتويها.'];
Deck.add({id:'s-subj',title:'الربط بالمواد الأخرى',steps:6,glow:'#1f3a5c',names:['السنة والأشهر والأسابيع','+ الأيام','+ الساعات','+ الدقائق','+ الثواني','الخلاصة'],
  notes:['(دقيقتان) العلوم – دورات الكواكب: السنة دورة الأرض حول الشمس، واليوم دوران الأرض حول نفسها. نبدأ بثلاث حلقات: السنة ← الأشهر ← الأسابيع.','اسألي: هل يمكن أن نضيف حلقة أعمق؟ ما الذي داخل الأسبوع؟','داخل اليوم؟','داخل الساعة؟','داخل الدقيقة؟ الحلقة يمكن أن تكبر بإضافة حلقات أعمق.','هذه الفكرة سنبرمجها في آخر الدرس بمثال الساعة الرقمية.'],
  on:function(k){var show=Math.min(7,k+3);for(var n=0;n<7;n++)$('#nv'+n).classList.toggle('off',n>=show);$('#nmsg').innerHTML=NM[k];$('#nmsg').classList.toggle('done',k===5)}});
Deck.add({id:'s-links',title:'روابط الدرس',steps:3,glow:'#2a4a3a',names:['الإتقان والصبر','منصات وطني','في يومي'],notes:['(دقيقتان) الصبر والإتقان: الحلقة الداخلية لا تستعجل، تُكمل كل تكراراتها.','مدرستي: لكل فصل ثم لكل طالبة، اسألي: أي الحلقتين الخارجية؟ (الفصول).','اسألي: من تذكر مثالًا من يومها تُنهي فيه شيئًا قبل أن تنتقل لغيره؟']});
/* 19 السؤال الأخير */
code('cq3',[['for hour in range(24):','L1'],['    for min in range(60):','L2'],['        for sec in range(60):','L3'],['            print(hour,":",min,":",sec)','']],{hour:'vo',min:'v3',sec:'vi'});
pq('s-q3','تقويم نهائي فردي',['(دقيقتان) فردي: كل طالبة تجيب وحدها دون نقاش.','A: ظنت أن الثواني تصل إلى 60. B: ظنت أن الساعة تتقدم. D: لم تنتبه أن الثواني تبدأ من 0.']);
Deck.add({id:'s-hw',title:'الواجب',steps:2,glow:'#4a3412',names:['الواجب','عبارة الختام'],notes:['ذكّري الطالبات بموعد تسليم الواجب على منصة مدرستي.','اختمي الدرس: كما تتكرر الحلقة حتى تكتمل، نكرر التدريب حتى نُتقن.']});
Deck.start();
})();
