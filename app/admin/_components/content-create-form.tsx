import ContentStartForm from "./content-start-form";
export default function ContentCreateForm({contentType}:{contentType:"CASE_STUDY"|"ARTICLE"}) {
 return <ContentStartForm contentType={contentType}/>;
}
