function vigentes(datos, ahora=Date.now()){
 return datos.filter(e=>e.publicado===true && Date.parse(e.fin)>ahora &&
 Date.parse(e.inicio)<Date.parse(e.fin) && (e.estado==='agotado' ||
 (e.estado==='disponible' && /^https:\/\/(forms\.gle\/|docs\.google\.com\/forms\/)\S+/.test(e.url))))
 .sort((a,b)=>Date.parse(a.inicio)-Date.parse(b.inicio))
}
if(typeof module!=='undefined') module.exports=vigentes
else {
 // Solo se mide el alias de pruebas. La confirmación usa una señal de un solo uso por pestaña.
 const enPreview=location.origin==='https://preview-web.gastropop.pages.dev'
 const confirmacion=document.querySelector('#confirmacion')
 const marca='gastropop:envio'
 let medir=true
 if(confirmacion){
  medir=false
  try{
   medir=sessionStorage.getItem(marca)==='ok'
   sessionStorage.removeItem(marca)
  }catch{}
  if(!medir){
   confirmacion.querySelector('h1').textContent='¿Querés hacer una consulta?'
   confirmacion.querySelector('p').textContent='En el inicio encontrás el formulario para escribirnos.'
  }
 }
 if(enPreview&&medir&&navigator.globalPrivacyControl!==true&&navigator.doNotTrack!=='1'){
  const beacon=document.createElement('script')
  beacon.type='module'
  beacon.src='https://static.cloudflareinsights.com/beacon.min.js'
  beacon.dataset.cfBeacon=JSON.stringify({token:'0a6c29d9bd0548eeb6a317262860cf63'})
  document.head.append(beacon)
 }
 const lista=document.querySelector('#fechas')
 if(lista){
  const anteriores={homesection:'#contenido',agendasection:'#agenda',experienciasection:'.formatos',holasection:'#nosotros',contactsection:'#contacto',eventos:'#agenda',corporativos:'.split.amarillo'}
  function enlaceAnterior(){
   const clave=location.hash.slice(1)
   if(clave==='blog')return location.replace(document.querySelector('header a[href*="universo/"]').href)
   if(Object.hasOwn(anteriores,clave))document.querySelector(anteriores[clave])?.scrollIntoView()
  }
  window.addEventListener('hashchange',enlaceAnterior)
  window.addEventListener('load',enlaceAnterior)
  const datos=JSON.parse(document.querySelector('#datos').textContent)
  let anterioresActivos=''
  function actualizar(){
   const ids=vigentes(datos).map(e=>e.id)
   const activos=JSON.stringify(ids)
   if(datos.length&&activos!==anterioresActivos){
    const script=document.querySelector('script[type="application/ld+json"]')
    if(script){
     const grafo=JSON.parse(script.textContent)
     const pagina=grafo['@graph'].find(x=>x['@type']==='WebPage')
     if(pagina?.mentions){
      pagina.mentions=pagina.mentions.filter(x=>ids.includes(x.url.split('#')[1]))
      if(!pagina.mentions.length)delete pagina.mentions
      script.textContent=JSON.stringify(grafo)
     }
    }
    anterioresActivos=activos
   }
   for(const item of lista.children) item.hidden=!ids.includes(item.id)
   document.querySelector('#vacio').hidden=!!ids.length
  }
  actualizar()
  setInterval(actualizar,1000)
  document.addEventListener('visibilitychange',actualizar)
 }
 const menu=document.querySelector('header button'), nav=document.querySelector('header nav')
 function abrir(valor){
  menu.setAttribute('aria-expanded',valor)
  nav.classList.toggle('abierto',valor)
 }
 menu.onclick=()=>abrir(!nav.classList.contains('abierto'))
 nav.onclick=()=>abrir(false)
 document.addEventListener('click',e=>{if(!e.target.closest('header'))abrir(false)})
 document.querySelector('header').addEventListener('focusout',e=>{
  if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))abrir(false)
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('abierto')){abrir(false);menu.focus()}})
 const form=document.querySelector('form')
 if(form) iniciarContacto(form)
 function iniciarContacto(form){
 const estado=form.querySelector('[role=status]'), boton=form.querySelector('button')
 for(const chip of document.querySelectorAll('[data-servicio]')){
  chip.addEventListener('click',()=>{
   form.querySelector('select').value=chip.dataset.servicio
   requestAnimationFrame(()=>form.querySelector('textarea').focus({preventScroll:true}))
  })
 }
 boton.disabled=location.protocol==="https:"
 let identificador,enviando=false
 if(location.protocol==='https:'){
  estado.textContent='Comprobando disponibilidad del formulario…'
  fetch('/api/contacto',{signal:AbortSignal.timeout(10000)}).then(r=>r.json()).then(data=>{
   if(data.activo===true && data.id){
    identificador=data.id; boton.disabled=false
    boton.textContent='Enviar consulta'
    estado.textContent='* Campos obligatorios.'
   } else throw Error()
  }).catch(()=>{estado.textContent='El envío no está disponible. Intentá de nuevo más tarde.'})
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(enviando||!form.reportValidity())return
  if(form.elements.botcheck.checked)return
  if(!form.elements.Mensaje.value.trim()){
   estado.textContent='Escribí un mensaje para enviar tu consulta.'
   form.elements.Mensaje.focus()
   return
  }
  if(!identificador){
   estado.textContent='Datos validados. El envío todavía no está habilitado en este prototipo.'
   return
  }
  enviando=true
  boton.disabled=true
  estado.textContent='Enviando…'
  try{
   const fields=new FormData(form)
   fields.delete('botcheck')
   const payload={
    access_key:identificador,
    email:fields.get('Correo electrónico'),
    subject:'Nueva consulta desde Gastropop',
    message:[...fields].filter(([,v])=>v.trim()).map(([k,v])=>k+': '+v.trim()).join('\n')
   }
   const datos=new FormData()
   for(const [nombre,valor] of Object.entries(payload))datos.set(nombre,valor)
   const res=await fetch('https://api.web3forms.com/submit',{signal:AbortSignal.timeout(18000),method:'POST',headers:{Accept:'application/json'},body:datos})
   if(!res.ok||(await res.json()).success!==true)throw Error()
   form.reset()
   estado.textContent='¡Gracias! Tu consulta se envió.'
   if(enPreview||['https://gastropop.com.ar','https://www.gastropop.com.ar'].includes(location.origin)){
    try{
     sessionStorage.setItem(marca,'ok')
     location.assign('/consulta-recibida/')
    }catch{} // Si el navegador impide guardar la señal, se mantiene la confirmación en línea.
   }
  }catch{estado.textContent='No pudimos confirmar el envío. Probá de nuevo más tarde.'}
  finally{enviando=false;boton.disabled=false}
 }
 }
}

if(typeof document!=='undefined'){
 const socios=document.querySelector('.socios')
 if(socios) iniciarCarrusel(socios)
}
function iniciarCarrusel(socios){
 const cinta=socios.querySelector('.cinta'), lista=cinta.querySelector('ul')
 const [anterior,siguiente]=socios.querySelectorAll('button')
 const reducir=matchMedia('(prefers-reduced-motion: reduce)')
 let activo=!reducir.matches, visible=false, encima=false, frame, ultimo, resto=0
 const ancho=()=>lista.offsetWidth
 const paso=()=>lista.firstElementChild.offsetWidth
 if(ancho()<=cinta.clientWidth)return
 for(const lado of ['before','after']){
  const copia=lista.cloneNode(true)
  copia.setAttribute('aria-hidden','true')
  lista[lado](copia)
 }
 cinta.scrollLeft=ancho()
 anterior.hidden=siguiente.hidden=false
 function normalizar(){
  const w=ancho(), x=cinta.scrollLeft
  if(w && (x<w/2||x>=w*1.5))cinta.scrollLeft=x<w/2?x+w:x-w
 }
 cinta.addEventListener('scroll',normalizar,{passive:true})
 function avanzar(t){
  const dx=resto+Math.min(64,t-(ultimo??t))*.038
  ultimo=t
  resto=dx%1
  if(dx>=1)cinta.scrollLeft+=Math.floor(dx)
  frame=requestAnimationFrame(avanzar)
 }
 function actualizar(){
  cancelAnimationFrame(frame)
  ultimo=null
  if(activo&&visible&&!encima&&!document.hidden)frame=requestAnimationFrame(avanzar)
 }
 function reproducir(valor){
  activo=valor
  actualizar()
 }
 function mover(sentido){
  reproducir(false)
  cinta.scrollLeft+=sentido*paso()
 }
 socios.onfocusin=()=>reproducir(false)
 socios.onfocusout=e=>{if(!socios.contains(e.relatedTarget))reproducir(!reducir.matches)}
 anterior.onclick=()=>mover(-1)
 siguiente.onclick=()=>mover(1)

 socios.onmouseenter=()=>{encima=true;actualizar()}
 socios.onmouseleave=()=>{encima=false;actualizar()}
 cinta.onpointerdown=()=>reproducir(false)
 cinta.addEventListener('wheel',e=>{if(e.deltaX)reproducir(false)},{passive:true})
 socios.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();mover(e.key==='ArrowLeft'?-1:1)}
 })
 reducir.onchange=()=>reproducir(!reducir.matches)
 document.addEventListener('visibilitychange',actualizar)
 new IntersectionObserver(([entrada])=>{visible=entrada.isIntersecting;actualizar()}).observe(cinta)
 reproducir(activo)
}
