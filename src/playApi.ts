export type Flight = {id:string, kit:number, win:boolean|null, reward:number}
export type Pilot = {name:string, kit:number, coins:number, damage:number, wins:number, flight:Flight|null}
export type Result = {win:boolean, damage:number}
export type Failure = {message:string, field?:'name'|'password'}
type Credentials = {name:string,password:string}
export type RequestArgs =
  | ['state']
  | ['register'|'login', Credentials]
  | ['equip'|'launch',{kit:number}]
  | ['finish',Result & {id:string}]
  | ['abort',{id:string}]
  | ['repair'|'logout',Record<string,never>]

export async function playRequest([action,body]:RequestArgs):Promise<{pilot?:Pilot,error?:Failure}>{
  const csrf=document.cookie.match(/(?:^|; )csrftoken=([^;]+)/)?.[1] || ''
  const response=await fetch('/api/play/'+action,body ? {
    method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':csrf},
    body:JSON.stringify(body)
  }:{cache:'no-store'})
  if(response.status===403)return {error:{message:'セッションを確認できません。Cookieを有効にしてページを再読み込みしてください。'}}
  const data=await response.json()
  if(!response.ok)return {error:{message:data.error || '保存できませんでした。',field:data.field}}
  return {pilot:data.name ? data : undefined}
}
