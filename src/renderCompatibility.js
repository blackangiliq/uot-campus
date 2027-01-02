// Prefer a single low-cost WebGL2 context on phones. Some Android webviews
// reject multisampling or the high-performance GPU preference.
export function contextProfiles(mobile,compat=false){
  const base={alpha:false,depth:true,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:false}
  const normal={...base,antialias:!mobile&&!compat,powerPreference:mobile||compat?'default':'high-performance'}
  return [normal,{...base,antialias:false,powerPreference:'low-power'},{...base,antialias:false,powerPreference:'default'}].filter((x,i,a)=>a.findIndex(y=>y.antialias===x.antialias&&y.powerPreference===x.powerPreference)===i)
}
export function openGraphicsContext(canvas,mobile,compat=false){
  for(const attributes of contextProfiles(mobile,compat)){
    try{const context=canvas.getContext('webgl2',attributes);if(context&&!context.isContextLost())return {context,attributes}}catch{}
  }
  return null
}
export function compatibilityURL(href,enabled){
  const url=new URL(href);if(enabled)url.searchParams.set('compat','1');else url.searchParams.delete('compat')
  return url.href
}
export function recoveryMessage(stage,noContext=false){
  if(noContext)return 'المتصفح الحالي لم يوفّر WebGL 2. افتح الرابط مباشرة في Chrome أو حدّث المتصفح، ويمكنك مؤقتاً فتح الخريطة الخفيفة.'
  if(stage==='context-lost')return 'توقف محرك الرسوم أثناء التشغيل، وقد يكون السبب ضغط ذاكرة الرسوميات. جرّب وضع التوافق الأخف.'
  return 'تعذّر تجهيز اللعبة في هذه المرحلة. جرّب وضع التوافق الأخف، وإذا استمرت المشكلة أرسل رمز التشخيص أدناه.'
}
