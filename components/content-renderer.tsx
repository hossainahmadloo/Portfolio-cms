import { sanitizeRichHtml } from "@/lib/rich-text";
export type RenderMedia = {
  id: string;
  file_name: string;
  mime_type: string;
  alt_text: string | null;
  caption: string | null;
  url: string | null;
  usage_type?: string;
  section_id?: string;
  media_role?: string;
  source_url?: string | null;
  description?: string | null;
  sort_order?: number;
};

type RenderBlock = {
  id: string;
  block_type: string;
  block_data: Record<string, unknown> | null;
  sort_order: number;
};

type RenderSection = {
  id: string;
  title: string | null;
  section_type: string;
  content_data: Record<string, unknown> | null;
  sort_order: number;
  content_blocks?: RenderBlock[] | null;
};

type Props = {
  content: {
    content_type: string;
    title: string;
    subtitle?: string | null;
    description?: string | null;
    excerpt?: string | null;
  };
  sections: RenderSection[];
  media?: RenderMedia[];
};

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function safeUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

function imageUrl(value: unknown): string | null {
  const url = safeUrl(value);
  return url?.startsWith("http://") || url?.startsWith("https://") ? url : null;
}

function videoEmbedUrl(value: unknown): string | null {
  const raw = safeUrl(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.hostname === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
      const id = url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(url.hostname)) {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function MediaImage({ media, alt, caption }: { media: RenderMedia | undefined; alt?: unknown; caption?: unknown }) {
  if (!media?.url) return null;
  return (
    <figure className="content-figure">
      <img src={media.url} alt={text(alt) || media.alt_text || media.file_name} loading="lazy" />
      {(text(caption) || media.caption) && <figcaption>{text(caption) || media.caption}</figcaption>}
    </figure>
  );
}

function Block({ block, mediaById }: { block: RenderBlock; mediaById: Map<string, RenderMedia> }) {
  const data = block.block_data ?? {};
  const value = text(data.text);
  const linkedMedia = mediaById.get(text(data.media_id || data.asset_id));
  switch (block.block_type) {
    case "HEADING":
      return <h3 className="content-heading">{value}</h3>;
    case "QUOTE":
      return <blockquote className="content-quote">{value}</blockquote>;
    case "IMAGE":
    case "IMAGE_CAPTION": {
      const image = linkedMedia;
      if (image) return <MediaImage media={image} alt={data.alt} caption={data.caption} />;
      const url = imageUrl(data.url);
      return url ? <figure className="content-figure"><img src={url} alt={text(data.alt)} loading="lazy" />{text(data.caption) && <figcaption>{text(data.caption)}</figcaption>}</figure> : null;
    }
    case "DIVIDER":
      return <hr className="content-divider" />;
    case "CODE_BLOCK":
      return <pre className="content-code"><code>{text(data.code) || value}</code></pre>;
    case "LINK": {
      const url = safeUrl(data.url);
      return url ? <p className="content-link"><a href={url} target={url.startsWith("http") ? "_blank" : undefined} rel={url.startsWith("http") ? "noreferrer noopener" : undefined}>{text(data.label) || value || url}</a></p> : null;
    }
    case "BULLET_LIST":
    case "NUMBERED_LIST": {
      const items = Array.isArray(data.items) ? data.items.map(text).filter(Boolean) : [];
      if (!items.length) return null;
      const List = block.block_type === "NUMBERED_LIST" ? "ol" : "ul";
      return <List className="content-list">{items.map((item, index) => <li key={index}>{item}</li>)}</List>;
    }
    case "VIDEO_EMBED": {
      const embed = videoEmbedUrl(data.url);
      return <div className="content-video">{embed ? <iframe src={embed} title={text(data.title) || "ویدئو"} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : safeUrl(data.url) ? <a href={safeUrl(data.url)!} target="_blank" rel="noreferrer noopener">مشاهده ویدئو</a> : null}{text(data.caption) && <p>{text(data.caption)}</p>}</div>;
    }
    case "CALLOUT":
      return <aside className="content-callout">{value}</aside>;
    case "PARAGRAPH":
    default: {
      const html=typeof data.html==="string"?sanitizeRichHtml(data.html):"";
      return html ? <div className="content-rich-html" dangerouslySetInnerHTML={{__html:html}} /> : value ? <p className="content-paragraph">{value}</p> : null;
    }
  }
}

export default function ContentRenderer({ content, sections, media = [] }: Props) {
  const mediaById = new Map<string, RenderMedia>(media.map((item): [string, RenderMedia] => [item.id, item]));
  const cover = media.find((item) => item.usage_type === "COVER" && item.url);
  const attachments = media.filter((item) => item.usage_type !== "COVER" && item.url);
  return (
    <article className="content-renderer">
      <span className="pill">{content.content_type}</span>
      <h1>{content.title}</h1>
      {content.subtitle && <p className="content-subtitle">{content.subtitle}</p>}
      {(content.excerpt || content.description) && <p className="content-intro">{content.excerpt || content.description}</p>}
      {cover && <MediaImage media={cover} />}
      {sections.map((section) => {
        const data = section.content_data ?? {};
        const sectionText = text(data.text);
        return (
          <section className="content-section" key={section.id}>
            {section.title && <h2>{section.title}</h2>}
            {typeof data.html==="string" && data.html ? <div className="content-rich-html" dangerouslySetInnerHTML={{__html:sanitizeRichHtml(data.html)}} /> : sectionText && (section.section_type === "QUOTE" ? <blockquote className="content-quote">{sectionText}</blockquote> : <p className="content-paragraph">{sectionText}</p>)}
            {(media.filter(item=>item.section_id===section.id&&item.media_role==="SINGLE_IMAGE")).map(item=><MediaImage key={item.id} media={item} alt={item.alt_text} caption={item.caption}/>)}
            {(()=>{const gallery=media.filter(item=>item.section_id===section.id&&item.media_role==="GALLERY_IMAGE").sort((a,b)=>(a.sort_order??0)-(b.sort_order??0));return gallery.length?<div className={data.gallery_layout==="SLIDESHOW"?"content-gallery content-gallery-slideshow":"content-gallery"}>{gallery.map(item=><MediaImage key={item.id} media={item} alt={item.alt_text} caption={item.caption}/>)}</div>:null})()}
            {media.filter(item=>item.section_id===section.id&&item.media_role==="VIDEO_EMBED").map(item=>{const embed=videoEmbedUrl(item.source_url);return <div className="content-video" key={item.id}>{embed?<iframe src={embed} title={item.caption||"ویدئو"} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>:item.source_url&&safeUrl(item.source_url)?<a href={item.source_url} target="_blank" rel="noreferrer noopener">مشاهده ویدئو</a>:null}{item.caption&&<p>{item.caption}</p>}{item.description&&<p>{item.description}</p>}</div>})}
            {media.filter(item=>item.section_id===section.id&&item.media_role==="ATTACHMENT"&&item.url&&item.mime_type.toLowerCase().startsWith("image/")).map(item=><MediaImage key={item.id} media={item} alt={item.alt_text} caption={item.caption}/>)}
            {media.filter(item=>item.section_id===section.id&&item.media_role==="ATTACHMENT"&&item.url&&item.mime_type.toLowerCase().startsWith("video/")).map(item=><figure className="content-video" key={item.id}><video controls preload="metadata" playsInline src={item.url??undefined}>{/* Native browser video playback */}</video>{item.caption&&<figcaption>{item.caption}</figcaption>}</figure>)}
            {media.filter(item=>item.section_id===section.id&&item.media_role==="ATTACHMENT"&&item.url&&!item.mime_type.toLowerCase().startsWith("image/")&&!item.mime_type.toLowerCase().startsWith("video/")).map(item=><p className="content-link" key={item.id}><a href={item.url??undefined} target="_blank" rel="noreferrer noopener">{item.caption||item.file_name}</a></p>)}
            {[...(section.content_blocks ?? [])].filter((block) => !(typeof data.html === "string" && data.html && !["IMAGE","IMAGE_CAPTION","VIDEO_EMBED"].includes(block.block_type))).sort((a, b) => a.sort_order - b.sort_order).map((block) => <Block key={block.id} block={block} mediaById={mediaById} />)}
          </section>
        );
      })}
      {attachments.length > 0 && <section className="content-attachments"><h2>رسانه‌ها و فایل‌های پیوست</h2>{attachments.map((item) => item.mime_type.toLowerCase().startsWith("image/") ? <MediaImage key={item.id} media={item} alt={item.alt_text} caption={item.caption}/> : <p key={item.id}><a href={item.url!} target="_blank" rel="noreferrer noopener">{item.caption || item.file_name}</a></p>)}</section>}
    </article>
  );
}
