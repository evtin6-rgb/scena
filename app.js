'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const stages = {prep:'Подготовка', negotiation:'На согласовании', confirmed:'Подтверждено', done:'Завершено', cancelled:'Отменено'};
const tabs = {details:'Карточка', tasks:'Чек-лист', questions:'Согласования', songs:'Репертуар', timing:'Тайминг'};
const formats = ['Бал','Свадьба','Корпоратив','День рождения','Ресторан','Бар','Частный вечер','Другое','Перелёт'];
const roles = ['Пианист-вокалист','Ведущий','Пианист-вокалист и ведущий','Организатор'];
const contracts = ['Уточнить','Нет договора','Не требуется','Готовится','Подготовлен','Отправлен','Подписан'];
const taskTypes = ['Техника','Организация','Репетиция','Документы','Оплата','Другое'];
const id = () => crypto.randomUUID();
const item = (title,type,note='') => ({id:id(),title,type,note,done:false});
const blank = () => ({id:id(), title:'', date:'', time:'', venue:'', format:'Другое', role:roles[0], duration:'', fee:'', deposit:'', contact:'', contract:contracts[0], stage:'prep', note:'', tasks:[],questions:[],songs:[],timing:[],step:0});
function seed(){
  return [11,18,19,25,26,31].map(day=>({...blank(),title:day===31?'Великий Голливуд · Новогодняя ночь':'Великий Голливуд · Сборный корпоратив',date:'2026-12-'+day,format:'Корпоратив',role:'Ведущий',stage:'negotiation',note:day===11?'Дата под вопросом.':'Уточнить подтверждение даты и программу с организатором.',tasks:[item('Проверить управление презентацией с телефона','Техника'),item(day===31?'Подготовить сценарий с отсчётом до полуночи':'Подготовить сценарий и интерактивы для команд компаний','Репетиция')],questions:[item('Уточнить площадку, время начала и состав компаний','Организация')]}));
}
const key='evtin-stage-desk-v1';
const dataRevision = 29;
function withoutWithdrawnDecemberSix(records){
  return records.filter(event=>{
    if(event.date!=='2026-12-06')return true;
    const title=event.title||'';
    const venue=event.venue||'';
    const tomsk=event.id==='dec-2026-tomsk-flight'||((event.format==='Перелёт'||/перел[её]т|рейс/i.test(title))&&/томск/i.test(title+' '+venue));
    const strelna=/бал\s+в\s+стрельне|бал\s*[·—-]\s*show company/i.test(title)||
      ((event.format==='Бал'||/\bshow company\b/i.test(title))&&/летний дворец|стрельн/i.test(title+' '+venue));
    return !tomsk&&!strelna;
  });
}
const isFlight = event => event.format === 'Перелёт';
function addDecemberDates(records){
  const note = (event, text) => {
    if(!event.note.includes(text))event.note = [event.note,text].filter(Boolean).join('\n');
  };
  for(const day of ['04','08','11']){
    const date = '2026-12-'+day;
    const existing = records.filter(event=>event.date===date&&!isFlight(event));
    if(existing.length){
      if(day==='11'){
        const hollywood=existing.find(event=>event.title.startsWith('Великий Голливуд'));
        if(hollywood)note(hollywood,'Иван сообщил о выступлении 11 декабря. Уточнить, относится ли оно к этому корпоративу.');
      }
      continue;
    }
    records.push({...blank(),id:'dec-2026-show-'+day,title:'Выступление '+day+' декабря',date,role:'',
      note:'Дата указана Иваном. Формат, время, площадку и условия нужно уточнить.'});
  }
  return records;
}
function applyTelegramUpdate(records){
  const append = (event, text) => {
    if(!event.note.includes(text))event.note = [event.note,text].filter(Boolean).join('\n');
  };
  const fill = (event, fields) => {
    for(const [field,value] of Object.entries(fields)){
      if(!event[field])event[field]=value;
    }
  };
  const add = (recordId, fields) => {
    const event = {...blank(),id:recordId,...fields};
    records.push(event);
    return event;
  };


  const fourth = records.find(event=>event.id==='dec-2026-show-04');
  if(fourth){
    fill(fourth,{time:'21:00',duration:'Ориентир: 2 часа'});
    fourth.note=fourth.note.replace('Дата указана Иваном. Формат, время, площадку и условия нужно уточнить.','Иван подтвердил дату. Площадку, формат и оплату нужно уточнить.');
    append(fourth,'Ориентир 21:00–23:00 из пересланного сообщения Ивана от 21 ноября. Связь с конкретной площадкой пока не подтверждена.');
  }

  const hollywood = records.filter(event=>event.title.startsWith('Великий Голливуд'));
  for(const event of hollywood){
    const day=event.date.slice(-2);
    if(event.date==='2026-12-11'){
      event.stage='cancelled';
      event.note=event.note.replace('Дата под вопросом.','').replace('Иван сообщил о выступлении 11 декабря. Уточнить, относится ли оно к этому корпоративу.','').trim();
      fill(event,{venue:'Delmar, проспект Славы, 43/49, Санкт-Петербург',contact:'Дарья Ламсардис'});
      append(event,'Дарья сообщила в Telegram, что сборный корпоратив 11 декабря отменён.');
    }else if(event.date.startsWith('2026-12-')&&['18','19','25','26','31'].includes(day)){
      const newYear=day==='31';
      if(event.stage==='negotiation'||event.stage==='prep')event.stage='confirmed';
      fill(event,{
        venue:'Delmar, проспект Славы, 43/49, Санкт-Петербург',contact:'Дарья Ламсардис',
        time:newYear?'22:00':'20:00',duration:newYear?'5 часов, до 03:00 1 января':'3 часа, до 23:00',
        fee:newYear?'40 000 ₽':'20 000 ₽'
      });
      event.note=event.note.replace('Уточнить подтверждение даты и программу с организатором.','').trim();
      append(event,'Дарья подтвердила бронь. Дресс-код — строгая классика. Диджей от площадки. Стыковка с ним заранее, в первый день приехать с запасом на настройку.');
      append(event,newYear
        ?'Розыгрыш, интерактивы, Дед Мороз и Снегурочка. С 01:00 до 03:00 возможны караоке или работа ведущего. Караоке-машины нет, сервис согласовать с диджеем.'
        :'Розыгрыш, пара интерактивов, Дед Мороз и Снегурочка. Финал можно провести с караоке.');
    }
  }
  if(!records.some(event=>event.date==='2026-12-11'&&!isFlight(event)&&!event.title.startsWith('Великий Голливуд'))){
    add('dec-2026-show-11',{title:'Выступление 11 декабря',date:'2026-12-11',role:'',
      note:'Дата указана Иваном. Площадка, время, оплата и организатор в найденной переписке не установлены.'});
  }
  if(!records.some(event=>event.date==='2026-12-03'&&/стрит|уличн/i.test(event.title))){
    add('dec-2026-street-03',{title:'Уличное выступление и съёмка',date:'2026-12-03',time:'18:00',duration:'Окно 18:00–22:00',role:'Пианист-вокалист',contact:'Даня Бар',stage:'negotiation',
      note:'С Даней обсудили съёмку на стрите 3 декабря. Место обещали уточнить. Время 19:00 в переписке относилось к другой съёмке.'});
  }
  const wedding = records.find(event=>event.date==='2026-12-27'&&event.format==='Свадьба'&&
    (event.id==='dec-2026-wedding-27'||/фонтанк|ворошилов|voroshilova/i.test(event.title+' '+event.contact+' '+event.venue)));
  const weddingFields = {title:'Свадьба · Фонтанка',date:'2026-12-27',format:'Свадьба',time:'20:00',venue:'Набережная реки Фонтанки, 118д, Санкт-Петербург',duration:'1 час, до 21:00',role:'',contact:'Александра Ворошилова (Sasha Voroshilova)'};
  const weddingEvent = wedding ?? add('dec-2026-wedding-27',{...weddingFields,stage:'negotiation',deposit:'Обсуждалась',contract:'Готовится'});
  if(wedding)fill(wedding,weddingFields);
  append(weddingEvent,'В чате закреплены время и адрес. 17 ноября встретились по договору и предоплате. Сумма, подписи и поступление денег в найденных сообщениях не подтверждены.');
  return records;
}
function applyKnotsBooking(records){
  const date = '2026-12-11';
  const id = 'dec-2026-show-11';
  let event = records.find(record=>record.date===date&&/38\s*узлов/i.test(record.title+' '+record.venue)) ??
    records.find(record=>record.id===id);
  if(!event){
    event = {...blank(),id,date};
    records.push(event);
  }
  if(!event.title||event.title==='Выступление 11 декабря')event.title='Выступление · 38 узлов';
  if(event.stage!=='done')event.stage='confirmed';
  if(event.format==='Другое')event.format='Бар';
  for(const [key,value] of Object.entries({
    venue:'Бар «38 узлов», Гороховая ул., 35–37, Санкт-Петербург',
    time:'20:00',duration:'2 часа, до 22:00',fee:'8 000 ₽',
    role:'Пианист-вокалист',contact:'Дарья, управляющая бара (Dasha Dasha)'
  })){
    if(!event[key])event[key]=value;
  }
  const notes = [
    'В Telegram Дарья подтвердила 11 декабря, 20:00–22:00. Предложение 8 000 ₽ за два часа принято.',
    'У бара есть колонка и пульт. Иван привозит пианино, стойку, микрофон и провода.',
    'Программа: русские и зарубежные песни, рок, поп и джаз. По просьбе бара исключить Асти, «Король и Шут» и «Жуки».',
    'Такси от Владимирской до бара и обратно запрошено отдельно. Ориентир — около 600 ₽ за обе поездки, согласия пока нет.'
  ];
  const previous = event.note.replace('Дата указана Иваном. Площадка, время, оплата и организатор в найденной переписке не установлены.','').trim();
  event.note=[previous,...notes.filter(note=>!previous.includes(note))].filter(Boolean).join('\n');
}
function applyConfirmedVenues(records){
  for(const [day,venue] of [['04','Современник'],['08','Планетарий']]){
    const date = '2026-12-'+day;
    const recordId = 'dec-2026-show-'+day;
    const event = records.find(record=>record.id===recordId) ??
      records.find(record=>record.date===date&&!isFlight(record)&&(!record.venue||record.venue.includes(venue)));
    if(!event){
      records.push({...blank(),id:recordId,date,title:'Выступление · '+venue,venue,role:'',stage:'confirmed',
        note:'Дата и площадка подтверждены Иваном.'});
      continue;
    }
    if(!event.title||event.title==='Выступление '+day+' декабря')event.title='Выступление · '+venue;
    if(!event.venue||!event.venue.includes(venue))event.venue=venue;
    if(event.stage==='prep'||event.stage==='negotiation')event.stage='confirmed';
    event.note=event.note
      .replace('Иван подтвердил дату. Площадку, формат и оплату нужно уточнить.','Иван подтвердил дату и площадку. Формат и оплату нужно уточнить.')
      .replace('Дата указана Иваном. Формат, время, площадку и условия нужно уточнить.','Иван подтвердил дату и площадку. Формат, время и условия нужно уточнить.')
      .replace('Связь с конкретной площадкой пока не подтверждена.','Время нужно подтвердить.');
  }
}
function applySovremennikDetails(records){
  for(const event of records){
    if(event.role===roles[0])event.role=roles[2];
  }
  const event = records.find(record=>record.date==='2026-12-04'&&record.venue.includes('Современник'));
  if(!event)return;
  Object.assign(event,{
    time:'21:00',duration:'21:00–23:00 · два блока по 45 минут',role:roles[2],
    fee:'8 000 ₽',deposit:'Нет',contract:'Нет договора',
    contact:event.contact||'Представитель площадки в Telegram'
  });
  const details = 'Два музыкальных блока по 45 минут с общением с залом. С собой микрофон, провод и стойка.';
  const note = event.note
    .replace('Иван подтвердил дату и площадку. Формат и оплату нужно уточнить.','')
    .replace('Ориентир 21:00–23:00 из пересланного сообщения Ивана от 21 ноября. Время нужно подтвердить.','')
    .trim();
  event.note = note.includes(details)?note:[note,details].filter(Boolean).join('\n');
  const task = 'Взять микрофон, провод и стойку';
  if(!event.tasks.some(entry=>entry.title===task))event.tasks.push(item(task,'Техника'));
  const questions = [
    ['Уточнить точный адрес и время приезда','Организация'],
    ['Согласовать время начала второго блока','Организация'],
    ['Уточнить, какие песни или пожелания есть у площадки','Репетиция']
  ];
  for(const [title,type] of questions){
    if(!event.questions.some(entry=>entry.title===title))event.questions.push(item(title,type));
  }
  if(!event.timing.length){
    event.timing.push(
      {...item('Первый блок','','Приветствие, песни и общение с залом · 45 минут.'),time:'21:00'},
      {...item('Второй блок','','Песни и общение с залом · 45 минут. Точное начало уточнить.'),time:''}
    );
  }
}
function applyPlanetariumDetails(records){
  const event = records.find(record=>record.date==='2026-12-08'&&/планетарий/i.test(record.venue));
  if(!event)return;
  if(event.title==='Выступление · Планетарий')event.title='Выступление · Планетарий № 1';
  Object.assign(event,{
    venue:'Планетарий № 1, Санкт-Петербург, наб. Обводного канала, д. 74, лит. Ц',
    time:'22:00',duration:'1 блок, длительность уточняется',role:roles[2],
    fee:'15 000 ₽',contact:'Екатерина (Telegram)'
  });
  const equipment='Привезти полный комплект оборудования';
  if(!event.tasks.some(task=>task.title===equipment))event.tasks.push(item(equipment,'Техника'));
  const questions=[
    ['Уточнить длительность музыкального блока','Организация'],
    ['Согласовать вход, время приезда и саундчек с Екатериной','Техника']
  ];
  for(const [title,type] of questions){
    if(!event.questions.some(question=>question.title===title))event.questions.push(item(title,type));
  }
  if(!event.timing.length){
    event.timing.push({...item('Музыкальный блок','','Выступление с общением с залом. Длительность согласовать с Екатериной.'),time:'22:00'});
  }
  event.note=event.note
    .replace('Иван подтвердил дату и площадку. Формат, время и условия нужно уточнить.','')
    .replace('Дата и площадка подтверждены Иваном.','')
    .trim();
}
function applyPlanetariumTiming(records){
  const event = records.find(record=>record.date==='2026-12-08'&&/планетарий/i.test(record.venue));
  if(!event)return;
  event.duration='1 блок · 60 минут, до 23:00';
  const durationQuestion=event.questions.find(question=>question.title==='Уточнить длительность музыкального блока');
  if(durationQuestion)durationQuestion.done=true;
  const soundcheck=event.questions.find(question=>question.title==='Согласовать вход, время приезда и саундчек с Екатериной');
  if(soundcheck)soundcheck.title='Согласовать вход и саундчек с Екатериной';
  if(!event.timing.some(step=>step.time==='21:30'&&step.title==='Приезд на площадку')){
    event.timing.push({...item('Приезд на площадку','','Монтаж своего оборудования.'),time:'21:30'});
  }
  const block=event.timing.find(step=>step.time==='22:00'&&step.title==='Музыкальный блок');
  if(block){
    block.note=block.note.replace('Длительность согласовать с Екатериной.','Один блок до 23:00.');
  }
}
function applyKnotsTiming(records){
  const event = records.find(record=>record.date==='2026-12-11'&&/38\s*узлов/i.test(record.title+' '+record.venue));
  if(!event)return;
  event.duration='20:00–22:00 · два блока по 45 минут';
  const taxi='Такси от Владимирской до бара и обратно согласовано.';
  event.note=event.note.replace('Такси от Владимирской до бара и обратно запрошено отдельно. Ориентир — около 600 ₽ за обе поездки, согласия пока нет.','').trim();
  if(!event.note.includes(taxi))event.note=[event.note,taxi].filter(Boolean).join('\n');
  const gear='Взять пианино, стойку, микрофон и провода';
  if(!event.tasks.some(task=>task.title===gear))event.tasks.push(item(gear,'Техника'));
  const arrival='Уточнить время приезда и подключения к пульту';
  if(!event.questions.some(question=>question.title===arrival))event.questions.push(item(arrival,'Техника'));
  if(!event.timing.length){
    event.timing.push(
      {...item('Первый блок','','Песни и общение с залом · 45 минут.'),time:'20:00'},
      {...item('Второй блок','','Песни и общение с залом · 45 минут. Точное начало уточнить.'),time:''}
    );
  }
}
function applyDelmarProgram(records){
  const dates = ['18','19','25','26'].map(day=>'2026-12-'+day);
  const program = 'Одна программа «Великий Голливуд» для вечеров 18, 19, 25 и 26 декабря. Команды формируются по компаниям. Ответы комбинированные: через QR-код и устно от капитанов.';
  const quiz = [
    'Предложенные раунды киноквиза, всего около 20–25 минут:',
    '• «Угадай фильм по кадру» — ответы команд по QR-коду, 5 минут.',
    '• «Музыкальный Голливуд» — угадать фильм по саундтреку, 5 минут.',
    '• «Кино наоборот» — устные ответы капитанов, 5 минут.',
    '• «Голливудский финал» — командные ответы, двойные баллы, 5–7 минут.'
  ].join('\n');
  const rundown = [
    ['20:00','Приветствие и знакомство с компаниями','Первые 30 минут: познакомиться с компаниями за столами и представить каждую всему залу.'],
    ['20:30','Пауза','10–15 минут. Подготовить экран и подключение команд к презентации.'],
    ['20:45','Экранные интерактивы и розыгрыши','Старт ориентировочный, после паузы. Два интерактива с розыгрышами: киноквиз и второй блок, который нужно выбрать. Флешмоб обсуждался как один из вариантов.\n\n'+quiz],
    ['22:00','Дед Мороз и Снегурочка','Ориентировочное время выхода, уточнить с площадкой и диджеем.'],
    ['22:30','Караоке, танцы и свободное общение','Последние 30 минут. Дать желающим допеть.']
  ];
  const projection='Управлять презентацией с телефона. С ноутбука выводить её на экран. Телефон и ноутбук подключить к общей Wi-Fi сети. Проверить крупный экран, звук, QR-код и отправку ответов.';
  for(const event of records){
    if(!dates.includes(event.date)||!event.title.startsWith('Великий Голливуд'))continue;
    if(!event.note.includes(program))event.note=[event.note,program].filter(Boolean).join('\n');
    if(!event.timing.length){
      event.timing.push(...rundown.map(([time,title,note])=>({...item(title,'',note),time})));
    }
    const presentation=event.tasks.find(task=>task.title==='Проверить управление презентацией с телефона');
    if(presentation&&!presentation.note)presentation.note=projection;
    const roster=event.questions.find(question=>question.title==='Уточнить площадку, время начала и состав компаний'&&!question.done);
    if(roster)roster.title='Уточнить состав компаний и имена для представления';
    const questions=[
      ['Выбрать второй интерактив и согласовать призы','Организация'],
      ['Согласовать выход Деда Мороза и Снегурочки и запуск караоке','Организация']
    ];
    for(const [title,type] of questions){
      if(!event.questions.some(question=>question.title===title))event.questions.push(item(title,type));
    }
  }
}
function applyObvodnyBooking(records){
  const date = '2026-12-29';
  const recordId = 'dec-2026-obvodny-29';
  let event = records.find(record=>record.date===date&&!isFlight(record)&&(
    record.id===recordId||/kanntora|виктория\s+кан(?:\s|$)/iu.test(record.contact)||
    (/обводн/i.test(record.venue)&&/118\s*ау/i.test(record.venue))
  ));
  if(!event){
    event = {...blank(),id:recordId,date,title:'Выступление · Обводный канал',stage:'confirmed'};
    records.push(event);
  }
  const fields = {
    time:'18:00',venue:'Санкт-Петербург, наб. Обводного канала, 118АУ',
    duration:'Уточнить',fee:'10 000 ₽',deposit:'Нет, оплата сразу после выступления',
    contact:'Виктория Кан (@Kanntora)'
  };
  for(const [field,value] of Object.entries(fields)){
    if(!event[field])event[field]=value;
  }
  if(event.stage==='prep'||event.stage==='negotiation')event.stage='confirmed';

  const notes = [
    'Сбор в 17:00, начало выступления в 18:00 МСК.',
    'Иван привозит всё оборудование. Такси в обе стороны оплачивает Иван из гонорара.'
  ];
  event.note = [event.note,...notes.filter(note=>!event.note.includes(note))].filter(Boolean).join('\n');
  const gear = 'Взять всё оборудование';
  if(!event.tasks.some(task=>task.title===gear))event.tasks.push(item(gear,'Техника'));
  const duration = 'Уточнить длительность и время окончания выступления';
  if(!event.questions.some(question=>question.title===duration))event.questions.push(item(duration,'Организация'));
  const timing = [
    ['16:30','Вызвать такси'],
    ['17:00','Сбор на площадке'],
    ['18:00','Начало выступления']
  ];
  for(const [time,title] of timing){
    if(!event.timing.some(step=>step.title===title)){
      event.timing.push({...item(title,'Организация'),time});
    }
  }
}
function moveObvodnyToDecember27(records){
  const oldDate = '2026-12-29';
  const date = '2026-12-27';
  const matches = event => !isFlight(event)&&(
    event.id==='dec-2026-obvodny-29'||
    /kanntora|виктория\s+кан(?:\s|$)/iu.test(event.contact)||
    /обводн/i.test(event.title+' '+event.venue)&&/(?:\b118\s*(?:ау)?(?:$|[\s,]))/iu.test(event.venue)
  );
  const event = records.find(e=>e.date===oldDate&&matches(e)) ??
    records.find(e=>e.id==='dec-2026-obvodny-29'&&e.date===date);
  if(!event)return;
  event.date=date;
  event.time='16:00';
  const oldNote='Сбор в 17:00, начало выступления в 18:00 МСК.';
  const newNote='27 декабря: в 15:00 МСК приехать для установки оборудования, в 16:00 МСК начало мероприятия.';
  const notes=event.note.replace(oldNote,'').split('\n').filter(line=>line.trim()&&line!==newNote);
  event.note=[newNote,...notes].join('\n');
  event.timing=event.timing.filter(step=>!(step.title==='Вызвать такси'&&step.time==='16:30'));
  const updateStep=(titles,title,time)=>{
    const step=event.timing.find(entry=>titles.includes(entry.title));
    if(step){step.title=title;step.time=time;}
    else event.timing.push({...item(title,'Организация'),time});
  };
  updateStep(['Сбор на площадке','Установка оборудования'],'Установка оборудования','15:00');
  updateStep(['Начало выступления','Начало мероприятия'],'Начало мероприятия','16:00');
}
function addJanuarySovremennik(records){
  for(const day of ['01','29']){
    const date='2027-01-'+day;
    const recordId='jan-2027-sovremennik-'+day;
    if(records.some(event=>event.id===recordId||
      (event.date===date&&/современник/i.test(event.title+' '+event.venue))))continue;
    records.push({...blank(),id:recordId,title:'Выступление · Современник',date,time:'21:00',
      venue:'Современник, ул. Некрасова, 1/38, Санкт-Петербург',format:'Бар',role:'Пианист-вокалист',
      duration:'2 часа, до 23:00',stage:'confirmed'});
  }
}
function applyJanuarySovremennikTerms(records){
  for(const day of ['01','29']){
    const date='2027-01-'+day;
    const event=records.find(e=>e.id==='jan-2027-sovremennik-'+day&&e.date===date) ??
      records.find(e=>e.date===date&&/современник/i.test(e.title+' '+e.venue));
    if(!event||['cancelled','done'].includes(event.stage))continue;
    if(!event.duration||event.duration==='2 часа, до 23:00')event.duration='21:00–23:00 · два блока по 45 минут';
    if(!event.role||event.role===roles[0])event.role=roles[2];
    if(!event.fee)event.fee='8 000 ₽';
    if(!event.deposit)event.deposit='Нет';
    if(!event.contract||event.contract===contracts[0])event.contract='Нет договора';
    const details='Два музыкальных блока по 45 минут с общением с залом. С собой микрофон, провод и стойка.';
    if(!event.note.includes(details))event.note=[event.note,details].filter(Boolean).join('\n');
    const task='Взять микрофон, провод и стойку';
    if(!event.tasks.some(entry=>entry.title===task))event.tasks.push(item(task,'Техника'));
  }
}
function addPartizanDecemberBooking(records){
  const date='2026-12-14';
  const recordId='dec-2026-partizan-14';
  if(records.some(e=>e.id===recordId||(e.date===date&&/парашютн|partizan|мероприятие.*приморском/i.test([e.title,e.venue,e.contact].join(' ')))))return;
  records.push({...blank(),id:recordId,title:'Ведущий · мероприятие в Приморском районе',date,time:'15:00',
    duration:'15:00–17:00 МСК',venue:'Санкт-Петербург, Приморский район',role:'Ведущий',stage:'confirmed',
    note:'Время по последнему закрепу. Адрес и рабочие детали в личном Google Календаре.',
    tasks:[item('Взять куб и микрофон','Техника'),item('Подготовить образ total black и чёрные туфли','Организация')]});
}
function addCherichDecemberBooking(records){
  const date='2026-12-16';
  const recordId='dec-2026-cherich-16';
  if(records.some(e=>e.id===recordId||(e.date===date&&/cherich|черич|мал(ая|ой) посадск/i.test([e.title,e.venue].join(' ')))))return;
  records.push({...blank(),id:recordId,title:'Выступление · Cherich',date,time:'18:00',
    duration:'Начало в 18:00 МСК; время окончания не согласовано',venue:'Ресторан Cherich, Санкт-Петербург',format:'Ресторан',role:'Пианист-вокалист',stage:'confirmed',
    note:'Программа и время выхода уточняются. Условия и контакт в личном Google Календаре.',
    tasks:[item('Взять электронное пианино','Техника')]});
}

function addDecemberMiniEvent(records){
  const date='2026-12-20';
  const recordId='dec-2026-mini-event-20';
  if(records.some(e=>e.id===recordId||(e.date===date&&/мини[\s-]*мероприятие/i.test(e.title))))return;
  records.push({...blank(),id:recordId,title:'Мини-мероприятие',date,time:'18:00',
    duration:'Предварительно 18:00–21:00 МСК; точная длительность уточняется',
    venue:'Санкт-Петербург, ближе к центру. Площадка уточняется.',
    stage:'negotiation',
    note:'20 гостей. На площадке есть колонка с Bluetooth. 18:00–21:00 — последний ориентир; ранее обсуждали около 4 часов.',
    questions:[item('Уточнить площадку и адрес','Организация'),item('Подтвердить время и длительность','Организация')]});
}
function applyDecemberSytinDetails(records){
  const date='2026-12-20';
  const event=records.find(e=>e.id==='dec-2026-mini-event-20') ??
    records.find(e=>e.date===date&&/мини[\s-]*мероприятие|сытин/i.test(e.title));
  if(!event||event.date!==date)return;
  if(event.title==='Мини-мероприятие')event.title='Мини-мероприятие · Сытинъ';
  event.time='18:00';
  event.venue='Ресторан «Сытинъ», Санкт-Петербург, Измайловский проспект, 2А';
  event.duration='3 часа · ориентир 18:00–21:00 МСК';
  const old=' 18:00–21:00 — последний ориентир; ранее обсуждали около 4 часов.';
  const current='Егор начинает мероприятие в 15:00 МСК. Иван приезжает позже и завершает торжество; его блок — 3 часа, ориентир 18:00–21:00 МСК. Время передачи программы и точный зал пока не подтверждены.';
  const base=event.note.replace(old,'').replace('Начало мероприятия в 15:00 МСК. Точный зал и время окончания не подтверждены.','').trim();
  event.note=[base,...(base.includes(current)?[]:[current])].filter(Boolean).join('\n');
  for(const q of event.questions){
    if(q.title==='Уточнить площадку и адрес')q.title='Уточнить точный зал';
    if(['Подтвердить время и длительность','Уточнить время окончания'].includes(q.title))q.title='Согласовать время передачи программы';
  }
}
function addJanuaryKnotsBooking(records){
  const date='2027-01-09';
  const recordId='jan-2027-knots-09';
  if(records.some(e=>e.id===recordId||(e.date===date&&/38\s*узл|горохов.*35/i.test([e.title,e.venue].join(' ')))))return;
  records.push({...blank(),id:recordId,title:'Выступление · 38 узлов',date,
    duration:'Время уточняется',venue:'Бар «38 узлов», Санкт-Петербург',
    format:'Бар',role:'Пианист-вокалист и ведущий',stage:'confirmed',
    note:'Дата подтверждена. Время выступления и условия на эту дату пока не согласованы.'});
}
function applyJanuaryKnotsTerms(records){
  const event=records.find(e=>e.id==='jan-2027-knots-09'&&e.date==='2027-01-09') ??
    records.find(e=>e.date==='2027-01-09'&&/38\s*узл|горохов.*35/i.test([e.title,e.venue].join(' ')));
  if(!event)return;
  event.time='20:00';
  event.duration='20:00–22:00 МСК · два блока по 45 минут';
  const base=(event.note??'').replace('Дата подтверждена. Время выступления и условия на эту дату пока не согласованы.','').trim();
  const note='Время и формат подтверждены. Рабочие условия в личном Google Календаре.';
  event.note=[base,...(base.includes(note)?[]:[note])].filter(Boolean).join('\n');
}
function addDecemberBowlingCorporate(records){
  const date='2026-12-24', recordId='dec-2026-bowling-corporate';
  const existing=records.find(event=>event.id===recordId||
    (event.date===date&&/боулинг|ulianafo|юлиан/iu.test([event.title,event.venue,event.contact].join(' '))));
  if(existing){
    if(['done','cancelled'].includes(existing.stage))return;
    if(!existing.duration)existing.duration='2 часа';
    existing.stage='confirmed';
    return;
  }
  records.push({...blank(),id:recordId,title:'Корпоратив · Боулинг',date,format:'Корпоратив',role:'Ведущий',
    duration:'2 часа',stage:'confirmed',
    note:'Дата подтверждена. Формат: небольшие конкурсы и турнир по боулингу. Время и площадка уточняются.',
    questions:[item('Уточнить время и площадку','Организация')]});
}
function addDecemberArsevino(records){
  const date='2026-12-19', recordId='dec-2026-arsevino';
  const existing=records.find(event=>event.id===recordId||
    (event.date===date&&/арсевино|arsevino|разъезжая.{0,8}11/iu.test([event.title,event.venue].join(' '))));
  if(existing&&['done','cancelled'].includes(existing.stage))return;
  const booking={date,time:'17:00',duration:'17:00–18:30 МСК · 1 час 30 минут',stage:'confirmed'};
  if(existing){Object.assign(existing,booking);return;}
  records.push({...blank(),id:recordId,title:'Концерт · Арсевино',venue:'Санкт-Петербург',format:'Другое',
    role:'Пианист-вокалист',...booking,note:'Рабочие детали в личном Google Календаре.'});
}
function addJanuaryPenthouseDates(records){
  for(const day of ['10','17','24','31']){
    const date='2027-01-'+day, recordId='jan-2027-penthouse-'+day;
    if(records.some(event=>event.id===recordId||
      (event.date===date&&/penthouse|пентхаус/iu.test([event.title,event.venue,event.contact].join(' ')))))continue;
    records.push({...blank(),id:recordId,title:'Выступление · Penthouse',date,
      format:'Другое',role:'',stage:'negotiation',note:'Предварительно. Время и условия уточняются.'});
  }
}
function confirmJanuaryPenthouse8(records){
  const date='2027-01-08', recordId='jan-2027-penthouse-08';
  const event=records.find(e=>e.id===recordId||
    (e.date===date&&/penthouse|пентхаус/iu.test([e.title,e.venue,e.contact].join(' '))));
  if(event){if(!['done','cancelled'].includes(event.stage))event.stage='confirmed';return;}
  records.push({...blank(),id:recordId,title:'Выступление · Penthouse',date,
    format:'Другое',role:'',stage:'confirmed',note:'Дата подтверждена. Время выступления уточняется.'});
}
let events;
let savedRevision = 0;
try{
  const saved = JSON.parse(localStorage.getItem(key));
  events = Array.isArray(saved) ? saved : saved?.events ?? seed();
  savedRevision = saved?.revision ?? 0;
}catch{events=seed();}
if(savedRevision<2)events=addDecemberDates(events);
if(savedRevision<3)events=applyTelegramUpdate(events);
if(savedRevision<4)applyKnotsBooking(events);
if(savedRevision<5)applyConfirmedVenues(events);
if(savedRevision<6)applySovremennikDetails(events);
if(savedRevision<8)applyPlanetariumDetails(events);
if(savedRevision<9)applyPlanetariumTiming(events);
if(savedRevision<10)applyKnotsTiming(events);
if(savedRevision<11)applyDelmarProgram(events);
if(savedRevision<12)applyObvodnyBooking(events);
events=withoutWithdrawnDecemberSix(events);
if(savedRevision<14)addJanuarySovremennik(events);
if(savedRevision<15)applyJanuarySovremennikTerms(events);
if(savedRevision<18){
  addPartizanDecemberBooking(events);
  addCherichDecemberBooking(events);
}
if(savedRevision<19)moveObvodnyToDecember27(events);
if(savedRevision<20)addDecemberMiniEvent(events);
if(savedRevision<22)applyDecemberSytinDetails(events);
if(savedRevision<23)addJanuaryKnotsBooking(events);
if(savedRevision<24)applyJanuaryKnotsTerms(events);
if(savedRevision<25)addDecemberBowlingCorporate(events);
if(savedRevision<26)addDecemberArsevino(events);
if(savedRevision<27)addJanuaryPenthouseDates(events);
if(savedRevision<28)confirmJanuaryPenthouse8(events);
if(savedRevision<29){
  const show=events.find(e=>e.id==='jan-2027-penthouse-08') ??
    events.find(e=>e.date==='2027-01-08'&&/penthouse|пентхаус/iu.test([e.title,e.venue,e.contact].join(' ')));
  if(show&&!['done','cancelled'].includes(show.stage)){
    show.time='20:00';
    show.duration='20:00–22:00 МСК';
    const old='Дата подтверждена. Время выступления уточняется.';
    const current='Дата и время подтверждены: 20:00–22:00 МСК.';
    const note=(show.note??'').replace(old,'').trim();
    show.note=[note,...(note.includes(current)?[]:[current])].filter(Boolean).join('\n');
  }
}
let section='all', current=null, tab='details', live=false, dateFilter='upcoming', statusFilter='all', taskFilter='all';
let toastTimer;
function notify(message){$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3500);}
function save(){try{localStorage.setItem(key,JSON.stringify({revision:dataRevision,events}));}catch{notify('Браузер не сохранил изменения. Скачайте копию.');}}
const button=(label,action,value='',cls='')=>`<button type="button" class="${cls}" data-action="${action}" data-value="${esc(value)}">${label}</button>`;
function localDate(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date());}
function dateText(date,options){return date?new Date(date+'T12:00:00').toLocaleDateString('ru-RU',options):'';}
const options=(values,selected)=>Object.entries(values).map(([value,label])=>`<option value="${esc(value)}"${value===selected?' selected':''}>${esc(label)}</option>`).join('');
const fromList=list=>Object.fromEntries(list.map(value=>[value,value]));
const pill=e=>`<span class="pill ${e.stage}">${stages[e.stage]}</span>`;
const get=()=>events.find(e=>e.id===current);
const timeline=e=>[...e.timing].sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
function render(){
  $('nav').innerHTML=Object.entries({all:'Обзор',...stages}).map(([value,label])=>`<button data-action="section" data-value="${value}" ${!current&&value===section?'aria-current="page"':''}>${label}</button>`).join('');
  const e=get();$('main').innerHTML=e?(live?liveView(e):detail(e)):overview();
}
function overview(){
  const now=localDate();
  const hideClosed=section==='all'&&dateFilter==='upcoming'&&statusFilter==='all';
  const sorted=events.filter(e=>(!hideClosed||!['cancelled','done'].includes(e.stage))&&(section==='all'||e.stage===section)&&(statusFilter==='all'||e.stage===statusFilter)&&
   (dateFilter==='all'||(dateFilter==='undated'?!e.date:e.date&&(dateFilter==='upcoming'?e.date>=now:dateFilter==='past'?e.date<now:e.date.slice(0,7)===now.slice(0,7))))&&
   (taskFilter==='all'||[...e.tasks,...e.questions].some(t=>t.type===taskFilter&&!t.done)))
   .sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.time.localeCompare(b.time));
  const next=events.filter(e=>!isFlight(e)&&e.stage==='confirmed'&&e.date>=now).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0];
  return `<header class="hero"><div><span class="eyebrow">Рабочий кабинет</span><h1>${section==='all'?'Выступления':stages[section]}</h1>${next&&section==='all'?`<p>Ближайшее подтверждённое · ${esc(next.title)}, ${dateText(next.date,{day:'numeric',month:'long'})}</p>`:''}</div>${button('＋ Выступление','new','','primary')}</header>
  <div class="filters"><select id="dateFilter" aria-label="Фильтр по дате">${options({upcoming:'Предстоящие',past:'Прошедшие',all:'Любая дата',month:'Текущий месяц',undated:'Без даты'},dateFilter)}</select>
  ${section==='all'?`<select id="statusFilter" aria-label="Фильтр по статусу">${options({all:'Любой статус',...stages},statusFilter)}</select>`:''}
  <select id="taskFilter" aria-label="Фильтр по типу открытой задачи">${options({all:'Любая открытая задача',...fromList(taskTypes)},taskFilter)}</select></div>
  <div class="toolbar"><h2>${section==='all'?'Все выступления':'Список выступлений'}</h2><span class="muted">Всего: ${sorted.length}</span></div>
  <div class="grid">${sorted.map(e=>`<article class="card"><div class="date">${e.date?`<strong>${e.date.slice(-2)}</strong>${dateText(e.date,{month:'short',year:'numeric'}).replace(' г.','')}`:'Без даты'}</div><div><h3>${esc(e.title)}</h3><p class="meta muted">${[e.time,e.format,e.venue].filter(Boolean).map(esc).join(' · ')}</p>${pill(e)}</div><div class="actions">${button('Открыть','open',e.id)}${e.stage==='confirmed'&&!isFlight(e)?button('На сцену','live',e.id,'dark'):''}</div></article>`).join('')||'<p class="empty">Здесь пока нет выступлений с выбранными фильтрами.</p>'}</div>`;
}
function detail(e){
  const fact=(label,value)=>`<div><dt>${label}</dt><dd>${esc(value)||'—'}</dd></div>`;
  return `<div class="back">${button('К выступлениям','back')}</div><header class="hero"><div><span class="eyebrow">${[e.format,e.role].filter(Boolean).map(esc).join(' · ')}</span><h1>${esc(e.title)}</h1><p>${[dateText(e.date,{day:'numeric',month:'long',year:'numeric'}),e.time,e.venue].filter(Boolean).map(esc).join(' · ')}</p></div>${isFlight(e)||e.stage==='cancelled'?'':button('На сцену','live',e.id,'primary')}</header>
  <div class="toolbar">${pill(e)}${button('Изменить карточку','edit')}</div>
  <div class="tabs" aria-label="Разделы выступления">${Object.entries(tabs).map(([k,v])=>`<button data-action="tab" data-value="${k}" ${k===tab?'aria-current="page"':''}>${v}</button>`).join('')}</div>
  ${tab==='details'?`<div class="panel"><dl class="facts">${fact('Длительность',e.duration)}${fact('Гонорар',e.fee)}${fact('Предоплата',e.deposit)}${fact('Контакты',e.contact)}${fact('Договор',e.contract)}${fact('Заметки',e.note)}</dl></div>`:itemsView(e)}`;
}
const rowNames={tasks:'задачу',questions:'вопрос',songs:'композицию',timing:'шаг'};
function itemsView(e){
  let rows=tab==='timing'?timeline(e):e[tab];
  const filtered=(tab==='tasks'||tab==='questions')&&taskFilter!=='all';
  if(filtered)rows=rows.filter(x=>x.type===taskFilter);
  return `<div class="toolbar"><h2>${tabs[tab]}</h2><div class="actions">${tab==='tasks'||tab==='questions'?`<select id="taskFilter" aria-label="Тип задачи">${options({all:'Все типы задач',...fromList(taskTypes)},taskFilter)}</select>`:''}${button('Добавить '+rowNames[tab],'add-row','','dark')}</div></div>
  <div class="grid">${rows.map(x=>`<div class="row">${tab==='timing'?'':`<input type="checkbox" data-toggle="${esc(x.id)}" aria-label="${esc((tab==='songs'?'Готово: ': 'Выполнено: ')+x.title)}"${x.done?' checked':''}>`}<div class="info"><h3>${tab==='timing'?`<span class="pill">${esc(x.time)||'Без времени'}</span> `:''}${esc(x.title)}</h3>${x.type||x.note?`<p class="muted">${[x.type,x.note].filter(Boolean).map(esc).join(' · ')}</p>`:''}</div>${button('Изменить','edit-row',x.id)}</div>`).join('')||'<p class="empty">Записей пока нет.</p>'}</div>`;
}
function liveView(e){
  const steps=timeline(e), position=Math.min(e.step,steps.length), step=steps[position], next=steps[position+1];
  const renderStep=x=>`${x.time?`<span class="pill">${esc(x.time)}</span> `:''}${esc(x.title)}`;
  return `<div class="back">${button('К карточке','exit-live')}</div><section class="live"><span class="eyebrow">Режим проведения</span><h1>${esc(e.title)}</h1>
  ${steps.length?`<div class="panel"><p class="muted">${step?`Текущий шаг · ${position+1} из ${steps.length}`:'Все шаги пройдены'}</p>${step?`<h2>${renderStep(step)}</h2>${step.note?`<p>${esc(step.note)}</p>`:''}`:''}</div>
  ${next?`<p class="muted">Далее · ${renderStep(next)}</p>`:''}<div class="actions"><button data-action="prev"${position===0?' disabled':''}>Назад</button><button class="primary" data-action="next"${!step?' disabled':''}>${next?'Следующий шаг':'Завершить сценарий'}</button></div>
  <details><summary>Весь сценарий</summary><ol>${steps.map((x,i)=>`<li><button data-action="jump" data-value="${i}">${renderStep(x)}</button>${x.note?`<p>${esc(x.note)}</p>`:''}</li>`).join('')}</ol></details>`:`<p class="muted">Добавьте шаги программы, чтобы пролистывать сценарий на сцене.</p>${button('Добавить тайминг','setup-timing','','primary')}`}
  <details><summary>Репертуар · ${e.songs.length}</summary>${e.songs.length?`<ul>${e.songs.map(x=>`<li>${esc(x.title)} · ${x.done?'готово':'в работе'}${x.note?`<p>${esc(x.note)}</p>`:''}</li>`).join('')}</ul>`:'Композиции ещё не добавлены.'}</details>
  ${e.contact?`<details><summary>Контакты</summary><p>${esc(e.contact)}</p></details>`:''}</section>`;
}
const field=(name,label,value,type='text',list=null,required=false)=>`<label class="field ${type==='textarea'?'wide':''}">${label}${list?`<select name="${name}">${options(list,value)}</select>`:type==='textarea'?`<textarea name="${name}">${esc(value)}</textarea>`:`<input name="${name}" type="${type}" value="${esc(value)}"${required?' required':''}>`}</label>`;
function modal(title,fields,onSave,onDelete){
  const dialog=$('dialog');
  dialog.innerHTML=`<form><h2>${title}</h2><div class="fields">${fields}</div><div class="actions"><button class="dark" type="submit">Сохранить</button><button type="button" id="cancel">Отмена</button>${onDelete?'<button type="button" class="danger" id="remove">Удалить</button>':''}</div></form>`;
  dialog.querySelector('form').onsubmit=ev=>{ev.preventDefault();const data=Object.fromEntries([...new FormData(ev.target)].map(([k,v])=>[k,v.trim()]));if(!data.title){ev.target.elements.title.focus();return;}onSave(data);dialog.close();save();render();};
  $('cancel').onclick=()=>dialog.close();
  if(onDelete)$('remove').onclick=()=>{if(confirm('Удалить эту запись?')){onDelete();dialog.close();save();render();}};
  dialog.showModal();
}
function editEvent(e){
  const x=e||{...blank(),role:roles[2]};
  modal(e?'Изменить выступление':'Новое выступление',[
    field('title','Название',x.title,'text',null,true),field('stage','Статус',x.stage,'text',stages),field('date','Дата',x.date,'date'),field('time','Время',x.time,'time'),
    field('venue','Место',x.venue),field('duration','Длительность',x.duration),field('format','Формат',x.format,'text',fromList(formats)),field('role','Роль',x.role,'text',{'':'Уточнить',...fromList(roles)}),
    field('fee','Гонорар',x.fee),field('deposit','Предоплата',x.deposit),field('contract','Договор',x.contract,'text',fromList(contracts)),field('contact','Контакты',x.contact),field('note','Заметки',x.note,'textarea')
  ].join(''),data=>{Object.assign(x,data);if(!e)events.push(x);current=x.id;tab='details';live=false;},e?()=>{events=events.filter(a=>a.id!==e.id);current=null;}:null);
}
function editRow(e,row){
  const list=tab,x=row||item('','Организация');
  modal(row?'Изменить запись':'Добавить '+rowNames[list],[
    field('title','Название',x.title,'text',null,true),
    list==='timing'?field('time','Время начала',x.time,'time'):'',
    list==='questions'||list==='tasks'?field('type','Тип задачи',x.type,'text',fromList(taskTypes)):'',
    field('note',list==='timing'?'Текст, действия или реплики':'Детали',x.note,'textarea')
  ].join(''),data=>{Object.assign(x,data);if(list==='songs'||list==='timing')x.type='';if(!row)e[list].push(x);if(list==='timing')e.step=0;},row?()=>{e[list]=e[list].filter(a=>a.id!==row.id);if(list==='timing')e.step=0;}:null);
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-action]');if(!b)return;
  const a=b.dataset.action,v=b.dataset.value,e=get();
  switch(a){
    case 'section':section=v;current=null;live=false;dateFilter=v==='done'?'past':v==='cancelled'?'all':'upcoming';statusFilter='all';break;
    case 'back':current=null;live=false;break;
    case 'open':current=v;tab='details';live=false;break;
    case 'live':current=v;live=true;break;
    case 'exit-live':live=false;break;
    case 'setup-timing':live=false;tab='timing';break;
    case 'tab':tab=v;break;
    case 'new':return editEvent();
    case 'edit':return editEvent(e);
    case 'add-row':return editRow(e);
    case 'edit-row':return editRow(e,e[tab].find(x=>x.id===v));
    case 'prev':e.step=Math.max(0,e.step-1);save();break;
    case 'next':e.step=Math.min(e.timing.length,e.step+1);save();break;
    case 'jump':e.step=Number(v);save();break;
  }
  render();
  if(['section','back','open','live','exit-live'].includes(a))window.scrollTo(0,0);
});
document.addEventListener('change',ev=>{
  const target=ev.target;
  if(target.id==='dateFilter')dateFilter=target.value;
  else if(target.id==='statusFilter')statusFilter=target.value;
  else if(target.id==='taskFilter')taskFilter=target.value;
  else if(target.dataset.toggle){get()[tab].find(x=>x.id===target.dataset.toggle).done=target.checked;save();return;}
  else return;
  const fieldId=target.id;render();$(fieldId)?.focus();
});
document.querySelector('.brand').onclick=ev=>{ev.preventDefault();current=null;live=false;section='all';dateFilter='upcoming';statusFilter=taskFilter='all';render();window.scrollTo(0,0);};
$('export').onclick=()=>{
  const link=document.createElement('a'), url=URL.createObjectURL(new Blob([JSON.stringify({version:1,events},null,2)],{type:'application/json'}));
  link.href=url;link.download='evtin-stage-'+localDate()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('import').onclick=()=>$('file').click();
function validBackup(data){
  if(data?.version!==1||!Array.isArray(data.events))return false;
  const strings=['id','title','date','time','venue','format','role','duration','fee','deposit','contact','contract','note'];
  const isDate=value=>!value||(/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value)));
  const isTime=value=>!value||/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  const ids=new Set();
  const unique=value=>typeof value==='string'&&value.length>0&&!ids.has(value)&&Boolean(ids.add(value));
  return data.events.every(e=>e&&strings.every(k=>typeof e[k]==='string')&&unique(e.id)&&Object.hasOwn(stages,e.stage)&&isDate(e.date)&&isTime(e.time)&&
    Number.isInteger(e.step)&&e.step>=0&&['tasks','questions','songs','timing'].every(k=>Array.isArray(e[k])&&e[k].every(x=>x&&unique(x.id)&&['title','type','note'].every(f=>typeof x[f]==='string')&&typeof x.done==='boolean'&&(k!=='timing'||typeof x.time==='string'&&isTime(x.time)))));
}
$('file').onchange=async ev=>{
  const file=ev.target.files[0];ev.target.value='';if(!file)return;
  try{
    const data=JSON.parse(await file.text());if(!validBackup(data))throw new Error('invalid backup');
    if(!confirm('Заменить текущие выступления данными из копии?'))return;
    const imported=withoutWithdrawnDecemberSix(data.events);
    if(imported.some(event=>event.id==='dec-2026-mini-event-20'&&(event.time==='15:00'||event.venue==='Санкт-Петербург, ближе к центру. Площадка уточняется.')))applyDecemberSytinDetails(imported);
    if(imported.some(event=>event.date==='2026-12-29'))moveObvodnyToDecember27(imported);
    localStorage.setItem(key,JSON.stringify({revision:dataRevision,events:imported}));events=imported;current=null;live=false;section='all';dateFilter='upcoming';statusFilter=taskFilter='all';render();notify('Копия загружена.');
  }catch{notify('Не удалось загрузить копию. Проверьте файл и доступ к памяти браузера.');}
};
if(savedRevision<dataRevision)save();
render();
