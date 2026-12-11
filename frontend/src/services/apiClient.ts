const BASE=(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
let refreshInFlight: Promise<boolean> | null = null;
async function refreshSession(): Promise<boolean> {
 const refresh = localStorage.getItem("refresh_token");
 if (!refresh) return false;
 const response = await fetch(`${BASE}/auth/refresh`, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({refresh_token:refresh}), signal:AbortSignal.timeout(15000)});
 if (!response.ok) {
  if (response.status === 401 || response.status === 403) {
   localStorage.removeItem("access_token"); localStorage.removeItem("refresh_token");
  }
  throw new ApiError(response.status, "Không thể làm mới phiên đăng nhập");
 }
 const tokens = await response.json() as TokenResponse;
 localStorage.setItem("access_token", tokens.access_token);
 localStorage.setItem("refresh_token", tokens.refresh_token);
 return true;
}
export class ApiError extends Error{status:number; constructor(status:number,message:string){super(message);this.status=status}}
export async function apiRequest<T>(path:string, options:RequestInit={}, retry=true):Promise<T>{
 const publicAuth = ["/auth/login", "/auth/register", "/auth/refresh"].includes(path);
 const headers=new Headers(options.headers);
 if(options.body && !(options.body instanceof FormData)) headers.set("Content-Type","application/json");
 const token=publicAuth ? null : localStorage.getItem("access_token"); if(token) headers.set("Authorization",`Bearer ${token}`);
 const response=await fetch(`${BASE}${path}`,{...options,headers,signal:options.signal ?? AbortSignal.timeout(15000)});
 if(response.status===401 && retry && !publicAuth && token){
  if(token !== localStorage.getItem("access_token")) return apiRequest<T>(path,options,false);
  refreshInFlight ??= refreshSession().finally(() => {refreshInFlight = null});
  if(await refreshInFlight) return apiRequest<T>(path,options,false);
 }
 if(!response.ok) {
  let message=`Yêu cầu API thất bại (${response.status})`;
  try { const body=await response.json(); message=typeof body.detail === "string" ? body.detail : body.title ?? message; } catch { /* response has no JSON body */ }
  throw new ApiError(response.status,message);
 }
 if(response.status===204)return undefined as T; return response.json() as Promise<T>;
}
export type TokenResponse={access_token:string;refresh_token:string}; export type Account={id:string;email:string;full_name?:string};
export const authApi={login:(email:string,password:string)=>apiRequest<TokenResponse>("/auth/login",{method:"POST",body:JSON.stringify({email,password})}),register:(email:string,password:string,full_name:string)=>apiRequest<Account>("/auth/register",{method:"POST",body:JSON.stringify({email,password,full_name})}),me:()=>apiRequest<Account>("/auth/me")};
