const $=s=>document.querySelector(s)
const main=$('main'), modal=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
 pantry:'M5 3h14v4H5zM6 7l-1 3v9q0 2 2 2h10q2 0 2-2v-9l-1-3M9 12h6v5H9z',
 kitchen:'M6 14a5 5 0 0 1 1-10 6 6 0 0 1 10 0 5 5 0 0 1 1 10v7H6zM6 17h12',
 bar:'M2 4h20L12 14zM12 14v7m-5 0h10M7 9h10',
 shopping:'M2 10h20l-3 11H5zM6 10l4-7m8 7-4-7M10 14v3m4-3v3',
 heart:'M12 21 3.6 12.5C-2 6.5 6.5-1 12 6c5.5-7 14 0.5 8.4 6.5z',
 star:'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1z',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 right:'M9 6l6 6-6 6',back:'M15 5l-7 7 7 7',close:'M6 6l12 12M6 18 18 6',
 plus:'M5 12h14M12 5v14',settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 shine:'M10 3Q11 12 19 13 11 14 10 23 9 14 1 13 9 12 10 3ZM19 1v7m-3.5-3.5h7',
 edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const btn=(a,label,id='',cls='')=>`<button type="button" class="${cls}" data-a="${a}" data-id="${id}">${label}</button>`
const ib=(a,k,label,id='',cls='')=>btn(a,icon(k),id,cls).replace('<button','<button aria-label="'+label+'"')
const pages={home:'首页',pantry:'食材',kitchen:'厨房',bar:'酒吧',shopping:'采购清单'}
let db,page='home',detail='',timer
function note(msg){
  clearTimeout(timer)
  const n=$('#notice')
  n.textContent=msg
  ;(modal.open?modal:document.body).append(n)
  n.hidden=false
  timer=setTimeout(()=>n.hidden=true,3000)
}
function save(next){
  // Keep missing ingredients only while a recipe references them.
  const used=new Set(next.pantry)
  for(const r of next.recipes)for(const i of r.items)used.add(i.ingredient_id)
  next.ingredients=next.ingredients.filter(i=>used.has(i.id))
  validate(next)
  try{localStorage.setItem(key,JSON.stringify(next))}
  catch{throw Error('保存失败，请检查浏览器存储权限或剩余空间。')}
  db=next
}
function openForm(title,html,submit='保存'){
  if(modal.open)modal.close()
  document.body.append($('#notice'))
  modal.innerHTML=`<div class="line"><h2>${title}</h2>${ib('close','close','关闭')}</div><form>${html}${submit?'<button class="primary wide">'+submit+'</button>':''}</form>`
  modal.showModal()
  modal.scrollTop=0
}
const get=(list,id)=>list.find(x=>x.id===id)
const nameOf=id=>get(db.ingredients,id).name
const heart=r=>ib('favorite','heart',r.favorite?'取消收藏':'收藏',r.id,r.favorite?'liked':'')
const meta=r=>r.type==='bar'?icon('bar')+esc(r.base||'鸡尾酒'):icon('time')+(r.time?esc(r.time)+' 分钟':'时间未填')
const rating=r=>r.rating?'<span class="rating">'+icon('star')+r.rating.toFixed(1)+'</span>':''
const photo=r=>r.image?'<img alt="" src="'+r.image+'">':`<div class="placeholder">${icon(r.type)}</div>`
function card(r){
  return `<article class="card"><button data-a="detail" data-id="${r.id}">${photo(r)}
    <small>${icon(r.type)}${pages[r.type]}</small>
    <section><strong>${esc(r.name)}</strong><div class="meta">${meta(r)}${rating(r)}</div></section></button>${heart(r)}</article>`
}
function row(r){
  return `<article class="line row"><button data-a="detail" data-id="${r.id}">${photo(r)}
    <section><b>${esc(r.name)}</b><div class="meta">${meta(r)}${rating(r)}</div></section></button>${heart(r)}</article>`
}
function home(){
  const now=new Date(), offset=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)-db.day
  const pick=t=>{
    const list=db.recipes.filter(r=>r.type===t)
    const cover=Math.max(0,list.findIndex(r=>r.image===photos[t==='kitchen'?0:1]))
    const r=list[(cover+offset%list.length+list.length)%list.length]
    return r?card(r):btn('new',icon('plus')+(t==='bar'?'添加鸡尾酒':'添加菜谱'),t,'empty')
  }
  return `<div class="line"><h2>${icon('shine')}今日推荐</h2><time>${now.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'})}</time></div>
  <div class="cards">${pick('kitchen')}${pick('bar')}</div>
  <div class="quick">${['kitchen','bar','shopping'].map(k=>btn(k,icon(k)+pages[k]+icon('right'))).join('')}</div>
  <h2>最近添加</h2><div class="list">${db.recipes.slice(0,4).map(row).join('')||'<p>还没有配方</p>'}</div>`
}
function recipeView(r){
  const info=r.type==='bar'?[['基酒',r.base],['酒杯',r.glass],['技法',r.method],['风味',r.flavor]]:[['厨具',r.tools]]
  return `<div class="line">${btn('back',icon('back')+pages[page])}<div>${heart(r)}${ib('edit','edit','编辑',r.id)}${ib('remove','trash','删除',r.id)}</div></div>
    ${r.image?photo(r):''}<h1>${esc(r.name)}</h1><div class="meta">${meta(r)}${rating(r)}</div>
    ${info.filter(x=>x[1]).map(([k,v])=>'<p>'+k+'　'+esc(v)+'</p>').join('')}
    <h2>所需食材</h2><div class="list">${r.items.map(i=>`<div class="line item"><span>${esc(nameOf(i.ingredient_id))}${db.pantry.includes(i.ingredient_id)?'':' <em>缺少</em>'}</span><b>${i.amount} ${esc(i.unit)}</b></div>`).join('')}</div>
    ${btn('extract',icon('shopping')+'将缺少的食材加入采购清单',r.id,'wide')}
    <h2>制作步骤</h2><ol>${r.steps.split('\n').filter(s=>s.trim()).map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
    <h2>制作心得</h2><p>${esc(r.notes)||'暂无心得'}</p>`
}
function render(){
  $('nav').innerHTML=Object.keys(pages).map(k=>btn(k,icon(k)+k[0].toUpperCase()+k.slice(1),'',k===page?'active':'')).join('')
  main.className=detail?'detail':''
  if(detail){main.innerHTML=recipeView(get(db.recipes,detail));return}
  if(page==='home'){main.innerHTML=home();return}
  const head=`<div class="line"><h1>${pages[page]}</h1>${btn('new',icon('plus')+'添加',page,'primary')}</div>`
  let rows,extra=''
  if(page==='pantry'){
    rows=db.pantry.map(id=>{
      const x=get(db.ingredients,id)
      return `<div class="line item"><section><b>${esc(x.name)}</b><div class="meta">${esc(x.category)}</div></section>${ib('edit','edit','编辑',id)}${ib('remove','trash','删除',id)}</div>`
    })
  }else if(page==='shopping'){
    extra=btn('choose','从菜谱和酒单添加','','wide')
    rows=db.shopping.map(x=>`<div class="line item"><label class="check"><input type="checkbox" data-id="${x.id}" ${x.done?'checked':''}><span>${esc(x.name)}</span></label>${ib('edit','edit','编辑',x.id)}${ib('remove','trash','删除',x.id)}</div>`)
    if(db.shopping.some(x=>x.done))rows.push(btn('clear','清空已完成项目','','wide danger'))
  }else rows=db.recipes.filter(r=>r.type===page).map(row)
  main.innerHTML=head+extra+'<div class="list">'+(rows.join('')||'<p>暂无记录</p>')+'</div>'
}
function go(p,id=''){
  page=p
  detail=id
  render()
  window.scrollTo(0,0)
}
const field=(title,k,v='',attrs='')=>`<label>${title}<input name="${k}" value="${esc(v)}" ${attrs}></label>`
const area=(title,k,v='',attrs='')=>`<label>${title}<textarea name="${k}" ${attrs}>${esc(v)}</textarea></label>`
function itemRow(i){
  return `<div class="material"><input required aria-label="食材" list="names" placeholder="选择或输入" name="material" value="${i?esc(nameOf(i.ingredient_id)):''}"><input required type="number" min="0" step="any" inputmode="decimal" name="amount" aria-label="用量" placeholder="用量" value="${i?.amount??''}"><input required name="unit" aria-label="单位" placeholder="单位" value="${esc(i?.unit)}">${ib('minus','close','移除食材')}</div>`
}
function editor(type,id){
  const x=get(type==='pantry'?db.ingredients:type==='shopping'?db.shopping:db.recipes,id)||{}
  const bar=type==='bar', recipe=bar||type==='kitchen'
  const names='<datalist id="names">'+db.ingredients.map(i=>'<option value="'+esc(i.name)+'"></option>').join('')+'</datalist>'
  let html=(type==='pantry'?'':names)+field(recipe?bar?'酒名':'菜谱名称':'食材名称','name',x.name,'required'+(type==='shopping'?' list="names"':' autocomplete="off"'))
  if(type==='pantry'){
    const categories=['鲜肉类','调味肉类','蔬菜类','水果类','调味品类','主食类','酒类','饮料类','其他']
    if(x.category&&!categories.includes(x.category))categories.push(x.category)
    html+='<label>分类<select required name="category"><option value="" disabled selected>请选择分类</option>'+
      categories.map(c=>`<option ${c===x.category?'selected':''} value="${esc(c)}">${esc(c)}</option>`).join('')+'</select></label>'
  }else if(recipe){
    html+='<label>成品图片（可选）<input type="file" name="image" accept="image/*"></label>'+(x.image?'<label class="check"><input type="checkbox" name="removeImage">移除原图</label>':'')
    html+=bar?field('基酒','base',x.base)+field('酒杯','glass',x.glass)+field('调酒技法','method',x.method)+field('风味','flavor',x.flavor):field('预计时间（分钟）','time',x.time,'type="number" min="0"')+field('厨具','tools',x.tools)
    html+='<label>食材 · 用量 · 单位</label><div id="materials">'+(x.items||[null]).map(itemRow).join('')+'</div>'+btn('more',icon('plus')+'添加食材','','wide')
    html+=area('制作步骤（每行一步）','steps',x.steps,'required')+field('个人评分（0–5，0 表示未评）','rating',x.rating,'type="number" min="0" max="5" step="any"')+area('制作心得','notes',x.notes)
  }
  openForm((id?'编辑':'新增')+({kitchen:'菜谱',bar:'鸡尾酒',shopping:'采购项目',pantry:'食材'})[type],html)
  $('form').onsubmit=async e=>{
    e.preventDefault()
    const form=e.target, f=new FormData(form), val=k=>String(f.get(k)||'').trim()
    const next=structuredClone(db), name=val('name')
    if(!name)return note('请输入名称')
    try{
      if(recipe){
        if(!val('steps'))return note('请填写制作步骤')
        const items=[...form.querySelectorAll('.material')].map(row=>{
          const [n,a,u]=[...row.querySelectorAll('input')].map(el=>el.value.trim())
          if(!n||!u||!(Number(a)>0))throw Error('请填写食材、正数用量和单位')
          return {ingredient_id:ingredient(next,n),amount:Number(a),unit:u}
        })
        const r={id:id||uid(),type,name,items,favorite:x.favorite||false,steps:val('steps'),notes:val('notes'),rating:Number(val('rating')),image:f.has('removeImage')?'':x.image||''}
        for(const k of bar?['base','glass','flavor','method']:['time','tools'])r[k]=val(k)
        if(f.get('image').size){
          form.querySelector('.primary').disabled=true
          r.image=await resize(f.get('image'))
          if(!modal.open||form!==$('form'))return
        }
        if(id)Object.assign(get(next.recipes,id),r)
        else next.recipes.unshift(r)
      }else if(type==='pantry'){
        const existing=findName(next.ingredients,name)
        if(existing&&existing.id!==id&&(id||next.pantry.includes(existing.id)))return note('已有同名食材，请选择其他名称')
        if(!val('category'))return note('请选择分类')
        const ref=id||existing?.id||ingredient(next,name)
        Object.assign(get(next.ingredients,ref),{name,category:val('category')})
        if(!id)next.pantry.unshift(ref)
      }else{
        const existing=findName(next.shopping,name)
        if(existing&&existing.id!==id)return note('清单中已有该食材')
        if(id)get(next.shopping,id).name=name
        else next.shopping.unshift({id:uid(),name,done:false})
      }
      save(next)
      modal.close()
      if(recipe&&!id)go(type)
      else render()
    }catch(err){note(err.message)}
    finally{form.querySelector('.primary').disabled=false}
  }
}
async function resize(file){
  try{
    const img=await createImageBitmap(file)
    const canvas=document.createElement('canvas'), ratio=Math.min(1,900/Math.max(img.width,img.height))
    canvas.width=Math.max(1,Math.round(img.width*ratio))
    canvas.height=Math.max(1,Math.round(img.height*ratio))
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
    img.close()
    return canvas.toDataURL('image/jpeg',.77)
  }catch{throw Error('无法读取图片，请换一张常规照片')}
}
function collect(ids){
  const next=structuredClone(db)
  let count=0
  for(const r of db.recipes.filter(r=>ids.includes(r.id))){
    for(const {ingredient_id:id} of r.items){
      const name=nameOf(id)
      if(db.pantry.includes(id)||findName(next.shopping,name))continue
      next.shopping.push({id:uid(),name,done:false})
      count++
    }
  }
  save(next)
  modal.close()
  render()
  note(count?'已加入 '+count+' 项食材':'没有新的缺少食材')
}
function backup(){
  openForm('数据管理','<p>数据仅保存在当前浏览器中。清理浏览数据或换设备前，请先导出备份。</p>'+btn('export','导出 JSON 备份','','primary wide')+'<label>从 JSON 恢复<input type="file" accept=".json,application/json" required></label>','导入并恢复')
  $('form').onsubmit=async e=>{
    e.preventDefault()
    const form=e.target
    try{
      const next=validate(JSON.parse(await form.querySelector('input').files[0].text()))
      if(!modal.open||form!==$('form'))return
      const before=next.recipes.length
      addCookbook(next)
      const added=next.recipes.length-before
      if(!confirm('恢复 '+next.pantry.length+' 种食材、'+before+' 份配方和 '+next.shopping.length+' 项采购记录？'+(added?'另补充 '+added+' 份内置配方。':'')+'当前数据将被覆盖。'))return
      save(next)
      $('[data-a="home"]').disabled=false
      modal.close()
      go('home')
      note('已恢复备份')
    }catch(error){note(error.message.startsWith('保存失败')?error.message:'文件无效，请选择完整的 Mise & Mix 1.0 备份')}
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]')
  if(!b)return
  const {a,id}=b.dataset
  if(Object.hasOwn(pages,a))return go(a)
  const next=structuredClone(db)
  try{
    switch(a){
      case 'close':return modal.close()
      case 'back':return go(page)
      case 'detail':return go(page,id)
      case 'new':return editor(id,'')
      case 'edit':return editor(detail?get(db.recipes,id).type:page,id)
      case 'more':$('#materials').insertAdjacentHTML('beforeend',itemRow());return
      case 'minus':
        if($('#materials').children.length===1)return note('至少保留一项食材')
        if(confirm('移除此行食材？'))b.closest('.material').remove()
        return
      case 'favorite':{
        const r=get(next.recipes,id)
        r.favorite=!r.favorite
        break
      }
      case 'remove':
        if(!confirm(page==='pantry'?'从现有食材中删除？配方引用将保留。':'确认删除这条记录？'))return
        if(page==='pantry')next.pantry=next.pantry.filter(x=>x!==id)
        else if(page==='shopping')next.shopping=next.shopping.filter(x=>x.id!==id)
        else next.recipes=next.recipes.filter(x=>x.id!==id)
        break
      case 'clear':
        if(!confirm('清空所有已购买项目？'))return
        next.shopping=next.shopping.filter(x=>!x.done)
        break
      case 'extract':return collect([id])
      case 'choose':
        if(!db.recipes.length)return note('请先添加菜谱或鸡尾酒')
        openForm('选择菜谱和酒单',db.recipes.map(r=>`<label class="check"><input type="checkbox" name="pick" value="${r.id}">${icon(r.type)}${esc(r.name)}</label>`).join(''),'添加缺少的食材')
        $('form').onsubmit=e=>{
          e.preventDefault()
          const ids=new FormData(e.target).getAll('pick')
          if(!ids.length)return note('请选择至少一份配方')
          try{collect(ids)}catch(error){note(error.message)}
        }
        return
      case 'backup':return backup()
      case 'export':{
        const link=document.createElement('a')
        link.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}))
        link.download='Mise-Mix-'+new Date().toISOString().slice(0,10)+'.json'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
        return
      }
      default:return
    }
    save(next)
    if(a==='remove'&&detail)go(page)
    else render()
  }catch(error){note(error.message)}
})
main.onchange=e=>{
  if(!e.target.matches('input[data-id]'))return
  const next=structuredClone(db)
  get(next.shopping,e.target.dataset.id).done=e.target.checked
  try{save(next)}catch(error){note(error.message)}
  render()
}
$('[data-a="backup"]').innerHTML=icon('settings')
try{
  const raw=localStorage.getItem(key)
  db=raw===null?example():validate(JSON.parse(raw))
  if(!db.cookbookVersion){
    const next=structuredClone(db)
    addCookbook(next)
    try{save(next)}catch(error){note(error.message)}
  }
  render()
}catch{
  main.textContent='无法读取本地数据。请检查浏览器存储权限，或从右上角恢复备份。'
  db={version:1,day:0,ingredients:[],pantry:[],shopping:[],recipes:[]}
  $('[data-a="home"]').disabled=true
}
if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{})

