 const form=document.querySelector('form')
 const estado=form.querySelector('[role=status]'), boton=form.querySelector('button')
 for(const chip of document.querySelectorAll('[data-servicio]')){
  chip.addEventListener('click',()=>{
   form.querySelector('select').value=chip.dataset.servicio
   requestAnimationFrame(()=>form.querySelector('input').focus({preventScroll:true}))
  })
 }
 boton.disabled=true
 let identificador
 if(location.protocol==='https:'){
  fetch('/api/contacto').then(r=>r.json()).then(data=>{
   if(data.activo===true && data.id){
    identificador=data.id; boton.disabled=false
    boton.textContent='Enviar consulta'
    estado.textContent='* Campos obligatorios. Web3Forms procesa y envía tu consulta a Gastropop.'
   } else throw Error()
  }).catch(()=>{estado.textContent='Envío no disponible en esta dirección.'})
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(!identificador){
   estado.textContent='Datos validados. El envío todavía no está habilitado en este prototipo.'
   return
  }
  boton.disabled=true
  estado.textContent='Enviando…'
  try{
   const fields=new FormData(form)
   const payload={
    access_key:identificador,
    name:fields.get('Nombre y apellido'),
    email:fields.get('Correo electrónico'),
    subject:'Nueva consulta desde Gastropop',
    message:[...fields].map(([k,v])=>k+': '+(v.trim()||'—')).join('\n')
   }
   const res=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload)})
   if(!res.ok||(await res.json()).success!==true)throw Error()
   form.reset()
   estado.textContent='¡Gracias! Recibimos tu consulta.'
  }catch{estado.textContent='No pudimos confirmar el envío. Probá de nuevo más tarde.'}
  finally{boton.disabled=false}
 }
