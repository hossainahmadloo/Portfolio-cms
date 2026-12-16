"use client";

import { useRef, useState, type FormEvent } from "react";
import ContextualMediaUploader from "./contextual-media-uploader";

type Props = {
  contentId: string;
  section: {
    id?: string;
    section_key: string;
    section_type: string;
    title: string | null;
    sort_order: number;
    is_visible: boolean;
    is_required: boolean;
    content_data: Record<string, unknown> | null;
  };
  saveAction: (formData: FormData) => void;
  removeAction?: (formData: FormData) => void;
  legacyBlocks?: Array<{id:string;block_type:string;block_data:Record<string,unknown>|null;sort_order:number}>;
};

function escapeHtml(value:string){return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function legacyBlockHtml(block:{block_type:string;block_data:Record<string,unknown>|null}){
  const data=block.block_data??{};
  const value=typeof data.text==="string"?escapeHtml(data.text):"";
  switch(block.block_type){
    case "HEADING": return value?`<h2>${value}</h2>`:"";
    case "QUOTE": return value?`<blockquote>${value}</blockquote>`:"";
    case "BULLET_LIST":
    case "NUMBERED_LIST": {
      const items=Array.isArray(data.items)?data.items.filter((x):x is string=>typeof x==="string"):[];
      const tag=block.block_type==="NUMBERED_LIST"?"ol":"ul";
      return items.length?`<${tag}>${items.map(x=>`<li>${escapeHtml(x)}</li>`).join("")}</${tag}>`:"";
    }
    case "CODE_BLOCK": return `<pre><code>${escapeHtml(typeof data.code==="string"?data.code:value)}</code></pre>`;
    case "LINK": {
      const url=typeof data.url==="string"?data.url:"";
      const label=escapeHtml(typeof data.label==="string"?data.label:value);
      if(!/^https?:\/\//i.test(url)&&!/^mailto:/i.test(url))return label?`<p>${label}</p>`:"";
      return `<p><a href="${escapeHtml(url)}">${label||escapeHtml(url)}</a></p>`;
    }
    case "DIVIDER": return "<hr>";
    case "CALLOUT": return value?`<blockquote>${value}</blockquote>`:"";
    case "PARAGRAPH":
    default: return value?`<p>${value}</p>`:"";
  }
}
function initialEditorHtml(section:Props["section"],blocks:NonNullable<Props["legacyBlocks"]>){
  if(typeof section.content_data?.html==="string")return section.content_data.html;
  const legacyText=typeof section.content_data?.text==="string"?`<p>${escapeHtml(section.content_data.text).replace(/\n/g,"<br>")}</p>`:"";
  return [legacyText,...blocks.slice().sort((a,b)=>a.sort_order-b.sort_order).filter(b=>!["IMAGE","IMAGE_CAPTION","VIDEO_EMBED"].includes(b.block_type)).map(legacyBlockHtml)].filter(Boolean).join("");
}

const tools = [
  {label:"B", title:"پررنگ", command:"bold"},
  {label:"I", title:"ایتالیک", command:"italic"},
  {label:"U", title:"زیرخط", command:"underline"},
  {label:"نشان", title:"هایلایت", command:"hiliteColor", value:"#fff1a8"},
  {label:"کد", title:"کد درون‌خطی", command:"formatCode"},
  {label:"نقل‌قول", title:"تبدیل به نقل‌قول", command:"formatBlock", value:"blockquote"},
];

export default function SectionRichEditor({contentId,section,saveAction,removeAction,legacyBlocks=[]}:Props){
  const editorRef=useRef<HTMLDivElement>(null);
  const formRef=useRef<HTMLFormElement>(null);
  const [mode,setMode]=useState<"write"|"preview">("write");
  const [savedHtml]=useState(initialEditorHtml(section,legacyBlocks));
  const [menuOpen,setMenuOpen]=useState(false);

  function run(command:string,value?:string){
    editorRef.current?.focus();
    if(command==="formatCode"){document.execCommand("insertHTML",false,"<code>"+(window.getSelection()?.toString()??"متن")+"</code>");return;}
    document.execCommand(command,false,value);
  }
  function insertBlock(type:string){
    editorRef.current?.focus();
    const html:Record<string,string>={
      paragraph:"<p><br></p>",heading:"<h2>عنوان جدید</h2><p><br></p>",
      subheading:"<h3>زیرعنوان جدید</h3><p><br></p>",
      quote:"<blockquote>متن نقل‌قول</blockquote><p><br></p>",
      bullet:"<ul><li>مورد جدید</li></ul><p><br></p>",
      numbered:"<ol><li>مورد جدید</li></ol><p><br></p>",
      divider:"<hr><p><br></p>"
    };
    document.execCommand("insertHTML",false,html[type]??"<p><br></p>");
    setMenuOpen(false);
  }
  function addLink(){
    const url=window.prompt("آدرس لینک را وارد کن");
    if(!url)return;
    run("createLink",url);
  }
  function submit(event:FormEvent<HTMLFormElement>){
    const html=editorRef.current?.innerHTML??"";
    const text=editorRef.current?.innerText??"";
    const hidden=formRef.current?.querySelector<HTMLInputElement>('input[name="content_json"]');
    if(hidden)hidden.value=JSON.stringify({html,text});
  }
  return <div className="rich-section-editor">
    <form ref={formRef} action={saveAction} onSubmit={submit}>
      <input type="hidden" name="content_id" value={contentId}/>
      <input type="hidden" name="section_id" value={section.id??""}/>
      <input type="hidden" name="section_key" value={section.section_key}/>
      <input type="hidden" name="section_type" value={section.section_type}/>
      <input type="hidden" name="content_json" value="{}"/>
      <div className="rich-editor-heading">
        <div className="field"><label>عنوان سکشن</label><input name="title" defaultValue={section.title??""} placeholder="مثلاً: تعریف مسئله"/></div>
        <div className="rich-editor-meta">
          <label className="rich-visible"><input type="checkbox" name="is_visible" defaultChecked={section.is_visible}/> نمایش در سایت</label>
          <span className="muted">{section.is_required?"سکشن الزامی":"سکشن اختیاری"}</span>
          <label className="field-order">ترتیب <input name="sort_order" type="number" defaultValue={section.sort_order}/></label>
        </div>
      </div>
      <div className="rich-toolbar" role="toolbar" aria-label="ابزارهای ویرایش متن">
        {tools.map(tool=><button type="button" key={tool.command} title={tool.title} className="rich-tool" onMouseDown={e=>e.preventDefault()} onClick={()=>run(tool.command,tool.value)}>{tool.label}</button>)}
        <button type="button" className="rich-tool" onMouseDown={e=>e.preventDefault()} onClick={addLink}>لینک</button>
        <button type="button" className="rich-tool" onMouseDown={e=>e.preventDefault()} onClick={()=>run("removeFormat")}>پاک‌کردن قالب</button>
        <span className="rich-toolbar-spacer"/>
        <div className="rich-insert-wrap">
          <button type="button" className="rich-tool rich-insert rich-insert-icon" aria-label="افزودن بلوک محتوا" title="افزودن محتوا" onClick={()=>setMenuOpen(v=>!v)}>＋</button>
          {menuOpen&&<div className="rich-insert-menu">
            {([["paragraph","پاراگراف"],["heading","عنوان"],["subheading","زیرعنوان"],["quote","نقل‌قول"],["bullet","لیست نشانه‌دار"],["numbered","لیست شماره‌دار"],["divider","جداکننده"]] as const).map(([key,label])=><button type="button" key={key} onClick={()=>insertBlock(key)}>{label}</button>)}
          </div>}
        </div>
      </div>
      <div className="rich-editor-tabs"><button type="button" className={mode==="write"?"active":""} onClick={()=>setMode("write")}>نوشتن</button><button type="button" className={mode==="preview"?"active":""} onClick={()=>setMode("preview")}>نمایش متن</button></div>
      <div ref={editorRef} className={"rich-editable"+(mode==="preview"?" rich-preview":"")} contentEditable={mode==="write"} suppressContentEditableWarning role="textbox" aria-multiline="true" dir="auto" data-placeholder="از اینجا شروع به نوشتن کن..." dangerouslySetInnerHTML={{__html:savedHtml}}/>
      <div className="rich-editor-footer"><span>برای قالب‌بندی، متن را انتخاب کن یا از ابزارهای بالا استفاده کن.</span><button className="btn primary" type="submit">ذخیره سکشن</button></div>
    </form>
    {section.id && <div className="section-inline-media"><h3>افزودن رسانه به همین سکشن</h3><p className="muted">فایل‌ها مستقیماً بارگذاری می‌شوند؛ چند تصویر با هم به شکل اسلایدشو نمایش داده می‌شوند.</p><ContextualMediaUploader contentId={contentId} sectionId={section.id}/></div>}
    {legacyBlocks.some(block=>["IMAGE","IMAGE_CAPTION","VIDEO_EMBED"].includes(block.block_type))&&<details className="legacy-blocks"><summary>رسانه‌های بلوکی قدیمی ({legacyBlocks.filter(block=>["IMAGE","IMAGE_CAPTION","VIDEO_EMBED"].includes(block.block_type)).length})</summary><p className="muted">بلوک‌های متنی قدیمی در محیط نوشتن قابل ویرایش شده‌اند؛ رکوردهای اصلی تا زمان ذخیره نسخه جدید حذف نمی‌شوند. رسانه‌های قدیمی همچنان جداگانه حفظ می‌شوند.</p>{legacyBlocks.filter(block=>["IMAGE","IMAGE_CAPTION","VIDEO_EMBED"].includes(block.block_type)).sort((a,b)=>a.sort_order-b.sort_order).map(block=><div key={block.id} className="legacy-block-row"><b>{block.block_type}</b><span>{String(block.block_data?.text??"").slice(0,180)}</span></div>)}</details>}
    {removeAction&&!section.is_required&&<form action={removeAction} className="rich-remove-form"><input type="hidden" name="content_id" value={contentId}/><input type="hidden" name="section_id" value={section.id??""}/><button className="btn danger">حذف سکشن</button></form>}
  </div>;
}
