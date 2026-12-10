const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
function selectTab(selected, focus = false) {
  const changed=selected.getAttribute("aria-selected")!=="true";
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
  if(changed&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    const panel=document.getElementById(selected.getAttribute("aria-controls"));
    panel.animate([{opacity:.72,transform:"translateY(6px)"},{opacity:1,transform:"translateY(0)"}],{duration:270,easing:"ease-out"});
  }
  if (focus) selected.focus();
}
for (const tab of tabs) {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(tab);
    const destinations = {
      ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
      ArrowRight: tabs[(index + 1) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1],
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    selectTab(destinations[event.key], true);
  });
}
function revealLinkedPrice() {
  const panel = document.getElementById(location.hash.slice(1))?.closest('[role="tabpanel"]');
  if (panel) selectTab(document.getElementById(panel.getAttribute('aria-labelledby')));
}
revealLinkedPrice();
window.addEventListener('hashchange', revealLinkedPrice);
const form=document.querySelector('#booking-form');
const choices=document.querySelector('#service-choices');
const vehicle=form.querySelector('.car-fields');
const message=document.querySelector('#booking-message');
const rooms=form.elements.rooms;
function syncRooms(){
  const multi=choices.querySelector('input[value="multiple"]')?.checked===true;
  rooms.closest('label').hidden=!multi;
  rooms.disabled=!multi;
  rooms.required=multi;
}
choices.addEventListener('change',syncRooms);
const services=[
  ['ceiling','Потолок'],['seats','Все сиденья'],['floor','Пол салона'],['plastic','Пластик'],['doors','Дверные карты'],['trunk','Багажник'],
];
let section;
function syncForm(){
  const car=tabs[0].getAttribute('aria-selected')==='true';
  if(section===car)return;
  section=car;
  vehicle.hidden=!car;
  for(const name of ['make','model']){
    form.elements[name].disabled=!car;
    form.elements[name].required=car;
  }
  choices.replaceChildren();
  for(const [id,title] of car?services:[['room','Одна комната'],['multiple','Несколько комнат']]){
    const label=document.createElement('label');
    label.className='choice';
    const input=document.createElement('input');
    input.type=car?'checkbox':'radio';input.name='services';input.value=id;input.checked=id==='room';
    label.append(input,title);choices.append(label);
  }
  syncRooms();
}
new MutationObserver(syncForm).observe(tabs[0],{attributes:true,attributeFilter:['aria-selected']});
syncForm();
const localTime=(days)=>new Date(Date.now()+5*3600e3+days*864e5).toISOString().slice(0,16);
function refreshTime(){
  form.elements.appointment.min=localTime(0);
  form.elements.appointment.max=localTime(179);
}
form.elements.appointment.addEventListener('focus',refreshTime);
refreshTime();
form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  if (!data.getAll('services').length) {
    message.textContent = 'Выберите хотя бы одну услугу.';
    choices.querySelector('input').focus();
    return;
  }
  message.textContent = 'Демо: форма заполнена. Заявка не отправлена.';
});
function drawTabModels(){
  const draw=(name,paint)=>{
    const ctx=document.querySelector('[data-tab-model="'+name+'"]')?.getContext('2d');
    if(!ctx)return;
    ctx.scale(2,2);
    function poly(points,color){
      ctx.beginPath();
      for(const [i,[x,y]] of points.entries())i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    function oval(x,y,rx,ry,color){
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    function round(x,y,w,h,r,color){
      ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
    }
    paint(poly,oval,round);
  };
  draw('car',(poly,oval,round)=>{
    oval(32,35,28,5,'#10131795');
    round(9,24,44,10,5,'#244652');
    for(const x of [17,45]){
      oval(x,32,5.6,6,'#151921');oval(x,32,3.2,3.5,'#adbac3');oval(x,32,1.3,1.45,'#61737f');
    }
    poly([[7,26],[10,21],[16,18],[22,11],[37,10],[44,13],[50,19],[58,22],[60,26],[55,32],[50,33],[50,28],[45,26],[40,28],[39,32],[23,33],[22,28],[17,26],[12,28],[12,32],[8,30]],'#4d9aad');
    poly([[22,11],[37,10],[44,13],[50,19],[35,19],[29,14]],'#99d0df');
    poly([[22,13],[29,14],[34,19],[17,20]],'#2f4d5e');
    poly([[37,12],[43,14],[48,18],[36,18],[31,14]],'#466575');
    poly([[48,19],[57,22],[59,25],[51,26],[39,24],[35,20]],'#76c0d0');
    poly([[59,25],[60,27],[55,32],[50,32],[51,27]],'#326877');
    poly([[53,25],[59,24],[58,27],[52,28]],'#f2e7c4');
    round(8,24,4,2,1,'#ec8a92');
    round(25,23,5,1.2,.6,'#a4d5dc');
  });
  draw('room',(poly,oval,round)=>{
    oval(32,37,26,5,'#10131795');
    poly([[5,30],[29,21],[58,30],[35,41],[5,33]],'#8a6c58');
    poly([[5,30],[29,21],[58,30],[35,38]],'#d5b78e');
    poly([[5,30],[5,13],[29,5],[29,21]],'#778d87');
    poly([[29,5],[58,14],[58,30],[29,21]],'#b8c5b6');
    poly([[37,10],[49,14],[49,21],[37,17]],'#e4e6cc');
    poly([[38,12],[48,15],[48,19],[38,16]],'#8dadc0');
    poly([[16,28],[30,23],[47,29],[33,35]],'#ac806d');
    poly([[19,28],[30,24],[44,29],[33,34]],'#d6a797');
    poly([[10,19],[25,14],[33,17],[19,22]],'#7ea89f');
    poly([[10,19],[19,22],[19,28],[10,25]],'#4c7068');
    poly([[19,22],[33,17],[33,23],[19,28]],'#648d82');
    poly([[10,15],[24,11],[28,13],[28,17],[10,23]],'#8fbcb0');
    poly([[15,17],[19,16],[22,18],[18,20]],'#ead9b5');
    round(49,25,5,6,1,'#b67e5c');oval(51.5,23,3.5,4.4,'#59865b');
  });
}
drawTabModels();
