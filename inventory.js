'use strict';

const PawnInventory = (() => {
  const shapes = {
    bowl:[2,2], glass:[2,1], mirror:[1,2], tricolor:[2,3], replica:[1,1]
  };
  const zones = {
    display:{cols:6,rows:2,name:'展台'},
    reserve:{cols:6,rows:3,name:'备货格'}
  };

  function dimensions(type,turned) {
    const [w,h] = shapes[type];
    return turned ? [h,w] : [w,h];
  }

  function overlaps(type,slot,item) {
    const other = item.slot;
    if (!other || slot.zone !== other.zone) return false;
    const [w,h] = dimensions(type,slot.turned);
    const [otherW,otherH] = dimensions(item.type,other.turned);
    return slot.col < other.col+otherW && slot.col+w > other.col &&
      slot.row < other.row+otherH && slot.row+h > other.row;
  }

  function fits(items,type,slot,ignoreId) {
    if (!slot || !Object.hasOwn(zones,slot.zone) ||
        !Number.isInteger(slot.col) || !Number.isInteger(slot.row)) return false;
    const board = zones[slot.zone];
    const [w,h] = dimensions(type,slot.turned);
    return slot.col>=0 && slot.row>=0 && slot.col+w<=board.cols && slot.row+h<=board.rows &&
      !items.some(item => item.id!==ignoreId && overlaps(type,slot,item));
  }

  function firstFit(items,type,zone) {
    const {cols,rows} = zones[zone];
    for (const turned of [false,true]) {
      for (let row=0;row<rows;row++) {
        for (let col=0;col<cols;col++) {
          const slot = {zone,col,row,turned};
          if (fits(items,type,slot)) return slot;
        }
      }
    }
    return null;
  }

  function migrate(items) {
    const placed = [];
    const waiting = [];
    const migrated = items.filter(item => Object.hasOwn(shapes,item.type)).map(item => {
      const slot = fits(placed,item.type,item.slot) ? item.slot : null;
      const copy = {...item,slot};
      if (slot) placed.push(copy);
      else if (item.slot!==null) waiting.push(copy);
      return copy;
    });
    for (const item of waiting) item.slot = firstFit(migrated,item.type,'reserve');
    return migrated;
  }

  return {zones,dimensions,fits,firstFit,migrate};
})();
