// El identificador de envío de Web3Forms se usa en el navegador. No incluir credenciales privadas.
export function onRequest({request,env}){
 const {hostname,protocol}=new URL(request.url)
 const prueba=hostname==='preview-web.gastropop.pages.dev'
 const definitivo=['gastropop.com.ar','www.gastropop.com.ar'].includes(hostname)
 const habilitado=prueba||(definitivo&&env.CONTACTO_PRODUCCION==='activo')
 const id=env.WEB3FORMS_ACCESS_KEY?.trim()
 const activo=protocol==='https:'&&habilitado&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id||'')
 const leer=request.method==='GET'
 return Response.json(leer&&activo?{activo:true,id}:{activo:false},
  {status:leer?200:405,headers:{
   'Cache-Control':'no-store',
   'Allow':'GET',
   'X-Content-Type-Options':'nosniff',
   'X-Robots-Tag':'noindex, nofollow',
   'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"
  }})
}
