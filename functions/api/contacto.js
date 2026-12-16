export function onRequest({request,env}){
 const permitido=new URL(request.url).hostname==='preview-contacto.gastropop.pages.dev'
 const id=env.WEB3FORMS_ACCESS_KEY?.trim()
 const activo=permitido && /^[a-f0-9-]{36}$/i.test(id||'')
 return Response.json(request.method==='GET'&&activo?{activo:true,id}:{activo:false,motivo:!permitido?'dominio':!id?'configuracion':'formato'},
  {status:request.method==='GET'?200:405,headers:{'Cache-Control':'no-store'}})
}
