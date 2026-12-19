const ALLOWED_TAGS = new Set(["p","br","strong","b","em","i","u","mark","a","blockquote","h2","h3","ul","ol","li","code","pre","hr"]);

function escapeHtml(value:string){
  return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}

export function sanitizeRichHtml(input:string):string{
  return input.replace(/<[^>]*>|[^<]+|</g,(token)=>{
    if(token==="<")return "&lt;";
    if(!token.startsWith("<"))return token;
    const closing=token.match(/^<\s*\/\s*([a-z0-9]+)\s*>$/i);
    if(closing){const tag=closing[1].toLowerCase();return ALLOWED_TAGS.has(tag)?`</${tag}>`: "";}
    const opening=token.match(/^<\s*([a-z0-9]+)([^>]*)>$/i);
    if(!opening)return escapeHtml(token);
    const tag=opening[1].toLowerCase();
    if(!ALLOWED_TAGS.has(tag))return "";
    if(tag==="a"){
      const href=opening[2].match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
      if(href){try{const parsed=new URL(href,"https://portfolio.invalid");if(["http:","https:","mailto:"].includes(parsed.protocol))return `<a href="${escapeHtml(href)}" rel="noopener noreferrer">`;}catch{}}
      return "<a>";
    }
    return ["br","hr"].includes(tag)?`<${tag}>`:`<${tag}>`;
  });
}
