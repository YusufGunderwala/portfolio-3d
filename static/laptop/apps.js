import {localDay} from './local-time.js';
export function button(label, action, className) {
  const el=document.createElement('button');
  el.type='button'; el.textContent=label; el.onclick=action;
  if(className) el.className=className;
  return el;
}
export function Notes(root) {
  const key='macbook-studio-notes-v1';
  let entries=['Studio notebook\n\nProject ideas, sketches and edit notes.'], selected=0;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved)&&saved.length&&saved.every(note=>typeof note==='string')) entries=saved;
  } catch {}
  root.innerHTML='<div class="tools"></div><div class="split"><aside class="sidebar" aria-label="Notes list"></aside><textarea aria-label="Note text"></textarea></div>';
  const list=root.querySelector('aside'), editor=root.querySelector('textarea');
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(entries))}catch{}};
  function renderList() {
    list.replaceChildren();
    entries.forEach((value,index)=>{
      const entry=button(value.split('\n')[0]||'Untitled',()=>{selected=index;show();editor.focus()});
      entry.setAttribute('aria-current',String(index===selected)); list.append(entry);
    });
  }
  function show(){renderList();editor.value=entries[selected]}
  root.querySelector('.tools').append(button('New note',()=>{entries.push('');selected=entries.length-1;save();show();editor.focus()}));
  editor.oninput=()=>{entries[selected]=editor.value;renderList();save()};
  show();
}
export function Calendar(root) {
  let today = localDay();
  let month = new Date(today.getFullYear(), today.getMonth(), 1);
  root.addEventListener('calendar-tick', () => {
    const next = localDay();
    if (next.getTime() === today.getTime()) return;
    if (month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()) {
      month = new Date(next.getFullYear(), next.getMonth(), 1);
    }
    today = next;
    draw();
  });
  function draw() {
    root.innerHTML='<div class="calbar"><h2></h2></div><div class="month" aria-label="Month view"></div>';
    const bar=root.querySelector('.calbar'), grid=root.querySelector('.month');
    const title=bar.querySelector('h2'), name=document.createElement('b');
    name.textContent=month.toLocaleDateString(undefined,{month:'long'});title.append(name,' '+month.getFullYear());
    for(const [label,delta] of [['‹',-1],['Today',0],['›',1]]) {
      const control=button(label,()=>{month=delta?new Date(month.getFullYear(),month.getMonth()+delta,1):new Date(today.getFullYear(),today.getMonth(),1);draw()});
      control.setAttribute('aria-label',delta===1?'Next month':delta===-1?'Previous month':'Today');bar.append(control);
    }
    for(const day of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']) {
      const name=document.createElement('small');name.textContent=day;grid.append(name);
    }
    const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    for(let i=0;i<42;i++) {
      const n=i-month.getDay()+1, cell=document.createElement('div');cell.className='day';
      if(n>=1&&n<=count){
        const text=document.createElement('b');text.textContent=n;cell.append(text);
        if(today.getFullYear()===month.getFullYear()&&today.getMonth()===month.getMonth()&&today.getDate()===n)cell.classList.add('today');
      }
      grid.append(cell);
    }
  }
  draw();
}
export function Calculator(root) {
  root.innerHTML = '<div class="calc-display"><span class="calc-expression" aria-hidden="true"></span><output aria-label="Result" aria-live="polite">0</output></div><div class="calc" role="group" aria-label="Calculator keypad"></div>';
  const output = root.querySelector('output');
  const expression = root.querySelector('.calc-expression');
  const keypad = root.querySelector('.calc');
  const operations = {'+':(a,b)=>a+b,'−':(a,b)=>a-b,'×':(a,b)=>a*b,'÷':(a,b)=>b===0?NaN:a/b};
  const labels = {'AC':'All clear','±':'Change sign','%':'Percent','÷':'Divide','×':'Multiply','−':'Subtract','+':'Add','=':'Equals','.':'Decimal point'};
  const operatorButtons = new Map();
  let left = null, op = null, fresh = true;

  function display(value) {
    output.value = Number.isFinite(value) ? String(Number(value.toPrecision(11))) : 'Error';
  }

  function input(key) {
    if (key === 'AC' || output.value === 'Error') {
      left = null;
      op = null;
      fresh = true;
      display(0);
      expression.textContent = '';
      if (key === 'AC') return;
    }
    if (/^\d$/.test(key) || key === '.') {
      const value = fresh ? '0' : output.value;
      if (key === '.' && value.includes('.')) return;
      if (value.replace(/[-.]/g, '').length >= 11 && !fresh) return;
      if (fresh && !op) expression.textContent = '';
      output.value = value === '0' && key !== '.' ? key : value + key;
      fresh = false;
      return;
    }
    const value = Number(output.value);
    if (key === '⌫') {
      if (fresh) return;
      const remaining = output.value.slice(0, -1);
      output.value = remaining && remaining !== '-' ? remaining : '0';
      return;
    }
    if (key === '±' || key === '%') {
      display(key === '±' ? -value : value / 100);
      return;
    }
    if (key === '=' || Object.hasOwn(operations, key)) {
      const previous = op ? left + ' ' + op + ' ' + value : '';
      if (op && (!fresh || key === '=')) display(operations[op](left, value));
      op = key === '=' || output.value === 'Error' ? null : key;
      left = op ? Number(output.value) : null;
      fresh = true;
      if (op) expression.textContent = left + ' ' + op;
      else if (previous) expression.textContent = previous + ' =';
    }
  }

  function press(key) {
    input(key);
    output.classList.toggle('long-result', output.value.length >= 10);
    for (const [symbol, control] of operatorButtons) control.setAttribute('aria-pressed', String(symbol === op && fresh));
  }

  for (const key of ['AC','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','=']) {
    const operator = Object.hasOwn(operations, key);
    const style = key === '=' ? 'equals' : operator ? 'op' : key === '0' ? 'digit wide' : ['AC','±','%'].includes(key) ? 'fn' : 'digit';
    const control = button(key, () => press(key), style);
    if (labels[key]) control.setAttribute('aria-label', labels[key]);
    if (operator) {
      operatorButtons.set(key, control);
      control.setAttribute('aria-pressed', 'false');
    }
    keypad.append(control);
  }

  return event => {
    if (event.key === 'Enter' && event.target?.closest?.('button')) return;
    const key = ({'*':'×','/':'÷','-':'−',Enter:'=',Backspace:'⌫',Delete:'AC'})[event.key] || event.key;
    if (/^[0-9.+%×÷−=⌫]$/.test(key) || key === 'AC') {
      event.preventDefault();
      press(key);
    }
  };
}
