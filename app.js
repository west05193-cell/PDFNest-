(()=>{'use strict';
const $=s=>document.querySelector(s);
const tools={
 merge:['Merge PDF','Combine multiple PDF files into one.','Select at least two PDF files.'],
 split:['Split PDF','Extract selected pages into a new PDF.','Select one PDF file.'],
 compress:['Lossless PDF Optimization','Optimize the PDF structure without lowering image quality or rasterizing pages.','Select one PDF file.'],
 jpgpdf:['JPG to PDF','Convert JPG or PNG images into a PDF.','Select one or more JPG or PNG images.'],
 pdfjpg:['PDF to JPG','Render PDF pages as JPG images.','Select one PDF file.'],
 rotate:['Rotate PDF','Rotate every page in your PDF.','Select one PDF file.'],
 extract:['Extract PDF Pages','Save only selected pages into a new PDF.','Select one PDF file.'],
 watermark:['Watermark & Page Numbers','Add a text watermark and page numbers to your PDF.','Select one PDF file.'],
 deletepages:['Delete PDF Pages','Remove selected pages and save the remaining PDF.','Select one PDF file.']
};
let current='merge',files=[];
const input=$('#file-input'),list=$('#file-list'),process=$('#process'),status=$('#status'),downloads=$('#downloads'),options=$('#options');
const loading=$('#processing-screen'),loadingTitle=$('#loading-title'),loadingMessage=$('#loading-message');
function showLoading(message){loadingTitle.textContent=tools[current][0]+' in progress';loadingMessage.textContent=message;loading.classList.remove('hidden');document.body.classList.add('is-processing');loading.setAttribute('aria-hidden','false')}
function updateLoading(message){loadingMessage.textContent=message}
function hideLoading(){loading.classList.add('hidden');document.body.classList.remove('is-processing');loading.setAttribute('aria-hidden','true')}
document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>openTool(b.dataset.tool)));
function openTool(t){
 current=t;$('#workspace').classList.remove('hidden');$('#tool-title').textContent=tools[t][0];$('#tool-desc').textContent=tools[t][1];$('#file-hint').textContent=tools[t][2];
 input.accept=t==='jpgpdf'?'image/jpeg,image/png,image/webp':'.pdf,application/pdf';input.multiple=['merge','jpgpdf'].includes(t);input.value='';files=[];render();if(t==='merge')$('#file-hint').textContent='Select multiple PDFs together, or tap here again to add files one by one.';options.innerHTML='';
 if(['split','extract','deletepages'].includes(t))options.innerHTML='<label>Pages (e.g. 1-3,5): <input id="pages" placeholder="1-3,5"></label>';
 if(t==='watermark')options.innerHTML='<label>Watermark text: <input id="watermark-text" maxlength="80" placeholder="CONFIDENTIAL or your brand"></label><label><input id="add-page-numbers" type="checkbox" checked> Add page numbers</label><label>Watermark opacity: <select id="watermark-opacity"><option value="0.12">Light</option><option value="0.2" selected>Medium</option><option value="0.3">Strong</option></select></label>';
 if(t==='rotate')options.innerHTML='<label>Rotation: <select id="angle"><option value="90">90° clockwise</option><option value="180">180°</option><option value="270">270°</option></select></label>';
 $('#workspace').scrollIntoView({behavior:'smooth'});
}
$('#close-tool').onclick=()=>$('#workspace').classList.add('hidden');
input.addEventListener('change',()=>{const selected=[...input.files];if(current==='merge'||current==='jpgpdf'){const known=new Set(files.map(f=>f.name+'|'+f.size+'|'+f.lastModified));files=[...files,...selected.filter(f=>!known.has(f.name+'|'+f.size+'|'+f.lastModified))]}else{files=selected}input.value='';render()});
function render(){list.innerHTML=files.map(f=>'<div class="file-row"><span>'+esc(f.name)+'</span><span>'+size(f.size)+'</span></div>').join('');process.disabled=!files.length;status.textContent='';downloads.innerHTML=''}
function esc(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function size(n){return n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB'}
$('#dropzone').addEventListener('dragover',e=>{e.preventDefault();$('#dropzone').style.borderColor='#2563eb'});
$('#dropzone').addEventListener('dragleave',()=>$('#dropzone').style.borderColor='');
$('#dropzone').addEventListener('drop',e=>{e.preventDefault();files=[...e.dataTransfer.files].filter(f=>current==='jpgpdf'?/^image\/(jpeg|png|webp)$/.test(f.type):f.type==='application/pdf'||f.name.toLowerCase().endsWith('.pdf'));render()});
function parsePages(s,total){
 if(!s.trim())throw Error('Enter page numbers or ranges first.');
 const set=new Set();
 for(const part of s.split(',')){
  const p=part.trim().split('-').map(Number);
  if(p.length>2||p.some(n=>!Number.isInteger(n)||n<1||n>total)||(p.length===2&&p[0]>p[1]))throw Error('Invalid page range. This PDF has '+total+' pages.');
  for(let n=p[0];n<=(p[1]||p[0]);n++)set.add(n-1);
 }
 if(!set.size)throw Error('No pages selected.');
 return [...set].sort((a,b)=>a-b);
}
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.textContent='Download '+name;downloads.append(a);setTimeout(()=>URL.revokeObjectURL(url),60000)}
async function run(){
 process.disabled=true;downloads.innerHTML='';status.textContent='';showLoading('Preparing your files securely in this browser…');
 try{
  if(!window.PDFLib)throw Error('PDF library is still loading. Please wait a moment and try again.');
  updateLoading('Reading your selected files…');
  const {PDFDocument,degrees}=PDFLib;
  if(current==='jpgpdf'){
   const out=await PDFDocument.create();
   for(const f of files){updateLoading('Adding image: '+f.name);let bytes=await f.arrayBuffer(),img;if(f.type==='image/png')img=await out.embedPng(bytes);else if(f.type==='image/webp'){const bitmap=await createImageBitmap(f),canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d').drawImage(bitmap,0,0);const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!png)throw Error('Could not read WebP image: '+f.name);img=await out.embedPng(await png.arrayBuffer());bitmap.close();canvas.width=0;canvas.height=0}else img=await out.embedJpg(bytes);const page=out.addPage([img.width,img.height]);page.drawImage(img,{x:0,y:0,width:img.width,height:img.height})}
   save(new Blob([await out.save()],{type:'application/pdf'}),'images.pdf');
  }else if(current==='merge'){
   if(files.length<2)throw Error('Choose at least two PDF files.');
   const out=await PDFDocument.create();
   for(const f of files){updateLoading('Merging: '+f.name);const src=await PDFDocument.load(await f.arrayBuffer()),pages=await out.copyPages(src,src.getPageIndices());pages.forEach(p=>out.addPage(p))}
   save(new Blob([await out.save()],{type:'application/pdf'}),'merged.pdf');
  }else if(current==='pdfjpg'){
   if(!window.pdfjsLib)throw Error('PDF renderer is still loading.');
   pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
   updateLoading('Opening PDF pages for image conversion…');const doc=await pdfjsLib.getDocument({data:await files[0].arrayBuffer()}).promise;
   for(let n=1;n<=doc.numPages;n++){updateLoading('Rendering page '+n+' of '+doc.numPages+'…');const page=await doc.getPage(n),viewport=page.getViewport({scale:1.6}),canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.9));if(!blob)throw Error('Could not render page '+n+' as JPG.');save(blob,'page-'+n+'.jpg');canvas.width=0;canvas.height=0}
  }else{
   updateLoading('Reading PDF structure…');const sourceBytes=await files[0].arrayBuffer(),doc=await PDFDocument.load(sourceBytes),total=doc.getPageCount();
   if(current==='rotate'){
    const angle=Number($('#angle').value);doc.getPages().forEach(p=>p.setRotation(degrees((p.getRotation().angle+angle)%360)));
    save(new Blob([await doc.save()],{type:'application/pdf'}),'rotated.pdf');
   }else if(current==='split'||current==='extract'){
    const ids=parsePages($('#pages').value,total),out=await PDFDocument.create(),pages=await out.copyPages(doc,ids);pages.forEach(p=>out.addPage(p));
    save(new Blob([await out.save()],{type:'application/pdf'}),current==='split'?'split-pages.pdf':'extracted-pages.pdf');
   }else if(current==='deletepages'){
    const remove=new Set(parsePages($('#pages').value,total));if(remove.size>=total)throw Error('You cannot delete every page. Keep at least one page.');const keep=Array.from({length:total},(_,i)=>i).filter(i=>!remove.has(i));const out=await PDFDocument.create(),pages=await out.copyPages(doc,keep);pages.forEach(p=>out.addPage(p));save(new Blob([await out.save()],{type:'application/pdf'}),'pages-removed.pdf');status.textContent='Removed '+remove.size+' page(s). '+keep.length+' page(s) remain.';
   }else if(current==='watermark'){
    const text=$('#watermark-text').value.trim(),addNumbers=$('#add-page-numbers').checked;if(!text&&!addNumbers)throw Error('Enter watermark text or enable page numbers.');const font=await doc.embedFont(PDFLib.StandardFonts.Helvetica),opacity=Number($('#watermark-opacity').value);doc.getPages().forEach((page,i)=>{const {width,height}=page.getSize();if(text){const fontSize=Math.max(22,Math.min(54,width/10)),tw=font.widthOfTextAtSize(text,fontSize);page.drawText(text,{x:Math.max(10,(width-tw)/2),y:height/2,size:fontSize,font,color:PDFLib.rgb(.45,.5,.6),opacity,rotate:degrees(-35)});}if(addNumbers){const label=(i+1)+' / '+total,size=10,tw=font.widthOfTextAtSize(label,size);page.drawText(label,{x:(width-tw)/2,y:18,size,font,color:PDFLib.rgb(.35,.4,.5),opacity:.8});}});save(new Blob([await doc.save()],{type:'application/pdf'}),'watermarked.pdf');
   }else if(current==='compress'){
    updateLoading('Optimizing the PDF without reducing quality…');const optimized=await doc.save({useObjectStreams:true,addDefaultPage:false});
    const smaller=optimized.byteLength<sourceBytes.byteLength;
    const result=smaller?optimized:sourceBytes;
    save(new Blob([result],{type:'application/pdf'}),smaller?'optimized.pdf':'original-unchanged.pdf');
    status.textContent=smaller
     ?'Lossless optimization complete: '+size(sourceBytes.byteLength)+' → '+size(optimized.byteLength)+'. Text, images and page quality were not intentionally reduced.'
     :'No smaller lossless version was produced. Your original PDF is provided unchanged ('+size(sourceBytes.byteLength)+'). No quality was sacrificed.';
    return;
   }
  }
  status.textContent='Done! Your file is ready to download.';
 }catch(e){status.textContent=e.message||'Something went wrong. Please try another file.'}
 finally{hideLoading();process.disabled=false}
}
process.addEventListener('click',run);
})();