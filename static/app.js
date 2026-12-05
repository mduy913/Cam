const form=document.getElementById('taskForm');
const promptEl=document.getElementById('prompt');
const fileEl=document.getElementById('project');
const dropZone=document.getElementById('dropZone');
const picked=document.getElementById('filePicked');
const runButton=document.getElementById('runButton');
let selectedFile=null;

document.getElementById('browseBtn').addEventListener('click',()=>fileEl.click());
fileEl.addEventListener('change',()=>setFile(fileEl.files[0]));
function setFile(file){
  if(!file)return;
  if(!file.name.toLowerCase().endsWith('.zip')){showError('Chỉ hỗ trợ file ZIP.');return;}
  selectedFile=file;picked.textContent=file.name;hideError();
}
['dragenter','dragover'].forEach(evt=>dropZone.addEventListener(evt,e=>{e.preventDefault();dropZone.classList.add('drag')}));
['dragleave','drop'].forEach(evt=>dropZone.addEventListener(evt,e=>{e.preventDefault();dropZone.classList.remove('drag')}));
dropZone.addEventListener('drop',e=>setFile(e.dataTransfer.files[0]));
promptEl.addEventListener('input',()=>document.getElementById('charCount').textContent=`${promptEl.value.length} / 12000`);
function showError(message){const el=document.getElementById('errorBox');el.textContent=message;el.hidden=false;}
function hideError(){document.getElementById('errorBox').hidden=true;}
form.addEventListener('submit',async e=>{
  e.preventDefault();hideError();document.getElementById('result').hidden=true;
  const accessKey=document.getElementById('accessKey').value.trim();
  if(!accessKey){showError('Hãy nhập access key.');return;}
  const data=new FormData();data.append('prompt',promptEl.value.trim());if(selectedFile)data.append('project',selectedFile);
  runButton.disabled=true;document.getElementById('progress').hidden=false;
  try{
    const res=await fetch('/api/execute',{method:'POST',headers:{'X-Xavion-Key':accessKey},body:data});
    const result=await res.json();if(!res.ok)throw new Error(result.error||'Không thể xử lý yêu cầu.');
    document.getElementById('summary').textContent=result.summary||'Hoàn tất.';
    const files=document.getElementById('changedFiles');files.innerHTML='';
    (result.changed_files||[]).forEach(path=>{const tag=document.createElement('span');tag.textContent=path;files.appendChild(tag)});
    document.getElementById('fileCount').textContent=(result.changed_files||[]).length;
    const checks=result.checks||[];const passed=checks.filter(x=>x.status==='passed').length;const failed=checks.filter(x=>x.status==='failed').length;
    document.getElementById('checkCount').textContent=`${passed} passed · ${failed} failed`;
    const warnings=document.getElementById('warnings');const warningList=result.warnings||[];warnings.hidden=!warningList.length;warnings.textContent=warningList.join(' · ');
    const link=document.getElementById('downloadLink');
    link.onclick=async event=>{
      event.preventDefault();
      try{
        const downloadResponse=await fetch(result.download_url,{headers:{'X-Xavion-Key':accessKey}});
        if(!downloadResponse.ok)throw new Error('Không tải được ZIP. Hãy chạy lại nhiệm vụ.');
        const blob=await downloadResponse.blob();const objectUrl=URL.createObjectURL(blob);
        const anchor=document.createElement('a');anchor.href=objectUrl;anchor.download='xavion-ai-project.zip';document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(objectUrl);
      }catch(downloadError){showError(downloadError.message)}
    };
    document.getElementById('result').hidden=false;
  }catch(err){showError(err.message)}
  finally{runButton.disabled=false;document.getElementById('progress').hidden=true;}
});
