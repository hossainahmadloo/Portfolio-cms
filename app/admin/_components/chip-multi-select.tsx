"use client";
import {useMemo,useState} from "react";
type Option={id:string;name:string;taxonomy_type:string};
export default function ChipMultiSelect({name,options,defaultValue=[]}:{name:string;options:Option[];defaultValue?:string[]}){
 const [selected,setSelected]=useState<string[]>(defaultValue);const [query,setQuery]=useState("");
 const selectedOptions=useMemo(()=>options.filter(o=>selected.includes(o.id)),[options,selected]);
 const available=useMemo(()=>options.filter(o=>!selected.includes(o.id)&&(!query||o.name.toLocaleLowerCase("fa").includes(query.toLocaleLowerCase("fa")))),[options,selected,query]);
 function toggle(id:string){setSelected(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);}
 return <div className="chip-multi-select">
  {selected.map(id=><input key={id} type="hidden" name={name} value={id}/>)}
  <div className="selected-chips">{selectedOptions.map(option=><span className="selection-chip" key={option.id}>{option.name}<button type="button" aria-label={"حذف "+option.name} onClick={()=>toggle(option.id)}>×</button></span>)}{selectedOptions.length===0&&<span className="muted">هنوز موردی انتخاب نشده است.</span>}</div>
  <input className="chip-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجو و افزودن گزینه..." aria-label="جست‌وجوی گزینه‌ها"/>
  <div className="chip-options" role="group" aria-label="گزینه‌های قابل انتخاب">{available.length?available.map(option=><button type="button" className="chip-option" key={option.id} onClick={()=>toggle(option.id)}>{option.name}<small>{option.taxonomy_type==="CATEGORY"?"دسته‌بندی":"برچسب"}</small><span>+</span></button>):<span className="muted chip-empty">مورد دیگری پیدا نشد.</span>}</div>
 </div>;
}
