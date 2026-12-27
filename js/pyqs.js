(() => {
"use strict";
const params=new URLSearchParams(location.search),examSlug=params.get("exam"),chapterId=params.get("chapter"),subjectName=params.get("subject"),resourceType=params.get("type");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const search=document.querySelector("#searchQuestions"),out=document.querySelector("#questionList"),status=document.querySelector("#pyqStatus"),back=document.querySelector("#resourceBack"),intro=document.querySelector("#questionIntro"),eyebrow=document.querySelector("#questionEyebrow");if(chapterId){back.href="chapter.html?exam="+encodeURIComponent(examSlug||"jee-main")+"&subject="+encodeURIComponent(subjectName||"")+"&chapter="+encodeURIComponent(chapterId);if(subjectName)document.querySelector("#subject").value=subjectName;if(eyebrow)eyebrow.textContent=resourceType==="practice"?"02 · CHAPTER PRACTICE":"03 · AUTHENTIC CHAPTER PYQs";if(intro)intro.textContent=resourceType==="practice"?"Practice verified questions from this chapter and strengthen accuracy.":"Review verified previous-year questions from this chapter, including year and session details.";db.from("chapters").select("name").eq("id",chapterId).maybeSingle().then(({data})=>{const h=document.querySelector("#pyqHeading");if(data&&h)h.textContent=data.name+(resourceType==="practice"?" — Practice questions":" — Previous-year questions");});}
async function run(){out.innerHTML='<div class="empty-state">Searching…</div>';try{
 let q=db.from("questions").select("id,subject_id,chapter_id,question_type,question_text,marks,source_year,source_name,source_session,source_shift,difficulty").eq("is_published",true).eq("verification_status","verified").eq("question_type",document.querySelector("#kind").value).limit(50);
 const year=document.querySelector("#yearFilter").value;if(year)q=q.eq("source_year",Number(year));
 const subject=document.querySelector("#subject").value;if(subject)q=q.eq("subject_name",subject);
 if(examSlug){const {data:exam,error}=await db.from("exams").select("id,name").eq("slug",examSlug).single();if(error)throw error;q=q.eq("exam_id",exam.id);const h=document.querySelector("#pyqHeading");if(h&&!chapterId)h.textContent=exam.name+" — Previous-year questions";}
 if(chapterId)q=q.eq("chapter_id",chapterId);
 const {data,error}=await q;if(error)throw error;
 out.innerHTML=data?.length?data.map(x=>'<article class="question-card"><span class="pill">'+esc([x.source_name||x.source_year||"Question",x.source_session,x.source_shift].filter(Boolean).join(" · "))+'</span><p>'+esc(x.question_text)+'</p><small class="app-subtitle">'+esc(x.difficulty||"Unrated")+' · '+esc(x.marks??4)+' marks</small></article>').join(""):'<div class="empty-state">No verified published questions match this examination yet. Its PYQ content can be imported after the platform setup is complete.</div>';
 status.textContent="Showing "+(data?.length||0)+" verified question(s).";
}catch(e){out.innerHTML='<div class="empty-state">Unable to load questions. '+esc(e.message)+'</div>';status.textContent="";}}
const type=resourceType;if(type==="practice"||type==="pyq")document.querySelector("#kind").value=type;search.addEventListener("click",run);if(chapterId)run();
if(examSlug){db.from("exams").select("name").eq("slug",examSlug).maybeSingle().then(({data})=>{const h=document.querySelector("#pyqHeading");if(h&&data)h.textContent=data.name+" — Previous-year questions";});}
})();
