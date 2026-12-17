"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRichHtml } from "@/lib/rich-text";
const schema=z.object({title:z.string().min(1).max(180),internal_name:z.string().min(1).max(180),slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),content_type:z.enum(["PROFILE","CASE_STUDY","PROJECT","AI_PRODUCT","ARTICLE","RESOURCE"]),publication_status:z.enum(["DRAFT","REVIEW","SCHEDULED","PUBLISHED","ARCHIVED"]),excerpt:z.string().optional(),description:z.string().optional(),seo_title:z.string().optional(),seo_description:z.string().optional(),scheduled_at:z.string().optional(),template_version_id:z.preprocess(v=>v===""?null:v,z.string().uuid().nullable().optional())});
async function requireAdmin(){const s=await createClient();const {data}=await s.auth.getClaims();const claims=data?.claims;if(!claims||claims.app_metadata?.role!=="admin")redirect("/login");return s;}
async function contentEditorPath(s:any,id:string){const {data}=await s.from("contents").select("content_type").eq("id",id).maybeSingle();return data?.content_type==="ARTICLE"?"/admin/articles/"+id:data?.content_type==="CASE_STUDY"?"/admin/case-studies/"+id:"/admin/"+id;}
export async function saveContent(form:FormData){
 const s=await requireAdmin();
 const parsed=schema.safeParse(Object.fromEntries(form.entries()));
 if(!parsed.success)redirect("/admin?error=validation");

 const v=parsed.data;
 const id=String(form.get("id")||"");
 const metadataPayload={
  content_type:v.content_type,
  internal_name:v.internal_name,
  title:v.title,
  slug:v.slug,
  excerpt:v.excerpt||null,
  description:v.description||null,
  seo_title:v.seo_title||null,
  seo_description:v.seo_description||null,
  ...(v.template_version_id!==undefined?{template_version_id:v.template_version_id||null}:{})
 };

 let contentId=id;
 if(id){
  // Save changes only the working copy. The database function records the
  // MANUAL_SAVE revision in the same transaction and cannot change lifecycle fields.
  const {error}=await s.rpc("save_content_metadata",{
   p_content_id:id,
   p_payload:metadataPayload,
   p_change_summary:"ذخیره از پنل مدیریت"
  });
  if(error)throw new Error("Failed to save content metadata and revision",{cause:error});
 }else{
  // Legacy create path: new content always starts as Draft, regardless of form values.
  const {data:created,error}=await s.from("contents").insert({
   ...metadataPayload,
   publication_status:"DRAFT",
   published_at:null,
   scheduled_at:null
  }).select("id").single();
  if(error||!created)throw new Error("Failed to create draft content",{cause:error});
  contentId=created.id;
  if(v.template_version_id){
   await seedTemplateSections(s,contentId,v.template_version_id);
  }
  await recordRevision(s,contentId,"MANUAL_SAVE","ایجاد پیش‌نویس از پنل مدیریت");
 }

 const editorPath=v.content_type==="ARTICLE"?"/admin/articles/"+contentId:
  v.content_type==="CASE_STUDY"?"/admin/case-studies/"+contentId:"/admin/"+contentId;
 revalidatePath("/admin");
 revalidatePath(editorPath);
 revalidatePath(v.content_type==="ARTICLE"?"/admin/articles":v.content_type==="CASE_STUDY"?"/admin/case-studies":"/admin");
 redirect(editorPath+"?saved=1");
}
const persianSlugMap:Record<string,string>={"ا":"a","آ":"a","ب":"b","پ":"p","ت":"t","ث":"s","ج":"j","چ":"ch","ح":"h","خ":"kh","د":"d","ذ":"z","ر":"r","ز":"z","ژ":"zh","س":"s","ش":"sh","ص":"s","ض":"z","ط":"t","ظ":"z","ع":"a","غ":"gh","ف":"f","ق":"gh","ک":"k","گ":"g","ل":"l","م":"m","ن":"n","و":"v","ه":"h","ی":"y","ئ":"y","ء":"","ؤ":"o","ة":"h"};
function makeSlug(title:string,id:string){const transliterated=Array.from(title.toLowerCase()).map(ch=>persianSlugMap[ch]??ch).join("");const base=transliterated.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90);return (base||"content")+"-"+id.slice(0,6);}
async function seedTemplateSections(s:any,contentId:string,templateVersionId:string){const {data:defs,error}=await s.from("template_section_definitions").select("*").eq("template_version_id",templateVersionId).order("default_order");if(error)throw error;if(defs?.length){const {error:insertError}=await s.from("content_sections").insert(defs.map((d:any)=>({content_id:contentId,section_key:d.section_key,section_type:d.section_type,title:d.default_title,sort_order:d.default_order,is_required:d.is_required,is_visible:d.default_visible,source_definition_id:d.id,content_data:{}})));if(insertError)throw insertError;}}
export async function createDraftFromStart(form:FormData){
 const s=await requireAdmin();const title=String(form.get("title")||"").trim();const description=String(form.get("description")||"").trim();const type=String(form.get("content_type")||"");
 if(!title||title.length>180||!description||description.length>600||!["ARTICLE","CASE_STUDY"].includes(type))redirect("/admin?error=validation");
 const id=randomUUID();const slug=makeSlug(title,id);let templateVersionId:string|null=null;
 if(type==="ARTICLE"){
  const {data:template}=await s.from("templates").select("id").eq("template_type","ARTICLE").maybeSingle();
  if(template){const {data:version}=await s.from("template_versions").select("id").eq("template_id",template.id).eq("is_active",true).maybeSingle();templateVersionId=version?.id??null;}
 }
 const {error}=await s.from("contents").insert({id,title,internal_name:title,slug,description,excerpt:description,content_type:type,publication_status:"DRAFT",template_version_id:templateVersionId});
 if(error)redirect("/admin?error=create");
 if(templateVersionId){try{await seedTemplateSections(s,id,templateVersionId);}catch{redirect("/admin?error=sections");}}
 await recordRevision(s,id,"MANUAL_SAVE","ایجاد پیش‌نویس");
 revalidatePath("/admin");revalidatePath(type==="ARTICLE"?"/admin/articles":"/admin/case-studies");
 if(type==="CASE_STUDY")redirect("/admin/case-studies/"+id+"/template");
 redirect("/admin/articles/"+id+"?saved=1");
}
export async function applyCaseStudyTemplate(form:FormData){
 const s=await requireAdmin();const contentId=String(form.get("content_id")||"");const templateVersionId=String(form.get("template_version_id")||"");
 const {data:content}=await s.from("contents").select("id,content_type").eq("id",contentId).eq("content_type","CASE_STUDY").is("deleted_at",null).maybeSingle();
 if(!content)redirect("/admin/case-studies?error=missing");
 const {data:version}=await s.from("template_versions").select("id,templates!inner(template_type)").eq("id",templateVersionId).eq("is_active",true).maybeSingle();
 const templateType=(version?.templates as any)?.template_type;
 if(!version||!["PRODUCT_DESIGN","AI_PRODUCT_DESIGN","PRODUCT_STRATEGY"].includes(templateType))redirect("/admin/case-studies/"+contentId+"/template?error=template");
 const {error:updateError}=await s.from("contents").update({template_version_id:templateVersionId}).eq("id",contentId);
 if(updateError)redirect("/admin/case-studies/"+contentId+"/template?error=save");
 try{await seedTemplateSections(s,contentId,templateVersionId);}catch{redirect("/admin/case-studies/"+contentId+"/template?error=sections");}
 await recordRevision(s,contentId,"MANUAL_SAVE","انتخاب تمپلیت کیس‌استادی");
 revalidatePath("/admin/case-studies");redirect("/admin/case-studies/"+contentId+"?saved=1");
}
export async function softDelete(form:FormData){const s=await requireAdmin();const id=String(form.get("id")||"");const {error}=await s.from("contents").update({deleted_at:new Date().toISOString()}).eq("id",id);if(error)redirect("/admin?error=delete");revalidatePath("/admin");redirect("/admin");}
export async function signOut(){const s=await createClient();await s.auth.signOut();redirect("/login");}

export async function saveSection(form:FormData){
 const s=await requireAdmin();
 const contentId=String(form.get("content_id")||"");const path=await contentEditorPath(s,contentId);
 const sectionId=String(form.get("section_id")||"");
 const sectionType=String(form.get("section_type")||"TEXT");
 let contentData:Record<string,unknown>={};
 try{contentData=JSON.parse(String(form.get("content_json")||"{}"));}catch{redirect(path+"?error=json");}
 if(typeof contentData.html==="string"){contentData.html=sanitizeRichHtml(contentData.html);contentData.text=typeof contentData.text==="string"?contentData.text:"";}if(sectionId){const {data:existing}=await s.from("content_sections").select("content_data").eq("id",sectionId).eq("content_id",contentId).maybeSingle();contentData={...((existing?.content_data??{}) as Record<string,unknown>),...contentData};}
 const payload={content_id:contentId,section_key:String(form.get("section_key")||"").trim()||("section-"+randomUUID()),section_type:sectionType,title:String(form.get("title")||""),content_data:contentData,sort_order:Number(form.get("sort_order")||0),is_visible:form.get("is_visible")==="on"};
 const result=sectionId?await s.from("content_sections").update(payload).eq("id",sectionId).select("id").single():await s.from("content_sections").insert(payload).select("id").single();
 if(result.error)redirect(path+"?error=section");
 await recordRevision(s,contentId,"MANUAL_SAVE","ویرایش سکشن");const {data:owner}=await s.from("contents").select("slug").eq("id",contentId).maybeSingle();revalidatePath(path);if(owner?.slug)revalidatePath("/content/"+owner.slug);redirect(path+"?newSection="+result.data.id+"&saved=1");
}
export async function removeSection(form:FormData){
 const s=await requireAdmin();const id=String(form.get("section_id")||"");const contentId=String(form.get("content_id")||"");const path=await contentEditorPath(s,contentId);
 const {data}=await s.from("content_sections").select("is_required").eq("id",id).single();
 if(data?.is_required)redirect(path+"?error=required");
 const {error}=await s.from("content_sections").delete().eq("id",id);
 if(error)redirect(path+"?error=section-delete");
 await recordRevision(s,contentId,"MANUAL_SAVE","حذف سکشن");revalidatePath(path);redirect(path);
}
export async function saveBlock(form:FormData){
 const s=await requireAdmin();const sectionId=String(form.get("section_id")||"");const contentId=String(form.get("content_id")||"");const path=await contentEditorPath(s,contentId);
 const type=String(form.get("block_type")||"PARAGRAPH");let blockData:Record<string,unknown>={text:String(form.get("text")||"")};try{const raw=String(form.get("block_json")||"");if(raw)blockData=JSON.parse(raw);}catch{redirect(path+"?error=block-json");}
 const {data:last}=await s.from("content_blocks").select("sort_order").eq("section_id",sectionId).order("sort_order",{ascending:false}).limit(1).maybeSingle();
 const {error}=await s.from("content_blocks").insert({section_id:sectionId,block_type:type,block_data:blockData,sort_order:Number(form.get("sort_order")||((last?.sort_order??0)+1))});
 if(error)redirect(path+"?error=block");
 await recordRevision(s,contentId,"MANUAL_SAVE","افزودن بلوک");revalidatePath(path);redirect(path+"?saved=1");
}

async function recordRevision(s:any,contentId:string,type:"MANUAL_SAVE"|"PUBLISH"|"RESTORE"|"ARCHIVE",summary:string,basedOn?:string){
 const {data,error}=await s.rpc("record_content_revision",{
  p_content_id:contentId,
  p_revision_type:type,
  p_change_summary:summary
 });
 if(error)throw new Error("Failed to record a complete content revision",{cause:error});
 if(!data)throw new Error("Revision recorder returned an empty result");
}
export async function removeBlock(form:FormData){
 const s=await requireAdmin();const id=String(form.get("block_id")||"");const contentId=String(form.get("content_id")||"");const path=await contentEditorPath(s,contentId);
 const {error}=await s.from("content_blocks").delete().eq("id",id);if(error)redirect(path+"?error=block-delete");
 await recordRevision(s,contentId,"MANUAL_SAVE","حذف بلوک");revalidatePath(path);redirect(path);
}
export async function restoreRevision(form:FormData){
 const s=await requireAdmin();
 const revisionId=String(form.get("revision_id")||"");
 const contentId=String(form.get("content_id")||"");
 const {data:revision,error}=await s
  .from("content_revisions")
  .select("*")
  .eq("id",revisionId)
  .eq("content_id",contentId)
  .maybeSingle();

 if(error||!revision)redirect("/admin/"+contentId+"/revisions?error=missing");
 if(revision.is_restorable!==true)redirect("/admin/"+contentId+"/revisions?error=legacy");
 // The legacy restore path deleted and recreated sections, lost media/taxonomy/relations,
 // and did not run atomically. Keep every restore blocked until the transactional RPC exists.
 redirect("/admin/"+contentId+"/revisions?error=restore-not-ready");
}
export async function attachMedia(form:FormData){
 const s=await requireAdmin();const contentId=String(form.get("content_id")||"");const mediaId=String(form.get("media_id")||"");const usage=String(form.get("usage_type")||"BODY");
 const {error}=await s.from("content_media").upsert({content_id:contentId,media_id:mediaId,usage_type:usage},{onConflict:"content_id,media_id,usage_type"});
 if(error)redirect("/admin/"+contentId+"?error=media");await recordRevision(s,contentId,"MANUAL_SAVE","اتصال فایل رسانه");revalidatePath("/admin/"+contentId);redirect("/admin/"+contentId+"?saved=1");
}
export async function attachSectionMedia(form:FormData){
 const s=await requireAdmin();const sectionId=String(form.get("section_id")||"");const contentId=String(form.get("content_id")||"");const mediaId=String(form.get("media_id")||"");const role=String(form.get("media_role")||"SINGLE_IMAGE");const path=await contentEditorPath(s,contentId);
 const {data:section}=await s.from("content_sections").select("id").eq("id",sectionId).eq("content_id",contentId).maybeSingle();if(!section)redirect(path+"?error=media-section");
 const sourceUrl=String(form.get("source_url")||"").trim();if(role==="VIDEO_EMBED"&&!sourceUrl)redirect(path+"?error=video-url");if(role!=="VIDEO_EMBED"&&!mediaId)redirect(path+"?error=media-required");if(mediaId){const {data:asset}=await s.from("media_assets").select("mime_type").eq("id",mediaId).is("deleted_at",null).maybeSingle();if(!asset)redirect(path+"?error=media-required");if(["SINGLE_IMAGE","GALLERY_IMAGE"].includes(role)&&!String(asset.mime_type).startsWith("image/"))redirect(path+"?error=media-type");}if(role==="VIDEO_EMBED"&&!/^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)(\/|$)/i.test(sourceUrl))redirect(path+"?error=video-url");
 const {data:last}=await s.from("content_section_media").select("sort_order").eq("section_id",sectionId).order("sort_order",{ascending:false}).limit(1).maybeSingle();
 const galleryLayout=String(form.get("gallery_layout")||"GRID");if(role==="GALLERY_IMAGE"){const {data:current}=await s.from("content_sections").select("content_data").eq("id",sectionId).single();const currentData=(current?.content_data??{}) as Record<string,unknown>;const {error:layoutError}=await s.from("content_sections").update({content_data:{...currentData,gallery_layout:galleryLayout}}).eq("id",sectionId);if(layoutError)redirect(path+"?error=media");}
 const payload={section_id:sectionId,media_id:mediaId||null,media_role:role,sort_order:Number(form.get("sort_order")||((last?.sort_order??0)+1)),caption:String(form.get("caption")||"").trim()||null,description:String(form.get("description")||"").trim()||null,alt_text:String(form.get("alt_text")||"").trim()||null,source_url:sourceUrl||null};
 const {error}=await s.from("content_section_media").insert(payload);if(error)redirect(path+"?error=media");await recordRevision(s,contentId,"MANUAL_SAVE","افزودن رسانه به سکشن");const {data:owner}=await s.from("contents").select("slug").eq("id",contentId).maybeSingle();revalidatePath(path);if(owner?.slug)revalidatePath("/content/"+owner.slug);redirect(path+"?toast=media-added");
}
export async function updateSectionMedia(form:FormData){
 const s=await requireAdmin();const id=String(form.get("section_media_id")||"");const contentId=String(form.get("content_id")||"");const path=await contentEditorPath(s,contentId);
 const {data:row}=await s.from("content_section_media").select("section_id").eq("id",id).maybeSingle();if(!row)redirect(path+"?error=media-missing");
 const {error}=await s.from("content_section_media").update({caption:String(form.get("caption")||"").trim()||null,description:String(form.get("description")||"").trim()||null,alt_text:String(form.get("alt_text")||"").trim()||null,sort_order:Number(form.get("sort_order")||0),updated_at:new Date().toISOString()}).eq("id",id);
 if(error)redirect(path+"?error=media-update");await recordRevision(s,contentId,"MANUAL_SAVE","ویرایش رسانه سکشن");const {data:owner}=await s.from("contents").select("slug").eq("id",contentId).maybeSingle();revalidatePath(path);if(owner?.slug)revalidatePath("/content/"+owner.slug);redirect(path+"?toast=media-updated");
}
export async function removeSectionMedia(form:FormData){
 const s=await requireAdmin();const id=String(form.get("section_media_id")||"");const contentId=String(form.get("content_id")||"");const path=await contentEditorPath(s,contentId);const {error}=await s.from("content_section_media").delete().eq("id",id);if(error)redirect(path+"?error=media-delete");await recordRevision(s,contentId,"MANUAL_SAVE","حذف رسانه از سکشن");const {data:owner}=await s.from("contents").select("slug").eq("id",contentId).maybeSingle();revalidatePath(path);if(owner?.slug)revalidatePath("/content/"+owner.slug);redirect(path+"?toast=media-removed");
}
export async function publishContentNow(form:FormData){
 const s=await requireAdmin();
 const id=String(form.get("id")||"");
 const {data:content,error:lookupError}=await s.from("contents")
  .select("id,slug,title,publication_status,content_type")
  .eq("id",id)
  .is("deleted_at",null)
  .maybeSingle();
 if(lookupError)throw new Error("Failed to load content before publication",{cause:lookupError});
 if(!content)redirect("/admin?error=missing");

 // The RPC atomically updates lifecycle state, records a complete PUBLISH
 // revision and replaces the immutable public snapshot.
 const {data:publication,error}=await s.rpc("publish_content",{
  p_content_id:id,
  p_change_summary:"انتشار کامل محتوا از پنل"
 });
 if(error)throw new Error("Transactional content publication failed",{cause:error});
 if(!publication)throw new Error("Publication RPC returned an empty result");

 revalidatePath("/");
 revalidatePath("/content/"+content.slug);
 revalidatePath("/admin");
 const editorPath=content.content_type==="ARTICLE"?"/admin/articles/"+id:
  content.content_type==="CASE_STUDY"?"/admin/case-studies/"+id:"/admin/"+id;
 revalidatePath(editorPath);
 redirect("/content/"+content.slug+"?published=1");
}
export async function removeMedia(form:FormData){
 const s=await requireAdmin();const id=String(form.get("media_id")||"");
 const {data:contentLinks}=await s.from("content_media").select("media_id").eq("media_id",id).limit(1);
 const {data:sectionLinks}=await s.from("content_section_media").select("media_id").eq("media_id",id).limit(1);
 if(contentLinks?.length||sectionLinks?.length)redirect("/admin/media?error=inuse");
 const {data:asset}=await s.from("media_assets").select("storage_path,bucket_id").eq("id",id).single();if(!asset)redirect("/admin/media?error=missing");
 const {error:storageError}=await s.storage.from(asset.bucket_id??"portfolio-media").remove([asset.storage_path]);if(storageError)redirect("/admin/media?error=storage");
 const {error}=await s.from("media_assets").update({deleted_at:new Date().toISOString()}).eq("id",id);if(error)redirect("/admin/media?error=database");
 revalidatePath("/admin/media");redirect("/admin/media");
}

export async function addRelation(form:FormData){
 const s=await requireAdmin();const source=String(form.get("content_id")||"");const target=String(form.get("target_content_id")||"");const type=String(form.get("relation_type")||"RELATED");
 if(source===target)redirect("/admin/"+source+"?error=relation");
 const {error}=await s.from("content_relations").upsert({source_content_id:source,target_content_id:target,relation_type:type},{onConflict:"source_content_id,target_content_id,relation_type"});
 if(error)redirect("/admin/"+source+"?error=relation");await recordRevision(s,source,"MANUAL_SAVE","اتصال محتوای مرتبط");revalidatePath("/admin/"+source);redirect("/admin/"+source+"?saved=1");
}
export async function removeRelation(form:FormData){
 const s=await requireAdmin();const id=String(form.get("relation_id")||"");const source=String(form.get("content_id")||"");
 const {error}=await s.from("content_relations").delete().eq("id",id);if(error)redirect("/admin/"+source+"?error=relation-delete");await recordRevision(s,source,"MANUAL_SAVE","حذف ارتباط محتوا");revalidatePath("/admin/"+source);redirect("/admin/"+source);
}
export async function saveTaxonomies(form:FormData){
 const s=await requireAdmin();const contentId=String(form.get("content_id")||"");const ids=form.getAll("taxonomy_ids").map(String).filter(Boolean);
 const {error:delError}=await s.from("content_taxonomies").delete().eq("content_id",contentId);if(delError)redirect("/admin/"+contentId+"?error=taxonomy");
 if(ids.length){const {error}=await s.from("content_taxonomies").insert(ids.map(taxonomy_id=>({content_id:contentId,taxonomy_id})));if(error)redirect("/admin/"+contentId+"?error=taxonomy");}
 await recordRevision(s,contentId,"MANUAL_SAVE","به‌روزرسانی دسته‌بندی و برچسب");revalidatePath("/admin/"+contentId);redirect("/admin/"+contentId+"?saved=1");
}
export async function createTaxonomy(form:FormData){
 const s=await requireAdmin();const name=String(form.get("name")||"").trim();const slug=String(form.get("slug")||"").trim();const type=String(form.get("taxonomy_type")||"CATEGORY");
 if(!name||!slug)redirect("/admin/taxonomies?error=validation");
 const {error}=await s.from("taxonomies").insert({name,slug,taxonomy_type:type});if(error)redirect("/admin/taxonomies?error=save");revalidatePath("/admin/taxonomies");redirect("/admin/taxonomies?saved=1");
}
