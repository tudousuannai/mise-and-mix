const key = 'mise-mix-v1'
const photos = ['1546964124-0cce460f38ef','1470337458703-46ad1756a187','1551183053-bf91a1d81141','1551538827-9c037cb4f32a','1512621776951-a57141f2eefd','1544145945-f90425340c7e'].map(s=>'assets/'+s+'.jpg')
const uid = () => 'id_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)
const normalize = s => s.normalize('NFKC').trim().toLowerCase()
const findName = (list,name) => list.find(x=>normalize(x.name)===normalize(name))
function ingredient(db,name){
  let item=findName(db.ingredients,name)
  if(!item){
    // Keep the legacy field for compatibility with 1.0 backups.
    item={id:uid(),name,category:'其他',usage:['kitchen','bar']}
    db.ingredients.push(item)
  }
  return item.id
}
function parseMaterials(db,materials){
  return materials.split(' ').map(row=>{
    const [,n,a,unit]=row.match(/^([^\d]+)([\d.]+)(.+)$/)
    return {ingredient_id:ingredient(db,n),amount:Number(a),unit}
  })
}
function example(){
  const db={version:1,ingredients:[],pantry:[],recipes:[],shopping:[]}
  function add(i,name,rating,materials,steps,extra){
    const type=i%2?'bar':'kitchen'
    const items=parseMaterials(db,materials)
    db.recipes.push({id:uid(),name,type,rating,items,steps,image:photos[i],favorite:i===0||i===3,notes:'',...extra})
  }
  add(2,'奶油蘑菇意面',4.8,'宽面100g 蘑菇80g 淡奶油60ml 黄油10g 盐2g','宽面用盐水煮至有嚼劲，留少许面汤。\n黄油融化后煎香蘑菇，倒入淡奶油。\n加入宽面拌匀，用面汤调节浓稠度，收汁装盘。',{time:'25',tools:'煮锅、平底锅'})
  add(3,'莫吉托 Mojito',4.7,'白朗姆酒45ml 青柠1个 薄荷8片 糖浆15ml 苏打水60ml 冰块6块','轻拍薄荷，与青柠汁和糖浆一起放入杯中。\n加冰和朗姆酒，倒入苏打水轻搅。',{base:'白朗姆酒',glass:'高球杯',method:'直调',flavor:'薄荷清香，酸甜轻盈'})
  add(4,'牛油果蔬菜沙拉',4.5,'牛油果1个 小番茄6颗 生菜80g 橄榄油15ml 青柠1个 盐1g','洗净蔬菜，沥干切块。\n青柠榨汁，与橄榄油和盐混合，淋入拌匀。',{time:'10',tools:'沙拉碗、水果刀'})
  add(5,'玛格丽特 Margarita',4.6,'龙舌兰酒50ml 橙味利口酒20ml 青柠1个 盐1g 冰块6块','用青柠擦拭杯沿，蘸薄盐。\n青柠榨汁，与两种酒加冰摇匀，滤入杯中。',{base:'龙舌兰酒',glass:'鸡尾酒杯',method:'摇和',flavor:'柑橘果香，微咸清爽'})
  add(0,'迷迭香煎牛排',4.9,'牛排1块 迷迭香2枝 黄油20g 芦笋4根 盐2g 黑胡椒1g','擦干牛排，两面撒盐和黑胡椒。\n热锅下牛排，两面煎至上色。加入黄油和迷迭香，不断淋油至熟。\n牛排静置时煎熟芦笋，一起装盘。',{time:'30',tools:'铸铁锅、夹子'})
  add(1,'古典鸡尾酒',4.9,'波本威士忌60ml 苦精2滴 糖浆5ml 橙皮1片 冰块1块','在杯中混合糖浆、苦精和威士忌。\n加入大块冰，搅拌至杯壁冰凉。\n挤压橙皮释放香气，擦过杯口后放入杯中。',{base:'波本威士忌',glass:'古典杯',method:'搅拌',flavor:'醇厚微甜，橙香与木质尾韵'})
  for(const [category,names] of Object.entries({'调味品类':'盐 黑胡椒 糖浆','水果类':'青柠','蔬菜类':'蘑菇','酒类':'波本威士忌 白朗姆酒','其他':'冰块 黄油 淡奶油'})){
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

// Built-in recipes are ordinary editable records after the first merge.
function addCookbook(db){
  if(db.cookbookVersion>=1)return
  function add(type,name,materials,steps,extra){
    const aliases=title=>[normalize(title),...title.split(/\s+(.+)/).filter(Boolean).map(normalize)]
    const names=aliases(name)
    if(db.recipes.some(r=>r.type===type&&names.includes(normalize(r.name))))return
    db.recipes.push({id:uid(),type,name,items:parseMaterials(db,materials),steps,
      ...extra,image:'',favorite:false,rating:0,notes:''})
  }
  for(const [name,time,tools,materials,steps] of foodRecipes){
    add('kitchen',name,materials,steps,{time,tools})
  }
  for(const [name,glass,method,flavor,materials,steps] of barRecipes){
    const base=materials.match(/^[^\d]+/)[0]
    add('bar',name,materials,steps,{base,glass,method,flavor})
  }
  db.cookbookVersion=1
}

const foodRecipes=[
  ["番茄炒蛋","15","炒锅、碗","番茄2个 鸡蛋3个 小葱1根 食用油20ml 盐2g 白糖3g","番茄切小块，小葱切碎。鸡蛋加一半盐打匀。\n用一半油把蛋液炒成大块，刚凝固就盛出。\n余油炒软番茄，加糖和剩下的盐，压出汁水。倒回鸡蛋炒至熟透，撒葱花。"],
  ["酸辣土豆丝","15","炒锅、刨丝器","土豆2个 干辣椒3个 大蒜2瓣 米醋15ml 食用油15ml 盐2g","土豆去皮切细丝，漂洗掉淀粉后沥干。干辣椒剪段，蒜切片。\n小火用油煸香辣椒和蒜片，转大火下土豆丝，沿锅边淋一半醋。\n翻炒至土豆丝熟透仍脆，加盐和剩余的醋，翻匀出锅。"],
  ["蒜香拍黄瓜","10","砧板、拌菜碗","黄瓜2根 大蒜3瓣 生抽10ml 米醋15ml 香油5ml 盐2g 白糖3g","洗净黄瓜，用刀面拍裂，斜切小块。撒盐拌匀放置五分钟。\n大蒜压成泥，用生抽、米醋和糖调匀。\n倒掉黄瓜渗出的水，淋入调味汁和香油，现拌现吃。"],
  ["蚝油生菜","10","煮锅、炒锅","生菜300g 大蒜3瓣 蚝油20g 生抽5ml 食用油10ml 淀粉3g","生菜掰开洗净，沸水烫约二十秒，捞出沥干后铺盘。\n蚝油、生抽和淀粉用四汤匙凉水调开。\n油热后小火炒香蒜末，倒入调好的汁，煮到冒泡略稠，趁热浇在生菜上。"],
  ["手撕包菜","12","炒锅","包菜350g 大蒜3瓣 干辣椒3个 生抽10ml 米醋10ml 食用油15ml 盐1g","包菜去硬芯，叶片撕小块，洗净沥干。蒜切片，辣椒剪段。\n油温热时下蒜和辣椒，炒出香味后转大火，先下厚叶梗再下薄叶。\n炒至边缘微焦，加盐和生抽，沿锅边淋醋，翻几下出锅。"],
  ["葱香蒸水蛋","20","蒸锅、浅碗、滤网","鸡蛋2个 盐1g 生抽5ml 香油3ml 小葱1根","鸡蛋加盐打匀，兑入约 150 ml 温水，过筛到浅碗中。\n用盘子盖住碗，水开后上锅，中小火蒸十至十二分钟。\n确认中心凝固且没有生蛋液，撒葱花，淋生抽和香油。"],
  ["麻婆豆腐（家常版）","25","炒锅、煮锅","嫩豆腐350g 牛肉末100g 郫县豆瓣酱15g 大蒜2瓣 姜5g 花椒粉1g 淀粉6g 小葱1根 食用油15ml","豆腐切方块，沸水中轻煮两分钟后捞出。淀粉用三汤匙凉水调开。\n热油把牛肉末炒熟炒散，加入剁细的豆瓣酱和姜蒜末，小火炒出红油。\n加水约 150 ml ，放入豆腐煮五分钟，轻推锅底避免粘连。\n分两次淋水淀粉，每次等汁沸腾再轻推，装盘后撒花椒粉和葱花。"],
  ["青椒肉丝","25","炒锅、腌肉碗","猪里脊200g 青椒2个 生抽15ml 淀粉5g 料酒10ml 大蒜2瓣 食用油20ml 盐1g","青椒去籽切丝，蒜切片。里脊切丝，拌入料酒、一半生抽和淀粉，腌十分钟。\n热锅下油，滑散肉丝，炒熟后盛出。\n余油炒香蒜片，下青椒丝炒至断生。倒回肉丝，加盐和剩余生抽炒匀。"],
  ["宫保鸡丁","30","炒锅、调料碗","鸡腿肉250g 熟花生米40g 大葱1根 干辣椒5个 花椒2g 生抽20ml 米醋15ml 白糖12g 淀粉8g 姜5g 食用油20ml","鸡腿肉切丁，拌入一半淀粉和一半生抽，腌十分钟。大葱切段，姜切片。\n剩余生抽和淀粉加醋、糖及两汤匙清水调成汁。\n热油炒散鸡丁，炒至中心熟透，拨到锅边。用底油煸香花椒、辣椒、姜和葱段。\n重新搅匀碗汁后倒入，快速翻炒至汁裹住鸡丁，最后拌入熟花生。"],
  ["可乐鸡翅","35","带盖炒锅","鸡翅中8只 可乐300ml 生抽20ml 姜4片 料酒10ml 食用油5ml","鸡翅冷水下锅，加入料酒，煮开后撇沫，捞起沥干。\n锅内薄薄抹油，放入姜片和鸡翅，煎到两面金黄。\n倒入可乐和生抽，煮开后盖盖小火焖二十分钟，途中翻面。\n确认鸡翅熟透后开盖收汁，勤翻动，酱汁发亮就关火。"],
  ["黑椒洋葱牛柳","25","炒锅、碗","牛里脊220g 洋葱1个 黑胡椒3g 蚝油15g 生抽10ml 淀粉5g 食用油20ml","牛肉逆纹切条，拌入生抽、淀粉和一汤匙清水，腌十分钟。洋葱切粗丝。\n热锅放油，将牛柳铺开，煎至上色，翻炒后盛出。\n用锅中余油炒软洋葱，倒回牛柳，加入蚝油和粗磨黑胡椒，大火翻炒至牛肉熟透。"],
  ["家常红烧肉","90","炖锅","五花肉500g 冰糖20g 生抽30ml 老抽10ml 料酒30ml 姜4片 八角1个","五花肉切三厘米见方的块，冷水下锅，水开后焯三分钟，捞起沥干。\n肉块入锅小火煎出部分油脂，倒出多余的油，加入姜、八角和冰糖翻炒。\n加料酒、生抽、老抽，倒热水至刚没过肉。煮开后盖盖小火炖约一小时。\n筷子能轻松穿过肉块时开盖，转中火翻动收汁。"],
  ["虾仁滑蛋","15","不粘锅、碗","虾仁150g 鸡蛋3个 小葱1根 淀粉3g 盐2g 食用油15ml","虾仁去虾线擦干，加一半盐和淀粉抓匀。蛋液加剩下的盐和葱花打散。\n锅中热油，将虾仁两面煎至通体不透明。\n调小火倒入蛋液，用锅铲从边缘向中间推，让蛋液自然铺开，完全凝固后装盘。"],
  ["姜葱清蒸鲈鱼","25","蒸锅、长盘","鲈鱼1条 姜15g 小葱3根 蒸鱼豉油25ml 食用油15ml","选约五百克处理好的鱼，擦干，两侧划浅刀。盘底垫姜片和葱段，放上鱼。\n水开后上锅大火蒸约十分钟，按鱼身厚度调整，至最厚处鱼肉不透明且易剥离。\n倒掉盘底汁水，移去旧姜葱，铺新鲜姜葱丝。淋上蒸鱼豉油，再浇热油。"],
  ["葱油拌面","20","煮锅、小煎锅","面条200g 小葱6根 食用油35ml 生抽20ml 老抽5ml 白糖5g","小葱洗净擦干切段，葱白葱绿分开。生抽、老抽和糖在大碗里拌匀。\n冷油下葱白，小火煎软后加葱绿，煎到棕黄关火，捞出葱段。\n面条按包装时间煮熟沥水，趁热入碗拌开酱汁。淋葱油，撒上酥葱段。"],
  ["葱花蛋炒饭","10","炒锅","熟米饭300g 鸡蛋2个 小葱2根 食用油15ml 盐2g 生抽5ml","将米饭打散，鸡蛋打匀，葱白和葱绿分别切碎。\n热油下蛋液，炒成小块，放葱白和米饭，用铲背压散饭团。\n炒至米饭粒粒分明且热透，沿锅边加生抽，加盐炒匀，最后撒葱绿。"],
  ["番茄鸡蛋汤面","15","汤锅","面条150g 番茄2个 鸡蛋2个 小葱1根 食用油10ml 盐2g 生抽10ml","番茄切丁，鸡蛋打散，小葱切碎。油热后炒香葱白，下番茄炒到出汁。\n加约 600 ml 水煮开，放面条，按包装时间煮至接近熟透。\n淋入蛋液，稍等片刻再轻拨，待蛋和面都熟透，加盐、生抽及葱花。"],
  ["咖喱鸡肉饭","35","炖锅","鸡腿肉250g 土豆1个 胡萝卜1根 洋葱1个 咖喱块50g 熟米饭350g 食用油10ml","蔬菜切小块，鸡腿肉切成两厘米的丁。热油炒软洋葱，加入鸡肉煎至表面上色。\n加入土豆、胡萝卜和约 400 ml 水，煮开后中小火炖十五分钟，确认鸡肉熟透、土豆变软。\n关火放入咖喱块，搅至融化，再开小火搅煮三分钟，浇在热米饭旁。"],
  ["冬瓜排骨汤","75","汤锅","猪排骨400g 冬瓜400g 姜4片 料酒15ml 盐3g 小葱1根","排骨冷水下锅加料酒，煮沸撇去血沫，捞出洗净。冬瓜去皮去瓤切厚片。\n排骨和姜片放入汤锅，加清水约 1200 ml ，煮开后转小火炖四十五分钟。\n加入冬瓜继续煮十五分钟，至冬瓜变透明、排骨软熟，加盐和葱花。"],
  ["紫菜蛋花汤","10","汤锅、碗","干紫菜5g 鸡蛋2个 小葱1根 盐2g 香油3ml 白胡椒粉0.5g","紫菜撕小片，鸡蛋打匀，葱切成末。\n锅里加入 600 ml 水，烧开后放紫菜煮一分钟，加盐和白胡椒粉。\n转小火，沿圈细细淋下蛋液，等蛋花成形再轻推，煮熟后撒葱花、滴香油。"]
]

const barRecipes=[
  ["金汤力 Gin & Tonic","高球杯","直调","杜松子、微苦气泡与清新青柠","金酒45ml 汤力水120ml 青柠1角 冰块6块","杯里加满冰，倒入金酒。\n沿杯壁缓缓加入冷藏汤力水，轻提一次吧勺，挤入青柠角的汁后放入杯中。"],
  ["自由古巴 Cuba Libre","高球杯","直调","焦糖甜香，青柠收口","白朗姆酒50ml 可乐120ml 青柠1个 冰块6块","从青柠挤出 10 ml 汁，和朗姆酒一起倒入加冰的杯中。\n沿杯壁注入冰可乐，轻轻搅匀。"],
  ["威士忌高球 Highball","高球杯","直调","清爽干净，麦芽香气轻盈","调和威士忌45ml 苏打水135ml 冰块6块","冷杯装满冰，加入威士忌搅至杯壁冰凉。\n缓慢倒入冷藏苏打水，从杯底轻提一次即可。"],
  ["内格罗尼 Negroni","古典杯","杯中搅拌","苦橙、草本与甜香料","金酒30ml 金巴利30ml 甜红味美思30ml 冰块4块 橙皮1片","在冷却的古典杯中放冰，依次量入三种酒。\n搅拌约十五秒，将橙皮在杯口上方轻折，释放精油后放入杯中。"],
  ["威士忌酸 Whiskey Sour","古典杯","摇和","柠檬酸香，尾段带香草甜味","波本威士忌45ml 柠檬1个 糖浆20ml 冰块7块","量取 25 ml 鲜榨柠檬汁，与波本、糖浆放入摇酒壶。\n加六块冰用力摇约十二秒，滤入放有一块新冰的古典杯。"],
  ["代基里 Daiquiri","碟形杯","摇和","清酸明亮，带甘蔗香气","白朗姆酒60ml 青柠1个 白糖2吧勺 冰块6块","青柠榨出 20 ml 汁，和细白糖放入摇壶，搅到糖溶解。\n倒入朗姆酒，加冰摇至壶壁起霜，滤入冰镇的碟形杯。"],
  ["帕洛玛 Paloma","高球杯","直调","葡萄柚微苦，咸酸爽口","龙舌兰酒50ml 西柚汽水100ml 青柠1个 盐1撮 冰块6块","杯中加入龙舌兰酒、 5 ml 青柠汁和一小撮盐，搅至盐溶解。\n填冰，沿杯壁注入冰西柚汽水，轻搅一次。"],
  ["莫斯科骡子 Moscow Mule","高球杯","直调","姜辣与青柠酸味交替","伏特加45ml 姜汁啤酒120ml 青柠1个 冰块6块","杯中放冰，加入伏特加和 10 ml 鲜榨青柠汁。\n倒入冷藏姜汁啤酒，轻轻搅匀，保留气泡。"],
  ["龙舌兰日出 Tequila Sunrise","高球杯","分层直调","橙香饱满，杯底果甜浓郁","龙舌兰酒45ml 橙汁90ml 红石榴糖浆15ml 冰块6块","高球杯中放冰，倒入龙舌兰酒和橙汁，轻轻拌匀。\n靠近杯壁缓慢加入红石榴糖浆，让它沉底形成渐变，呈杯前不要搅动。"],
  ["大都会 Cosmopolitan","马天尼杯","摇和","蔓越莓果酸与橙香","柠檬味伏特加40ml 橙味利口酒15ml 青柠1个 蔓越莓汁30ml 冰块6块","把马天尼杯预冷。青柠榨汁量取 15 ml 。\n摇壶中加入青柠汁、两种酒和蔓越莓汁，加冰摇匀，滤入冷杯。"],
  ["浓缩咖啡马天尼 Espresso Martini","碟形杯","摇和","烘焙香浓，泡沫绵密","伏特加50ml 咖啡利口酒30ml 糖浆10ml 浓缩咖啡30ml 冰块6块","萃取一份浓缩咖啡，稍放凉后与伏特加、咖啡利口酒和糖浆一起入壶。\n加冰后大力摇十五秒，立即滤入冷杯，稍候让泡沫浮起。"],
  ["干马天尼 Dry Martini","马天尼杯","搅拌","干爽利落，杜松与草本香突出","金酒60ml 干味美思10ml 柠檬1个 冰块6块","用削皮刀取一小片柠檬黄皮，尽量避开白瓤。\n调酒杯内加冰、金酒和干味美思，搅拌约二十秒，滤入冰镇的马天尼杯。\n在杯面上方轻折柠檬皮，擦过杯沿。"],
  ["曼哈顿 Manhattan","碟形杯","搅拌","黑麦辛香，甜中有苦","黑麦威士忌50ml 甜红味美思20ml 苦精1振 酒渍樱桃1颗 冰块6块","把威士忌、味美思和苦精倒进调酒杯，加冰。\n搅至杯身冰凉，滤入预冷的碟形杯，以酒渍樱桃点缀。"],
  ["边车 Sidecar","碟形杯","摇和","白兰地的醇香搭配酸甜柑橘","干邑白兰地50ml 橙味利口酒20ml 柠檬1个 冰块6块","柠檬榨汁量取 20 ml ，倒入摇酒壶，加入干邑和橙味利口酒。\n放冰摇约十二秒，滤去冰屑与果肉，倒入冷杯。"],
  ["白色佳人 White Lady","碟形杯","摇和","清冽花草香，橙香柔和","金酒40ml 橙味利口酒30ml 柠檬1个 冰块6块","往摇壶量入 20 ml 鲜榨柠檬汁，加入金酒和橙味利口酒。\n加冰摇至壶壁冰凉，用细滤网滤入预冷酒杯。"],
  ["法兰西七五 French 75","香槟杯","摇和后加气泡酒","柠檬轻酸，细腻气泡","金酒30ml 柠檬1个 糖浆15ml 香槟60ml 冰块6块","取 15 ml 柠檬汁，与金酒、糖浆和冰一起摇匀。\n滤入冰镇香槟杯，最后缓缓补入香槟，不要把香槟放进摇壶。"],
  ["美式鸡尾酒 Americano","古典杯","直调","草本微苦，带轻盈气泡","金巴利30ml 甜红味美思30ml 苏打水30ml 冰块4块 橙皮1片","把金巴利和甜红味美思倒入有冰的古典杯，轻搅降温。\n加入苏打水，以橙皮挤香后装饰。"],
  ["加里波第 Garibaldi","高球杯","直调","鲜橙多汁，苦甜平衡","金巴利45ml 橙汁120ml 冰块5块","高球杯放入冰块，倒入金巴利。\n将冷藏橙汁用打奶泡器打出薄泡，倒入杯中轻提拌匀。"],
  ["黑俄罗斯 Black Russian","古典杯","杯中搅拌","咖啡与焦糖香，口感厚实","伏特加50ml 咖啡利口酒20ml 冰块4块","古典杯放入冰块，先倒伏特加，再加入咖啡利口酒。\n用吧勺贴着杯壁搅拌十秒，让两种酒混合并稍稍稀释。"],
  ["罗勒金酒 Gin Basil Smash","古典杯","摇和、双重过滤","罗勒青香鲜明，酸甜清爽","金酒60ml 罗勒10片 柠檬1个 糖浆22.5ml 冰块8块","洗净罗勒并沥干，放入摇壶，倒入 22.5 ml 柠檬汁、糖浆和金酒。\n加六块冰用力摇和，借助滤冰器和细筛滤去碎叶，倒入装有两块新冰的古典杯。"]
]
