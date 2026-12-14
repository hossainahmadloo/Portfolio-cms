import { signIn } from "./actions";
export default async function LoginPage({ searchParams }: { searchParams: Promise<{error?:string}> }) {
 const {error}=await searchParams;
 return <main className="login-wrap"><form action={signIn} className="login-card"><p className="eyebrow">PORTFOLIO CMS</p><h1>ورود مدیر</h1><p className="muted">با حساب مدیر Supabase وارد شوید.</p>{error&&<div className="notice error">ایمیل یا رمز عبور صحیح نیست.</div>}<div className="field"><label>ایمیل</label><input name="email" type="email" required autoComplete="username"/></div><div className="field"><label>رمز عبور</label><input name="password" type="password" required autoComplete="current-password"/></div><button className="btn primary" style={{width:"100%"}}>ورود</button></form></main>;
}
