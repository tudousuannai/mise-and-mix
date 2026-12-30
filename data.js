const key = 'mise-mix-v1'
const photos = ['1546964124-0cce460f38ef','1470337458703-46ad1756a187','1551183053-bf91a1d81141','1551538827-9c037cb4f32a','1512621776951-a57141f2eefd','1544145945-f90425340c7e'].map(s=>'assets/'+s+'.jpg')
const uid = () => 'id_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)
const normalize = s => s.normalize('NFKC').trim().toLowerCase()
const findName = (list,name) => list.find(x=>normalize(x.name)===normalize(name))
function ingredient(db,name,type){
  let item=findName(db.ingredients,name)
  if(!item){
    item={id:uid(),name,category:'其他',usage:[type]}
    db.ingredients.push(item)
  }else if(!db.pantry.includes(item.id) && !item.usage.includes(type)) item.usage.push(type)
  return item.id
}
function example(){
  const db={version:1,ingredients:[],pantry:[],recipes:[],shopping:[]}
  function add(i,name,rating,materials,steps,extra){
    const type=i%2?'bar':'kitchen'
    const items=materials.split(' ').map(row=>{
      const [,n,a,unit]=row.match(/^([^\d]+)([\d.]+)(.+)$/)
      return {ingredient_id:ingredient(db,n,type),amount:Number(a),unit}
    })
    db.recipes.push({id:uid(),name,type,rating,items,steps,image:photos[i],favorite:i===0||i===3,notes:'',...extra})
  }
  add(2,'奶油蘑菇意面',4.8,'宽面100g 蘑菇80g 淡奶油60ml 黄油10g 盐2g','宽面用盐水煮至有嚼劲，留少许面汤。\n黄油融化后煎香蘑菇，倒入淡奶油。\n加入宽面拌匀，用面汤调节浓稠度，收汁装盘。',{time:'25',tools:'煮锅、平底锅'})
  add(3,'莫吉托 Mojito',4.7,'白朗姆酒45ml 青柠1个 薄荷8片 糖浆15ml 苏打水60ml 冰块6块','轻拍薄荷，与青柠汁和糖浆一起放入杯中。\n加冰和朗姆酒，倒入苏打水轻搅。',{base:'白朗姆酒',glass:'高球杯',method:'直调',flavor:'薄荷清香，酸甜轻盈'})
  add(4,'牛油果蔬菜沙拉',4.5,'牛油果1个 小番茄6颗 生菜80g 橄榄油15ml 青柠1个 盐1g','洗净蔬菜，沥干切块。\n青柠榨汁，与橄榄油和盐混合，淋入拌匀。',{time:'10',tools:'沙拉碗、水果刀'})
  add(5,'玛格丽特 Margarita',4.6,'龙舌兰酒50ml 橙味利口酒20ml 青柠1个 盐1g 冰块6块','用青柠擦拭杯沿，蘸薄盐。\n青柠榨汁，与两种酒加冰摇匀，滤入杯中。',{base:'龙舌兰酒',glass:'鸡尾酒杯',method:'摇和',flavor:'柑橘果香，微咸清爽'})
  add(0,'迷迭香煎牛排',4.9,'牛排1块 迷迭香2枝 黄油20g 芦笋4根 盐2g 黑胡椒1g','擦干牛排，两面撒盐和黑胡椒。\n热锅下牛排，两面煎至上色。加入黄油和迷迭香，不断淋油至熟。\n牛排静置时煎熟芦笋，一起装盘。',{time:'30',tools:'铸铁锅、夹子'})
  add(1,'古典鸡尾酒',4.9,'波本威士忌60ml 苦精2滴 糖浆5ml 橙皮1片 冰块1块','在杯中混合糖浆、苦精和威士忌。\n加入大块冰，搅拌至杯壁冰凉。\n挤压橙皮释放香气，擦过杯口后放入杯中。',{base:'波本威士忌',glass:'古典杯',method:'搅拌',flavor:'醇厚微甜，橙香与木质尾韵'})
  for(const [category,names] of Object.entries({'调味品':'盐 黑胡椒','乳制品':'黄油 淡奶油','果蔬':'青柠 蘑菇','酒类':'波本威士忌 白朗姆酒','甜味剂':'糖浆','其他':'冰块'})){
    for(const name of names.split(' ')){
      const item=findName(db.ingredients,name)
      item.category=category
      db.pantry.push(item.id)
    }
  }
  // Start each daily rotation with the two cover recipes.
  db.day=Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000)
  return db
}
function validate(d){
  function check(ok){if(!ok) throw Error('备份格式或数据引用无效')}
  const str=s=>typeof s==='string'
  const nonempty=s=>str(s)&&!!s.trim()
  const id=s=>str(s)&&/^[\w-]+$/.test(s)
  const unique=a=>Array.isArray(a)&&new Set(a).size===a.length
  const type=t=>t==='bar'||t==='kitchen'
  const score=n=>Number.isFinite(n)&&n>=0&&n<=5
  check(d.version===1&&Number.isSafeInteger(d.day))
  for(const list of [d.ingredients,d.shopping,d.recipes]){
    check(Array.isArray(list)&&list.every(x=>id(x.id)&&nonempty(x.name))&&unique(list.map(x=>x.id)))
    if(list!==d.recipes)check(unique(list.map(x=>normalize(x.name))))
  }
  const ids=new Set(d.ingredients.map(x=>x.id))
  check(unique(d.pantry)&&d.pantry.every(x=>ids.has(x)))
  for(const x of d.ingredients)check(nonempty(x.category)&&unique(x.usage)&&x.usage.length&&x.usage.every(type))
  for(const x of d.shopping)check(typeof x.done==='boolean')
  for(const r of d.recipes){
    check(type(r.type)&&score(r.rating)&&typeof r.favorite==='boolean'&&str(r.notes)&&nonempty(r.steps))
    check(str(r.image)&&(!r.image||photos.includes(r.image)||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(r.image)))
    check(r.type==='bar'?[r.base,r.method,r.glass,r.flavor].every(str):str(r.tools)&&str(r.time)&&(!r.time||/^\d+$/.test(r.time)))
    check(Array.isArray(r.items)&&r.items.length&&r.items.every(i=>ids.has(i.ingredient_id)&&Number.isFinite(i.amount)&&i.amount>0&&nonempty(i.unit)))
  }
  return d
}

