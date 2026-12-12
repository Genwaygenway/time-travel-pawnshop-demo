'use strict';
const $ = id => document.getElementById(id);
const names = {modern:'现代',tang:'唐朝',song:'宋朝'};
const places = {modern:'现代 · 古玩街',tang:'唐朝 · 西市',song:'宋朝 · 临安街'};
const catalog = {
  bowl:{name:'旧青瓷碗',identified:'唐代青瓷碗',cost:60,value:1500},
  tricolor:{name:'唐三彩',identified:'唐三彩',cost:20,value:8000},
  glass:{name:'透明玻璃杯 ×2',cost:20,value:600},
  mirror:{name:'现代化妆镜',cost:15,value:450},
  replica:{name:'旧瓷碗',identified:'仿古瓷碗',cost:38,value:18}
};
const tasks = [
  '打开爷爷留下的青铜镜',
  '向书生收购旧青瓷碗',
  '擦净泥土，翻看或放大底款',
  '回现代，把青瓷碗摆上展台再出售',
  '在现代采购两只玻璃杯',
  '把玻璃杯摆上展台，回唐朝换唐三彩',
  '用第一笔利润升级青铜镜',
  '去宋朝看看，或继续跨时代做生意'
];
const storageKey = 'time-pawnshop-demo-1';
const fresh = () => ({
  era:'modern', day:1, cash:120, profit:0, energy:3, level:1, phase:0,
  items:[], nextId:1, patience:4, bid:70, quote:80, showBid:false, appraisal:null,
  notes:[], dayProfit:0, soldGlass:0, swaps:0, closedDeal:false, guestIndex:0
});
let state = fresh();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Array.isArray(saved.items) && names[saved.era] && Number.isInteger(saved.phase)) {
    state = {...fresh(),...saved};
  }
} catch {}
state.items = PawnInventory.migrate(state.items);
let tab = 'counter';
let selectedId = null;
let selectedTurn = false;
let drag;
let suppressClick = false;
let message = '';
let toastTimer;
let inspection;
let holding = false;
let lastBrush;
const number = n => n.toLocaleString('zh-CN');
const coin = n => number(n) + ' 金';
const cashLabel = n => number(n) + (state.era === 'tang' ? ' 文' : ' 金');
const signed = n => (n > 0 ? '+' : '') + number(n);
const maxEnergy = () => state.level === 1 ? 3 : 5;
const first = type => state.items.find(item => item.type === type);
const displayed = item => item.slot?.zone === 'display';
const displayedFirst = type => state.items.find(item => item.type===type && displayed(item));
const isAntique = item => ['tricolor','bowl','replica'].includes(item.type);
const selectedItem = () => state.items.find(item => item.id===selectedId);
const itemName = item => item.known ? catalog[item.type].identified || catalog[item.type].name : catalog[item.type].name;
const buyGuest = () => state.phase === 1 || state.guestIndex % 3 !== 2 ? 'bowl' : 'replica';
const saleValue = item => item.type === 'glass' ? Math.max(100,600-state.soldGlass*50) :
  item.type === 'bowl' && !item.known ? 95 : catalog[item.type].value;
const save = () => { try { localStorage.setItem(storageKey,JSON.stringify(state)); } catch {} };
const artType = type => type === 'bowl' ? 'bowl' : type;
const action = (label,name,value='',className='',disabled=false) =>
  '<button data-action="' + name + '" data-value="' + value + '" class="' + className + '"' +
  (disabled ? ' disabled' : '') + '>' + label + '</button>';
const actions = (...buttons) => '<div class="actions">' + buttons.join('') + '</div>';
const summary = (name,description,price='') => '<div class="summary"><div><h2>' + name + '</h2><p class="desc">' + description +
  '</p></div>' + (price ? '<b class="price">' + price + '</b>' : '') + '</div>';
const row = (title,detail,button='') => '<div class="row"><div><b>' + title + '</b><small>' + detail + '</small></div>' + button + '</div>';

function notify(text) {
  $('toast').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2800);
}

function entry(text,amount = 0) {
  state.notes.unshift({text,day:state.day,amount});
  state.notes = state.notes.slice(0,9);
}

function realize(amount) {
  state.profit += amount;
  state.dayProfit += amount;
}

function addItem(type,cost,known=false,clean=0) {
  const slot = PawnInventory.firstFit(state.items,type,'reserve');
  if (!slot) {
    const [w,h] = PawnInventory.dimensions(type,false);
    notify('备货格放不下。先腾出 ' + w + '×' + h + ' 的连续空位，可旋转摆放。');
    return null;
  }
  const item = {id:state.nextId++,type,cost,known,clean,slot};
  state.items.push(item);
  selectItem(item);
  return item;
}

function removeItem(item) {
  state.items = state.items.filter(candidate => candidate.id !== item.id);
  if (selectedId===item.id) selectItem(null);
}

function resetVisitor() {
  state.patience = 4;
  state.bid = buyGuest() === 'replica' ? 40 : 70;
  state.quote = buyGuest() === 'replica' ? 55 : 80;
  state.showBid = false;
  state.appraisal = null;
  state.closedDeal = false;
}

function pitch() {
  const bowl = first('bowl');
  if (state.phase === 0) return {name:'爷爷的手记',line:'午夜，把这面铜镜立上柜台。当铺的大门，自会通往别处。',item:'mirror'};
  if (state.era === 'song') return {name:'临安茶商',line:'新到的茶货还在船上。掌柜若有古玩，不妨先回现代问问价。',person:'trader'};
  if (state.era === 'tang') {
    if (state.phase <= 1 || state.phase >= 7 && !displayedFirst('glass') && !displayedFirst('mirror')) {
      const type = buyGuest();
      if (state.closedDeal) return {name:'西市街口',line:'客人离开了，街角还有人等着进店。',item:'mirror'};
      return {name:type === 'bowl' ? '落魄书生' : '过路古董商',
        person:'scholar',item:type,dust:1-(state.appraisal?.clean || 0)/100,
        line:type === 'bowl' ? '这碗是家里传下的。掌柜肯给个好价，我今天就能买些米。' :
          '说是库房里收来的旧瓷。您细看，花纹可还有些年头。'};
    }
    if (state.phase === 2 || state.phase === 3) return {name:'当铺柜台',line:state.phase === 2 ?
      '旧碗已经入账。趁柜上没人，清掉泥土看看底款。' : '这枚底款在现代也许有人认得。该用青铜镜回去了。',
      item:'bowl',dust:1-(bowl?.clean || 0)/100};
    if (displayedFirst('glass')) return {name:'西市富商',person:'merchant',line:'展台上那对杯子可真通透。两只给我，这件三彩便归你。',item:'tricolor'};
    if (displayedFirst('mirror')) return {name:'西市富商',person:'merchant',line:'展台这面镜子照得真清楚。我出四百五。',item:'mirror'};
    return {name:'西市街口',line:'把玻璃杯或镜子摆上展台，富商进店就能看到。'};
  }
  const antique = state.items.find(item => isAntique(item) && displayed(item));
  if (antique) return {name:'现代收藏家',person:'collector',item:antique.type,
    dust:1-antique.clean/100,
    line:antique.type==='bowl' && antique.known ? '展台那只碗底款对得上，我出一千五。' : '展台那件古玩，我想看个仔细。'};
  if (state.phase===2 || state.phase===3) return {name:'现代古玩街',line:'古玩摆上展台，收藏家才会上门问价。'};
  return {name:'古玩街的批发商',person:'supplier',item:'glass',line:'玻璃杯一对二十，化妆镜十五。你要带多少？'};
}

function tradeCounter() {
  const type = buyGuest();
  const appraised = state.appraisal?.known;
  if (state.closedDeal) {
    return summary('客人离店','可以继续接待，重新寻找合适的货。') + actions(action('接待下一位','next','', 'primary'));
  }
  const price = state.showBid ? cashLabel(state.bid) : cashLabel(state.quote);
  return summary(appraised ? catalog[type].identified : catalog[type].name,
    appraised ? (type === 'replica' ? '鉴定发现现代加工纹。' : '底款完整，客人重新估了价。') : '可以先鉴定，也可以谈价收货。',price) +
    '<div class="patience"><small>耐心</small><span aria-label="' + state.patience + ' / 4">' +
    '◆'.repeat(state.patience) + '◇'.repeat(4-state.patience) + '</span></div>' +
    (state.showBid ? '<div class="bid">' + action('− 5','bid','-5','',state.bid <= 5) +
      '<output>我的报价 ' + price + '</output>' + action('+ 5','bid','5','',state.bid >= state.quote) + '</div>' : '') +
    actions(action('鉴定','inspect','guest'),action(state.showBid ? '开价' : '还价',state.showBid ? 'offer' : 'start-bid','',
      state.showBid ? 'primary' : '',state.showBid && state.cash < state.bid),action('接受原价','buy-guest','',state.showBid ? '' : 'primary', state.cash < state.quote)) +
    actions(action('婉拒','reject','','quiet'));
}

function procurement() {
  return '<div class="grid">' + row('透明玻璃杯 ×2','唐朝可卖，也可换唐三彩',action('采购 · 20 金','buy','glass','primary',state.cash<20)) +
    row('现代化妆镜','唐朝行情 450 金',action('采购 · 15 金','buy','mirror','',state.cash<15)) + '</div>';
}

function counter() {
  const bowl = first('bowl');
  const glass = first('glass');
  const saleGlass = displayedFirst('glass');
  const saleMirror = displayedFirst('mirror');
  if (state.phase === 0) {
    return summary('柜台上的青铜镜','镜框的纹路微微发亮。触碰铜镜，看看门外。') +
      actions(action('开启青铜镜','warp','tang','primary'));
  }
  if (state.era === 'song') {
    return summary('宋朝 · 临安','新时空已解锁。宋朝茶货会在后续开放。') +
      actions(action('查看可去的时代','tab','travel','primary'));
  }
  if (state.era === 'modern') {
    if (state.phase === 1) {
      return summary('现代柜台','书生还在西市，回去看看他带来的旧碗。') +
        actions(action('回唐朝 · 1 镜力','warp','tang','primary',state.energy<1));
    }
    if (state.phase === 2 && bowl && !bowl.known) {
      return summary('旧碗还待鉴定','擦去泥土，翻看或放大底款后再找收藏家。') +
        actions(action('鉴定旧碗','inspect',bowl.id,'primary'));
    }
    if (state.phase === 3 && bowl) {
      if (!displayed(bowl)) return summary('给青瓷碗找个展位','把碗拖到展台，或点「选中青瓷碗」再点展台空格。') +
        actions(action('选中青瓷碗','shelve',bowl.id,'primary'));
      return summary('收藏家报价','成交后扣除当初的收购价，差额计入净收益。',coin(saleValue(bowl))) +
        actions(action('出售青瓷碗','sell',bowl.id,'primary'),action('再看底款','inspect',bowl.id));
    }
    const antiques = state.items.filter(isAntique);
    const goods = antiques.length ? '<div class="grid">' + antiques.map(item =>
      row(itemName(item),displayed(item) ? '现代收购价 ' + coin(saleValue(item)) : '上架后可吸引收藏家',
        displayed(item) ? action('出售','sell',item.id,'primary') : action('选中上架','shelve',item.id))).join('') + '</div>' : '';
    const travel = glass && state.phase === 5 ? actions(action('带玻璃杯去唐朝','warp','tang','primary',state.energy<1),
      ...(!saleGlass ? [action('选中玻璃杯','shelve',glass.id)] : [])) : '';
    const upgrade = state.phase === 6 ? actions(action('升级青铜镜 · 500 金','upgrade','','primary',state.cash<500)) : '';
    return summary(antiques.length ? '收藏家开价' : '现代进货','玻璃杯在唐朝可以卖钱，也能换古玩。') + goods + procurement() + travel + upgrade;
  }
  if (state.phase === 1 || state.phase >= 7 && !saleGlass && !saleMirror) return tradeCounter();
  if (state.phase === 2 && bowl) {
    return summary('旧青瓷碗已入库','用毛刷滑过瓷面，再翻看或放大底款。') +
      actions(action('去鉴定','inspect',bowl.id,'primary'));
  }
  if (state.phase === 3) {
    return summary('底款露出来了','现代收藏家或许识得这件青瓷。') +
      actions(action('返回现代 · 1 镜力','warp','modern','primary',state.energy<1));
  }
  if (state.phase === 4 && !glass) {
    return summary('富商想要玻璃杯','从现代批发商手里买一对，再回来换货。') +
      actions(action('去现代采购','warp','modern','primary',state.energy<1));
  }
  const glassRow = saleGlass ? row('玻璃杯 ×2',state.swaps ? '下一位富商将在次日到访' : '富商愿用一件唐三彩交换',
    action('交换唐三彩','barter',saleGlass.id,'primary',state.swaps>0)) :
    glass ? row('玻璃杯 ×2','放上展台后，富商才会出价。',action('选中上架','shelve',glass.id,'primary')) : '';
  const sale = saleGlass ? row('玻璃杯现卖','唐朝现价 ' + coin(saleValue(saleGlass)),
    action('出售杯子','sell',saleGlass.id,'',state.phase===5)) : '';
  const mirrorRow = saleMirror ? row('现代化妆镜','唐朝现价 ' + coin(saleValue(saleMirror)),action('出售镜子','sell',saleMirror.id)) : '';
  const upgrade = state.phase === 6 ? actions(action('升级青铜镜 · 500 金','upgrade','','primary',state.cash<500)) : '';
  return summary('西市交易',glass ? '把现代玻璃杯交给富商，完成古今双向交易。' : '带回的古董可以在现代兑现。') +
    '<div class="grid">' + glassRow + sale + mirrorRow + '</div>' + upgrade +
    (state.phase >= 6 ? actions(action('回现代','warp','modern','',state.energy<1),action('查看时代','tab','travel','primary')) : '');
}

function travel() {
  const destinations = [
    ['modern','古董买家、低价工业商品'],
    ['tang','青瓷与三彩、玻璃杯需求'],
    ['song',state.level === 1 ? '青铜镜升至 2 级解锁' : '临安街景，茶货待开放']
  ];
  return summary('青铜镜 · ' + state.level + ' 级','每次穿越消耗 1 点镜力。结算后镜力回满。') +
    '<div class="grid">' + destinations.map(([era,detail]) => row(names[era],detail,
      era === state.era ? '<span class="muted">当前</span>' : action(era === 'song' && state.level < 2 ? '未解锁' : '穿越','warp',era,
        'primary',state.energy<1 || era==='song' && state.level<2))).join('') + '</div>' +
    (state.level === 1 ? actions(action('升级 · 500 金','upgrade','','',state.phase<6 || state.cash<500)) : '');
}

function ledger() {
  const rows = state.notes.map(note => row(note.text,'第 ' + note.day + ' 日',note.amount ?
    '<b class="price">' + signed(note.amount) + ' 金</b>' : '')).join('');
  return summary('经营账簿','当日净收益 ' + signed(state.dayProfit) + ' 金。' +
    (state.phase >= 7 ? '结算时最多扣 25 金租金。' : '开业试营期间免租。')) +
    actions(action('结算并进入下一日','settle','','primary'),action('重新开店','reset','','quiet')) +
    '<div class="grid">' + rows + '</div>';
}

function selectItem(item) {
  selectedId = item?.id ?? null;
  selectedTurn = Boolean(item?.slot?.turned);
}

function tileName(item) {
  return {bowl:item.known?'青瓷碗':'旧碗',glass:'玻璃杯',mirror:'化妆镜',tricolor:'唐三彩',replica:'仿瓷'}[item.type];
}

function renderBoard(zone,selected) {
  const {cols,rows,name} = PawnInventory.zones[zone];
  const occupying = state.items.filter(item => item.slot?.zone===zone);
  const total = cols*rows;
  let used = 0;
  const cells = Array.from({length:total},(_,index) => {
    const col = index%cols;
    const row = Math.floor(index/cols);
    const covered = occupying.some(item => {
      const [w,h] = PawnInventory.dimensions(item.type,item.slot.turned);
      return col>=item.slot.col && col<item.slot.col+w && row>=item.slot.row && row<item.slot.row+h;
    });
    if (covered) used++;
    const hint = selected && PawnInventory.fits(state.items,selected.type,{zone,col,row,turned:selectedTurn},selected.id);
    return '<button class="cell' + (hint?' hint':'') + '" data-action="cell" data-value="' + zone + '/' + col + '/' + row +
      '" data-col="' + col + '" data-row="' + row + '" aria-label="' + name + '第' + (row+1) + '行第' + (col+1) + '列"' +
      ' style="grid-column:' + (col+1) + ';grid-row:' + (row+1) + '"' + (covered || !selected?' tabindex="-1"':'') + '></button>';
  }).join('');
  const tiles = occupying.map(item => {
    const {col,row,turned} = item.slot;
    const [w,h] = PawnInventory.dimensions(item.type,turned);
    return '<button class="tile' + (h===1?' one-row':'') + (w===1 && h===1?' one-cell':'') +
      '" data-action="select-stock" data-type="' + item.type + '" data-value="' + item.id + '" title="' + itemName(item) +
      ' · ' + w + '×' + h + '" aria-label="' + itemName(item) + '，' + w + '×' + h + ' 格" aria-pressed="' + (item.id===selectedId) +
      '" style="grid-column:' + (col+1) + '/span ' + w + ';grid-row:' + (row+1) + '/span ' + h +
      '"><canvas width="160" height="88" aria-hidden="true"></canvas><span>' + tileName(item) + '</span></button>';
  }).join('');
  return '<section class="zone" data-zone="' + zone + '"><header class="zone-heading"><h3>' + name + '<small>' +
    (zone==='display'?'上架招揽来客':'收货与采购入柜') + '</small></h3><span>' + used + ' / ' + total + ' 格</span></header>' +
    '<div class="board" data-board="' + zone + '" style="--columns:' + cols + ';--rows:' + rows + '">' + cells + tiles + '</div></section>';
}

function renderShelves() {
  const shelf = $('shelves');
  shelf.hidden = tab!=='counter';
  if (shelf.hidden) return;
  const selected = selectedItem();
  const focus = shelf.contains(document.activeElement) ? document.activeElement.dataset : null;
  const overflow = state.items.filter(item => !item.slot);
  const overflowSection = overflow.length ? '<div class="overflow-items"><p>待入柜 · 选中旧存档货物后放入空格</p>' +
    overflow.map(item => action(itemName(item),'select-stock',item.id)).join('') + '</div>' : '';
  let detail = '';
  if (selected) {
    const [w,h] = PawnInventory.dimensions(selected.type,selectedTurn);
    const status = selected.slot ? PawnInventory.zones[selected.slot.zone].name : '待入柜';
    const appraisal = isAntique(selected) ? action('鉴定','inspect',selected.id) : '';
    detail = '<div class="shelf-detail"><div><b>' + itemName(selected) + '</b><small>' + status + ' · ' + w + '×' + h +
      ' 格 · 成本 ' + coin(selected.cost) + '</small></div><div class="shelf-commands">' +
      action('旋转','rotate-stock','','',w===h) + appraisal + action('取消','clear-selection') + '</div></div>';
  }
  shelf.classList.toggle('has-selection',Boolean(selected));
  shelf.innerHTML = '<div class="shelf-guide"><b>货架</b><span>' +
    (selected ? '点空格放下，或拖动换位' : '拖动摆货，也可点货物再点空格') + '</span></div><div class="shelf-zones">' +
    renderBoard('display',selected) + renderBoard('reserve',selected) + '</div>' + detail + overflowSection;
  for (const canvas of shelf.querySelectorAll('.tile canvas')) {
    const item = state.items.find(candidate => candidate.id===Number(canvas.parentElement.dataset.value));
    PawnArt.icon(canvas,artType(item.type));
  }
  if (focus) Array.from(shelf.querySelectorAll('button')).find(button =>
    !button.disabled && button.dataset.action===focus.action && button.dataset.value===focus.value)?.focus({preventScroll:true});
}

function placeSelected(position) {
  const item = selectedItem();
  if (!item || !position) return false;
  const slot = {...position,turned:selectedTurn};
  if (!PawnInventory.fits(state.items,item.type,slot,item.id)) {
    notify('放不下。试试旁边的空格，或旋转货物。');
    return false;
  }
  const lastZone = item.slot?.zone;
  item.slot = slot;
  if (slot.zone==='display' && lastZone!=='display') notify('已上架 · ' + itemName(item));
  render();
  return true;
}

function rotateSelected() {
  const item = selectedItem();
  if (!item) return;
  const [w,h] = PawnInventory.dimensions(item.type,selectedTurn);
  if (w===h) return;
  selectedTurn = !selectedTurn;
  if (!item.slot) return;
  const rotated = {...item.slot,turned:selectedTurn};
  if (PawnInventory.fits(state.items,item.type,rotated,item.id)) item.slot = rotated;
  else notify('已转向。点高亮的空格放下。');
}

const shelfElement = $('shelves');

function dropPosition(event) {
  for (const board of shelfElement.querySelectorAll('[data-board]')) {
    const box = board.getBoundingClientRect();
    if (event.clientX<box.left || event.clientX>=box.right || event.clientY<box.top || event.clientY>=box.bottom) continue;
    const zone = board.dataset.board;
    const {cols,rows} = PawnInventory.zones[zone];
    return {zone,col:Math.floor((event.clientX-box.left)/(box.width/cols))-drag.grabCol,
      row:Math.floor((event.clientY-box.top)/(box.height/rows))-drag.grabRow};
  }
  return null;
}

function highlightDrop(position) {
  for (const cell of shelfElement.querySelectorAll('.fit,.blocked')) cell.classList.remove('fit','blocked');
  if (!position) return;
  const {zone,col,row} = position;
  const item = selectedItem();
  const [w,h] = PawnInventory.dimensions(item.type,selectedTurn);
  const good = PawnInventory.fits(state.items,item.type,{...position,turned:selectedTurn},item.id);
  for (const cell of shelfElement.querySelectorAll('[data-board="' + zone + '"] .cell')) {
    const x = Number(cell.dataset.col);
    const y = Number(cell.dataset.row);
    if (x>=col && x<col+w && y>=row && y<row+h) cell.classList.add(good?'fit':'blocked');
  }
}

shelfElement.addEventListener('pointerdown',event => {
  const tile = event.target.closest('.tile');
  if (!tile || !event.isPrimary || event.button!==0) return;
  const item = state.items.find(candidate => candidate.id===Number(tile.dataset.value));
  const box = tile.getBoundingClientRect();
  const [w,h] = PawnInventory.dimensions(item.type,item.slot.turned);
  drag = {pointerId:event.pointerId,tile,item,x:event.clientX,y:event.clientY,active:false,
    grabCol:Math.floor((event.clientX-box.left)/(box.width/w)),
    grabRow:Math.floor((event.clientY-box.top)/(box.height/h))};
});

window.addEventListener('pointermove',event => {
  if (!drag || event.pointerId!==drag.pointerId) return;
  if (!drag.active) {
    if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<7) return;
    if (selectedId!==drag.item.id) selectItem(drag.item);
    drag.active = true;
    drag.tile.classList.add('lifting');
    shelfElement.classList.add('is-dragging');
    shelfElement.setPointerCapture(event.pointerId);
  }
  highlightDrop(dropPosition(event));
});

function endDrag(event) {
  if (!drag || event.pointerId!==drag.pointerId) return;
  if (drag.active) {
    const position = event.type==='pointerup' ? dropPosition(event) : null;
    suppressClick = true;
    setTimeout(() => {suppressClick=false;},0);
    shelfElement.classList.remove('is-dragging');
    if (!placeSelected(position)) renderShelves();
  }
  drag = null;
}
window.addEventListener('pointerup',endDrag);
window.addEventListener('pointercancel',endDrag);

shelfElement.addEventListener('keydown',event => {
  if (event.key.toLowerCase()==='r' && selectedItem()) {
    event.preventDefault();
    rotateSelected();
    render();
  }
});

function render() {
  $('era').textContent = names[state.era];
  $('day').textContent = '第 ' + number(state.day) + ' 日';
  $('location').textContent = places[state.era];
  $('cash').textContent = cashLabel(state.cash);
  $('profit').textContent = signed(state.profit) + ' 金';
  $('energy').textContent = state.energy + ' / ' + maxEnergy();
  const guest = pitch();
  $('speaker').textContent = guest.name;
  $('line').textContent = message || guest.line;
  PawnArt.room($('room'),state.era,guest.person,artType(guest.item),guest.dust || 0);
  renderShelves();
  const panel = $('panel');
  const focus = panel.contains(document.activeElement) ? document.activeElement.dataset : null;
  const content = {counter,travel,ledger}[tab]();
  panel.innerHTML = '<p class="task">' + tasks[state.phase] + '</p>' + content;
  if (focus) {
    [...panel.querySelectorAll('button')].find(button => !button.disabled &&
      button.dataset.action === focus.action && button.dataset.value === focus.value)?.focus({preventScroll:true});
  }
  for (const button of document.querySelectorAll('[data-tab]')) {
    if (button.dataset.tab === tab) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  save();
}

function warp(era) {
  if (era === state.era || !names[era] || era==='song' && state.level<2) return;
  if (!state.energy) { notify('镜力已耗尽，到「账簿」结算可回满。'); return; }
  state.era = era;
  state.energy--;
  if (state.phase === 0) state.phase = 1;
  tab = 'counter';
  message = '';
  const scene = document.querySelector('.scene');
  scene.classList.remove('traveling');
  void scene.offsetWidth;
  scene.classList.add('traveling');
  notify('门外已是' + names[era] + '。');
}

function offer(useQuote) {
  if (state.closedDeal || state.era !== 'tang') return;
  const type = buyGuest();
  const price = useQuote ? state.quote : state.bid;
  if (price > state.cash) { notify('柜上资金不足。'); return; }
  const minimum = catalog[type].cost + (type==='bowl' && state.appraisal?.known ? 10 : 0);
  if (!useQuote && price < minimum) {
    state.patience--;
    state.closedDeal = state.patience === 0;
    message = state.closedDeal ? '客人收起货物，转身离店了。' : '这个价太低了，掌柜再添一点？';
    return;
  }
  const known = state.appraisal?.known || false;
  if (!addItem(type,price,known,state.appraisal?.clean || 0)) return;
  state.cash -= price;
  entry('收购' + catalog[type].name + ' · ' + coin(price));
  if (state.phase === 1) state.phase = known ? 3 : 2;
  else state.guestIndex++;
  resetVisitor();
  message = '成交。货物已放入备货格。';
  notify('已收购 · ' + coin(price));
}

function purchase(type) {
  const cost = catalog[type].cost;
  if (state.era !== 'modern' || state.cash < cost) return;
  if (!addItem(type,cost,true)) return;
  state.cash -= cost;
  if (type === 'glass' && state.phase === 4) state.phase = 5;
  if (state.phase === 4 && first('glass')) state.phase = 5;
  entry('进货 · ' + catalog[type].name + ' · ' + coin(cost));
  notify('已采购' + catalog[type].name);
}

function sell(id) {
  const item = state.items.find(candidate => candidate.id === id);
  if (!item || !displayed(item) || (isAntique(item) ? state.era!=='modern' : state.era!=='tang')) return;
  if (item.type==='glass' && state.phase===5) return;
  const value = saleValue(item);
  const gain = value-item.cost;
  removeItem(item);
  state.cash += value;
  if (item.type === 'glass') state.soldGlass++;
  realize(gain);
  entry('出售' + itemName(item),gain);
  if (state.phase === 3 && item.type === 'bowl') state.phase = first('glass') ? 5 : 4;
  message = '成交，柜上实收 ' + coin(value) + '。';
  notify('净收益 ' + signed(gain) + ' 金');
}

function barter(id) {
  const item = state.items.find(candidate => candidate.id === id && candidate.type === 'glass');
  if (state.era !== 'tang' || !item || !displayed(item) || state.swaps) return;
  if (!addItem('tricolor',item.cost,true,100)) return;
  removeItem(item);
  state.swaps++;
  state.phase = Math.max(6,state.phase);
  entry('两只玻璃杯换得唐三彩');
  message = '富商接过玻璃杯，把一件唐三彩推过柜台。';
  notify('已换得唐三彩 · 现代参考价 8,000 金');
}

function upgrade() {
  if (state.level !== 1 || state.phase < 6 || state.cash < 500) return;
  state.cash -= 500;
  realize(-500);
  state.level = 2;
  state.energy = maxEnergy();
  state.phase = 7;
  tab = 'travel';
  entry('青铜镜升级，解锁宋朝',-500);
  notify('宋朝已解锁，镜力已回满');
}

function settle() {
  const rent = state.phase >= 7 ? Math.min(25,state.cash) : 0;
  state.cash -= rent;
  realize(-rent);
  entry('日结 · 净收益 ' + signed(state.dayProfit) + ' 金',-rent);
  state.day++;
  state.dayProfit = 0;
  state.energy = maxEnergy();
  state.swaps = 0;
  state.soldGlass = Math.max(0,state.soldGlass-3);
  resetVisitor();
  message = '';
  notify('新的一日，镜力已回满。');
}

function openInspection(id) {
  const guest = id === 'guest';
  const item = guest ? null : state.items.find(candidate => candidate.id === Number(id));
  if (!guest && !item) return;
  const type = guest ? buyGuest() : item.type;
  const memory = guest ? state.appraisal : item;
  inspection = {item,guest,type,tool:'brush',flipped:false,clean:memory?.clean || 0,known:memory?.known || false};
  holding = false;
  $('inspection-title').textContent = catalog[type].name;
  renderInspection();
  $('inspect').showModal();
}

function renderInspection() {
  const {type,clean,tool,flipped,known} = inspection;
  PawnArt.inspect($('artifact'),artType(type),clean,tool,flipped);
  for (const button of $('inspect').querySelectorAll('[data-action="tool"]')) {
    button.setAttribute('aria-pressed',String(button.dataset.value === tool));
  }
  $('dirt').value = clean;
  $('artifact-hint').textContent = tool==='brush' ? '在瓷面上来回滑动' : flipped ? '已翻到底面' : '局部放大';
  $('evidence').textContent = known ? (type==='replica' ? '发现现代加工纹，鉴定为仿品。' :
    type === 'tricolor' ? '釉色完整，现代参考价 8,000 金。' : '底款为「盈」，鉴定为唐代青瓷，现代参考价 1,500 金。') :
    clean >= 70 ? '泥土已清理。翻到底面或用放大镜确认底款。' : '擦拭进度 ' + clean + '%';
  $('inspect').querySelector('[data-action="brush-step"]').disabled = clean >= 100;
}

function recordInspection() {
  const {item,guest,type,clean,known} = inspection;
  if (item) {
    item.clean = clean;
    item.known = known;
    if (known && type==='bowl' && state.phase===2) state.phase = 3;
  }
  if (guest) {
    state.appraisal = {clean,known};
    if (known && type==='bowl') state.quote = 90;
  }
  save();
}

function brush(amount) {
  inspection.tool = 'brush';
  inspection.clean = Math.min(100,inspection.clean+amount);
  recordInspection();
  renderInspection();
}

const artifact = $('artifact');
artifact.addEventListener('pointerdown',event => {
  if (!inspection || inspection.tool !== 'brush' || !event.isPrimary) return;
  artifact.setPointerCapture(event.pointerId);
  holding = true;
  lastBrush = [event.offsetX,event.offsetY];
  brush(5);
});
artifact.addEventListener('pointermove',event => {
  if (!holding || !event.isPrimary || inspection.clean===100) return;
  const distance = Math.hypot(event.offsetX-lastBrush[0],event.offsetY-lastBrush[1]);
  if (distance<12) return;
  lastBrush = [event.offsetX,event.offsetY];
  brush(Math.min(14,Math.floor(distance/3)));
});
for (const eventName of ['pointerup','pointercancel','lostpointercapture']) artifact.addEventListener(eventName,() => {holding=false;});
$('inspect').addEventListener('close',() => {holding=false;inspection=null;render();});

document.addEventListener('click',event => {
  const button = event.target.closest('button');
  if (!button || button.disabled || suppressClick && $('shelves').contains(button)) return;
  const {tab:view, action:name, value} = button.dataset;
  if (view || name==='tab') { tab = view || value; message = ''; render(); window.scrollTo(0,0); return; }
  switch (name) {
    case 'warp': warp(value); break;
    case 'start-bid': state.showBid=true; break;
    case 'bid': state.bid=Math.max(5,Math.min(state.quote,state.bid+Number(value))); break;
    case 'offer': offer(false); break;
    case 'buy-guest': offer(true); break;
    case 'reject': state.closedDeal=true; message='你婉拒了这笔买卖。'; break;
    case 'next': state.guestIndex++; resetVisitor(); message=''; break;
    case 'buy': purchase(value); break;
    case 'sell': sell(Number(value)); break;
    case 'barter': barter(Number(value)); break;
    case 'upgrade': upgrade(); break;
    case 'select-stock': selectItem(state.items.find(item => item.id===Number(value))); break;
    case 'shelve': {
      selectItem(state.items.find(item => item.id===Number(value)));
      render();
      const board = $('shelves').querySelector('[data-board="display"]');
      board.scrollIntoView({block:'nearest'});
      board.querySelector('.hint')?.focus({preventScroll:true});
      return;
    }
    case 'cell': {
      const [zone,col,row] = value.split('/');
      if (placeSelected({zone,col:Number(col),row:Number(row)})) return;
      break;
    }
    case 'rotate-stock': rotateSelected(); break;
    case 'clear-selection': selectItem(null); break;
    case 'settle': settle(); break;
    case 'reset':
      if (window.confirm('清空本浏览器的当铺存档，重新开店？')) {
        state=fresh();tab='counter';message='';selectItem(null);
      }
      break;
    case 'inspect': openInspection(value); return;
    case 'close-inspect': $('inspect').close(); return;
    case 'brush-step': brush(25); return;
    case 'tool':
      inspection.tool = value;
      if (value==='turn') inspection.flipped = !inspection.flipped;
      if (value!=='brush' && inspection.clean>=70) inspection.known = true;
      recordInspection();
      renderInspection();
      return;
    default: return;
  }
  render();
});

render();
