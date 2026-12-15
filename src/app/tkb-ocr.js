const ROW_IDS = ['S1','S2','S3','S4','S5','C1','C2','C3','C4'];
const median = a => { const s = [...a].sort((x,y)=>x-y); return s.length ? s[Math.floor(s.length/2)] : 0; };
function canvasOf(w,h) { const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h)); return c; }
function pixels(c) { return c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data; }
function gray(a,k) { return (a[k]*299+a[k+1]*587+a[k+2]*114)/1000; }
function groups(a,gap=2) { const out=[]; for(const x of a){const last=out[out.length-1];if(last&&x-last[1]<=gap)last[1]=x;else out.push([x,x]);}return out; }
function rotateCanvas(src,deg) { if(!deg)return src; const a=deg*Math.PI/180, w=src.width,h=src.height,c=canvasOf(Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)),Math.abs(w*Math.sin(a))+Math.abs(h*Math.cos(a)));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.translate(c.width/2,c.height/2);x.rotate(a);x.drawImage(src,-w/2,-h/2);return c; }
function deskew(src) {
  const s=Math.min(1,700/Math.max(src.width,src.height)), c=canvasOf(src.width*s,src.height*s), ctx=c.getContext('2d');ctx.drawImage(src,0,0,c.width,c.height);const p=pixels(c), w=c.width,h=c.height,points=[];
  for(let y=1;y<h-1;y+=1)for(let x=2;x<w-2;x+=3){const k=(y*w+x)*4;if(gray(p,k)<160 && (gray(p,k-4)<175||gray(p,k+4)<175))points.push([x-w/2,y-h/2]);}
  if(points.length<100)return {canvas:src,angle:0};
  function score(deg){const a=deg*Math.PI/180, t=Math.tan(a),hist=new Float32Array(h+Math.ceil(w*.2)+10),offset=hist.length/2;for(const [x,y] of points){const z=Math.round(y+x*t+offset);if(z>=0&&z<hist.length)hist[z]++;}let sum=0;for(const v of hist)sum+=v*v*v;return sum;}
  const base=score(0);let best=base,angle=0;for(let a=-5;a<=5;a+=.5){const v=score(a);if(v>best){best=v;angle=a;}}const coarse=angle;for(let a=coarse-.4;a<=coarse+.41;a+=.1){if(Math.abs(a)>5.1)continue;const v=score(a);if(v>best){best=v;angle=a;}}
  if(best<base*1.12||Math.abs(angle)<.2)angle=0;return {canvas:rotateCanvas(src,angle),angle};
}
function horizontalLines(canvas) {
  const W=canvas.width,H=canvas.height,p=pixels(canvas), rows=[]; const gap=Math.max(2,Math.round(W*.004));
  for(let y=0;y<H;y++){let start=-1,last=-1,best=0,left=0,right=0;for(let x=0;x<W;x++){const k=(y*W+x)*4;if(gray(p,k)<190){if(start<0||x-last>gap){start=x;}last=x;if(last-start+1>best){best=last-start+1;left=start;right=last;}}}if(best>W*.31)rows.push({y,len:best,left,right});}
  const longest=Math.max(0,...rows.map(r=>r.len)); if(!longest)return [];
  const good=rows.filter(r=>r.len>=longest*.73), runs=groups(good.map(r=>r.y),Math.max(2,Math.round(H*.0015)));
  return runs.map(([a,b])=>{const r=good.filter(z=>z.y>=a&&z.y<=b).sort((x,y)=>y.len-x.len)[0];return {...r,y:Math.round((a+b)/2),thickness:b-a+1};}).filter(x=>x.thickness<Math.max(10,H*.035));
}
function blueBands(canvas,left,right) {
  const p=pixels(canvas),W=canvas.width,H=canvas.height,a=[];for(let y=0;y<H;y++){let n=0,k=0;for(let x=Math.max(0,left);x<=Math.min(W-1,right);x+=4){const i=(y*W+x)*4;const r=p[i],g=p[i+1],b=p[i+2];if(b>r+9&&b>155&&g>r+3&&r>95)n++;k++;}if(n>k*.5)a.push(y);}return groups(a,3).filter(([x,y])=>y-x>=5);
}
function columnsIn(canvas,rows,left,right) {
  const p=pixels(canvas),W=canvas.width,H=canvas.height, v=[];const lo=Math.max(0,left-8),hi=Math.min(W-1,right+8);
  for(let x=lo;x<=hi;x++){let n=0,total=0;for(const r of rows){const margin=Math.max(2,Math.floor((r.y2-r.y1)*.09));for(let y=Math.max(0,r.y1+margin);y<Math.min(H,r.y2-margin);y+=2){if(gray(p,(y*W+x)*4)<195)n++;total++;}}if(total&&n/total>.61)v.push(x);}
  const bounds=groups(v,Math.max(2,Math.round(W*.0017))).map(([a,b])=>Math.round((a+b)/2));
  if(bounds.length<6||bounds.length>10)throw new Error('Không xác định được đầy đủ đường kẻ cột.');
  const cols=bounds.slice(1).map((x,i)=>({x1:bounds[i],x2:x}));if(cols.some(c=>c.x2-c.x1<16))throw new Error('Có cột quá hẹp hoặc bị dính đường kẻ.');return cols;
}
function rowFit(lines,start,count) {const arr=lines.slice(start,start+count+1);if(arr.length!==count+1)return null;const gaps=arr.slice(1).map((r,i)=>r.y-arr[i].y),m=median(gaps);if(m<16||gaps.some(x=>x<m*.45||x>m*2.1))return null;return {arr,m,cost:gaps.reduce((s,x)=>s+Math.abs(Math.log(x/m)),0)};}
function detectRegularTKBGeometry(canvas) {
  const W=canvas.width,H=canvas.height;if(W<400||H<250)throw new Error('Ảnh quá nhỏ; nên dùng ảnh gốc rõ nét.');const lines=horizontalLines(canvas);if(lines.length<10)throw new Error('Không thấy đủ đường kẻ hàng. Chọn vùng bảng thủ công hoặc dùng ảnh rõ hơn.');
  const left=median(lines.map(r=>r.left)),right=median(lines.map(r=>r.right)),bands=blueBands(canvas,left,right);let candidates=[];
  for(let a=0;a<lines.length-5;a++){const A=rowFit(lines,a,5);if(!A)continue;for(let b=a+5;b<=a+8;b++){const B=rowFit(lines,b,4);if(!B||Math.max(A.m,B.m)/Math.min(A.m,B.m)>2)continue;const mt=lines[a].y,at=lines[b].y,mb=lines[a+5].y,med=(A.m+B.m)/2;
    const blueScore=y=>bands.some(([s,e])=>e<=y+5&&y-e<Math.max(12,med*.55))?4:0;
    let score=blueScore(mt)+blueScore(at)-2.6*(A.cost+B.cost)-Math.abs(Math.log(A.m/B.m));
    if(b===a+6)score+=1.7;else if(b===a+7)score+=1.7;else if(b===a+5)score-=1.5;
    if(a>0&&mt-lines[a-1].y<med*1.7)score+=1.1;else if(a===0)score-=.5;
    if(b>0&&at-lines[b-1].y<med*1.7)score+=.8;
    score+=(lines[b+4].y-mt)/H*2.5;score-=Math.max(0,lines.length-1-(b+4))*.6;
    if(b>a+5&&at-mb>med*5)score-=3;
    candidates.push({a,b,A,B,score});}}
  candidates.sort((a,b)=>b.score-a.score);if(!candidates.length)throw new Error('Không tìm thấy cấu trúc 5 tiết sáng và 4 tiết chiều.');
  const good=[];for(const x of candidates.slice(0,12)){try{const build=(q,offset)=>q.arr.slice(0,-1).map((r,i)=>({id:ROW_IDS[offset+i],y1:r.y,y2:q.arr[i+1].y}));const morning=build(x.A,0),afternoon=build(x.B,5), mc=columnsIn(canvas,morning,left,right),ac=columnsIn(canvas,afternoon,left,right);if(Math.abs(mc.length-ac.length)>1)continue;good.push({...x,morning,afternoon,mc,ac});}catch{}}
  if(!good.length)throw new Error('Không xác định được khung cột của hai buổi.');const g=good[0];
  if(good[1]&&g.score-good[1].score<.3&&(g.a!==good[1].a||g.b!==good[1].b))throw new Error('Có nhiều cách chia hàng tương đương. Hãy chọn vùng tiết sáng và chiều để tránh lệch tiết.');
  return {width:W,height:H,headerTop:g.a>0?lines[g.a-1].y:lines[g.a].y, sessions:[{rows:g.morning,columns:g.mc,header:g.a>0?{y1:lines[g.a-1].y,y2:lines[g.a].y}:null},{rows:g.afternoon,columns:g.ac,header:g.b>g.a+5?{y1:lines[g.b-1].y,y2:lines[g.b].y}:null}]};
}
function detectSchoolTKBGeometry(canvas) {
  const W=canvas.width,H=canvas.height,lines=horizontalLines(canvas);
  if(lines.length<12)return null;
  const left=median(lines.map(r=>r.left)),right=median(lines.map(r=>r.right));
  const bands=blueBands(canvas,left,right),pix=pixels(canvas);
  const minHeight=Math.max(7,H*.012);
  const isBlue=(i)=>bands.some(([s,e])=>{
    const a=lines[i].y,b=lines[i+1].y;
    return Math.max(0,Math.min(e,b)-Math.max(s,a)+1) >= (b-a)*.45;
  });
  const rowsAt=(start,n,offset)=>Array.from({length:n},(_,j)=>({id:ROW_IDS[offset+j],y1:lines[start+j].y,y2:lines[start+j+1].y}));
  function continuity(x,top,bottom){
    let n=0,dark=0;const pad=Math.max(2,Math.round((bottom-top)*.12));
    for(let y=top+pad;y<bottom-pad;y++){
      let hit=false;for(let dx=-1;dx<=1;dx++)if(x+dx>=0&&x+dx<W&&gray(pix,(y*W+x+dx)*4)<185)hit=true;
      dark+=Number(hit);n++;
    }return n?dark/n:0;
  }
  function dividerScore(cols,top,bottom){const xs=cols.slice(1).map(c=>c.x1);return xs.length?xs.reduce((a,x)=>a+continuity(x,top,bottom),0)/xs.length:0;}
  const out=[];
  // Two header rows, five morning periods and four afternoon periods.
  // The intervening session-title row may be merged; period heights are independent.
  for(let a=1;a+5<lines.length;a++)for(const b of [a+6,a+7]){
    if(b+4>=lines.length)continue;
    const morning=rowsAt(a,5,0),afternoon=rowsAt(b,4,5);
    if([...morning,...afternoon].some(r=>r.y2-r.y1<minHeight))continue;
    let mc,ac;try{mc=columnsIn(canvas,morning,left,right);ac=columnsIn(canvas,afternoon,left,right);}catch{continue;}
    const restoreEdges=(cols)=>{const typical=median(cols.map(c=>c.x2-c.x1));const result=[...cols];const first=cols[0],last=cols[cols.length-1];if(first.x1-left>Math.max(12,typical*.20)&&first.x1-left<typical*1.3)result.unshift({x1:left,x2:first.x1});if(right-last.x2>Math.max(12,typical*.20)&&right-last.x2<typical*1.3)result.push({x1:last.x2,x2:right});return result;};
    mc=restoreEdges(mc);ac=restoreEdges(ac);
    if(mc.length!==ac.length||mc.length<5||mc.length>9)continue;
    if(mc.some((c,i)=>Math.abs(c.x1-ac[i].x1)>Math.max(6,W*.012)||Math.abs(c.x2-ac[i].x2)>Math.max(6,W*.012)))continue;
    const headM={y1:lines[a-1].y,y2:lines[a].y},headA={y1:lines[b-1].y,y2:lines[b].y};
    const blueM=isBlue(a-1),blueA=isBlue(b-1);
    const headScore=(dividerScore(mc,headM.y1,headM.y2)+dividerScore(ac,headA.y1,headA.y2))/2;
    const bodyScores=[...morning.map(r=>dividerScore(mc,r.y1,r.y2)),...afternoon.map(r=>dividerScore(ac,r.y1,r.y2))];
    if(headScore<.55||bodyScores.some(v=>v<.40))continue;
    const merged=b===a+7?dividerScore(ac,lines[a+5].y,lines[b-1].y):1;
    // Accept uncolored headers only when a merged session title anchors the split.
    if(!(blueM&&blueA)&&!(b===a+7&&merged<.32&&headScore>.74))continue;
    if(b===a+7&&merged>.65)continue;
    const score=8*Number(blueM)+8*Number(blueA)+5*headScore+3*(1-merged)+bodyScores.reduce((x,y)=>x+y,0)/9-2*(lines.length-1-b-4);
    out.push({a,b,score,layout:{width:W,height:H,headerTop:a>=2?lines[a-2].y:headM.y1,sessions:[{rows:morning,columns:mc,header:headM},{rows:afternoon,columns:ac,header:headA}]}});
  }
  out.sort((a,b)=>b.score-a.score);
  if(!out.length)return null;
  if(out[1]&&out[0].score-out[1].score<.8)return null;
  return out[0].layout;
}
export function detectTKBGeometry(canvas){
  if(canvas.width<350||canvas.height<180)throw new Error('Ảnh quá nhỏ; nên dùng ảnh gốc rõ nét.');
  return detectSchoolTKBGeometry(canvas)||detectRegularTKBGeometry(canvas);
}
function asciiVN(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}

const SUBJECTS = [
  ['HĐTN-HN', ['hoat dong trai nghiem huong nghiep', 'hoat dong trai nghiem', 'trai nghiem huong nghiep', 'hdtn hn', 'hdtn']],
  ['GDĐP', ['noi dung giao duc cua dia phuong', 'noi dung giao duc dia phuong', 'giao duc dia phuong', 'gddp']],
  ['GDQP&AN', ['giao duc quoc phong va an ninh', 'giao duc quoc phong an ninh', 'quoc phong va an ninh', 'gdqp an', 'gdqpan']],
  ['GDKT&PL', ['giao duc kinh te va phap luat', 'giao duc kinh te phap luat', 'gdkt pl', 'gdktpl']],
  ['GDTC', ['giao duc the chat', 'giao duc the duc', 'gdtc', 'the duc']],
  ['Tiếng Anh', ['ngoai ngu', 'tieng anh', 'anh van', 'anh']],
  ['Toán', ['toan hoc', 'toan']],
  ['Ngữ văn', ['ngu van', 'van hoc', 'van']],
  ['Vật lí', ['vat li', 'vat ly', 'vat li hoc', 'li', 'ly']],
  ['Hóa học', ['hoa hoc', 'hoa']],
  ['Sinh học', ['sinh hoc', 'sinh']],
  ['Lịch sử', ['lich su', 'su']],
  ['Địa lí', ['dia li', 'dia ly', 'dia']],
  ['Công nghệ', ['cong nghe', 'cn']],
  ['Tin học', ['tin hoc', 'tin']],
  ['Chào cờ', ['chao co', 'chaoco']],
  ['Sinh hoạt', ['sinh hoat', 'sinh hoat lop']],
  ['Âm nhạc', ['am nhac']],
  ['Mĩ thuật', ['mi thuat', 'my thuat']]
];
function levenshtein(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let old = prev[0]; prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, old + (a[i - 1] === b[j - 1] ? 0 : 1));
      old = temp;
    }
  }
  return prev[b.length];
}
export function normalizeRecognizedSubject(raw) {
  const text = String(raw || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return { value: '', uncertain: true };
  const key = asciiVN(text);
  if (!key || key.length < 2) return { value: text, uncertain: true };
  // Các cụm đặc trưng đủ dài, đọc thiếu 1-2 từ ở cuối vẫn xác định được môn.
  if (key.includes('hoat dong trai nghiem') || key.includes('trai nghiem huong nghiep')) {
    return { value: 'HĐTN-HN', uncertain: false };
  }
  if (key.includes('noi dung giao duc') && (key.includes('dia') || key.includes('phuong'))) {
    return { value: 'GDĐP', uncertain: false };
  }
  const compact=key.replace(/ /g,'');
  if(compact==='chaoco')return {value:'Chào cờ',uncertain:false};
  const prefixes=[['hoat dong trai','HĐTN-HN'],['noi dung giao duc','GDĐP'],['giao duc kinh te','GDKT&PL'],['giao duc quoc phong','GDQP&AN']];
  for(const [prefix,value] of prefixes){
    if(key===prefix||key.startsWith(prefix+' ')){
      if(!SUBJECTS.some(([v,aliases])=>v===value&&aliases.includes(key)))return {value,uncertain:true};
    }
  }
  if(/\bduc kinh te\b/.test(key))return {value:'GDKT&PL',uncertain:true};
  for (const [value, aliases] of SUBJECTS) {
    if (aliases.includes(key)) return { value, uncertain: false };
  }
  let best = { value: text, score: 0 };
  const scores = new Map();
  for (const [value, aliases] of SUBJECTS) {
    for (const alias of aliases) {
      const lenRatio = Math.min(key.length, alias.length) / Math.max(key.length, alias.length);
      if (lenRatio < 0.82) continue; // Không tự khôi phục tên môn bị cắt nửa chừng.
      const sim = 1 - levenshtein(key, alias) / Math.max(key.length, alias.length);
      scores.set(value, Math.max(scores.get(value)||0, sim));
      if (sim > best.score) best = { value, score: sim };
    }
  }
  const second=Math.max(0,...[...scores].filter(([v])=>v!==best.value).map(([,n])=>n));
  if (best.score >= 0.86 || (key.length>=6 && best.score>=0.83 && best.score-second>=0.12)) return { value: best.value, uncertain: true };
  return { value: text, uncertain: true };
}

export function nextMondayVietnamISO(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now).filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]));
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const wd = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() + 8 - (wd === 0 ? 7 : wd));
  return date.toISOString().slice(0, 10);
}

export function extractEffectiveDate(headerText) {
  // Chỉ tìm trong vùng thông tin phía trên bảng, không nhầm ngày ở hàng Thứ.
  const match = String(headerText || '').match(/\b(\d{1,2})\s*[\/\.\-]\s*(\d{1,2})\s*[\/\.\-]\s*(20\d{2})\b/);
  if (!match) return '';
  const d = +match[1], m = +match[2], y = +match[3];
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return '';
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

async function loadLocalOCR() {
  if (typeof window === 'undefined') throw new Error('OCR chỉ chạy trong trình duyệt.');
  if (window.Tesseract) return window.Tesseract;
  if (!window.__MRVY_TESS_LOAD__) {
    window.__MRVY_TESS_LOAD__ = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Không nạp được Tesseract.'));
      script.onerror = () => reject(new Error('Không tải được thư viện OCR. Kiểm tra kết nối Internet và thử lại.'));
      document.head.appendChild(script);
    }).catch(err => { window.__MRVY_TESS_LOAD__ = null; throw err; });
  }
  return window.__MRVY_TESS_LOAD__;
}

function cellImage(src,box,mode='gray') {
  const margin=Math.max(1,Math.min(4,Math.round(Math.min(box.x2-box.x1,box.y2-box.y1)*.025))),x=Math.max(0,Math.ceil(box.x1+margin)),y=Math.max(0,Math.ceil(box.y1+margin)),w=Math.max(1,Math.floor(box.x2-margin)-x),h=Math.max(1,Math.floor(box.y2-margin)-y);
  const c=canvasOf(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,x,y,w,h,0,0,w,h);const im=ctx.getImageData(0,0,w,h),d=im.data,lum=new Uint8Array(w*h),hist=new Uint32Array(256);
  for(let i=0;i<lum.length;i++){lum[i]=Math.round(gray(d,i*4));hist[lum[i]]++;}let bg=255,acc=0;for(let i=255;i>=0;i--){acc+=hist[i];if(acc>=lum.length*.40){bg=i;break;}}
  const cutoff=Math.min(210,bg-32);let minX=w,minY=h,maxX=-1,maxY=-1,n=0;const rowCounts=new Uint32Array(h),colCounts=new Uint32Array(w);
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(lum[yy*w+xx]<cutoff){rowCounts[yy]++;colCounts[xx]++;}
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=yy*w+xx;const edgeLine=(rowCounts[yy]>.85*w&&(yy<4||yy>=h-4))||(colCounts[xx]>.85*h&&(xx<4||xx>=w-4));if(edgeLine)lum[i]=bg;if(lum[i]<cutoff){n++;minX=Math.min(minX,xx);minY=Math.min(minY,yy);maxX=Math.max(maxX,xx);maxY=Math.max(maxY,yy);}}
  const blank=n<Math.max(4,w*h*.0007)||maxX-minX<2||maxY-minY<2;
  for(let i=0;i<lum.length;i++){const v=mode==='binary'?(lum[i]<cutoff?0:255):Math.max(0,Math.min(255,(lum[i]-Math.max(0,bg-150))*255/Math.min(150,bg||1)));d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255;}ctx.putImageData(im,0,0);
  const sx=blank?0:Math.max(0,minX-3),sy=blank?0:Math.max(0,minY-3),sw=blank?w:Math.min(w,maxX+4)-sx,sh=blank?h:Math.min(h,maxY+4)-sy,scale=Math.max(1.3,Math.min(5,100/Math.max(12,sh),1100/Math.max(1,sw)));const out=canvasOf(sw*scale+32,sh*scale+32),ox=out.getContext('2d');ox.fillStyle='#fff';ox.fillRect(0,0,out.width,out.height);ox.imageSmoothingQuality='high';ox.drawImage(c,sx,sy,sw,sh,16,16,out.width-32,out.height-32);return {canvas:out,blank,multiline:sh>24&&h>28};
}
function dayLabel(raw){const s=asciiVN(raw);if(/chu\s*nhat|^cn$/.test(s))return 6;const m=s.match(/(?:thu\s*|^t\s*|^)([2-7])(?:\b|$)/);return m?+m[1]-2:null;}
async function recognize(worker,img,psm){await worker.setParameters({tessedit_pageseg_mode:String(psm),preserve_interword_spaces:'1'});return (await worker.recognize(img)).data||{};}
async function mapDays(worker,canvas,session,previous){
  const cols=session.columns;const header=session.header;let labels=[];
  if(header&&header.y2-header.y1>=12){for(let i=0;i<cols.length;i++){const c=cellImage(canvas,{...cols[i],...header});if(!c.blank){const d=await recognize(worker,c.canvas,7);const k=dayLabel(d.text);if(k!==null)labels.push({i,k});}}}
  let start=-1; const counts=new Map();for(const a of labels){const k=a.i-a.k;counts.set(k,(counts.get(k)||0)+1);}const ranked=[...counts].sort((a,b)=>b[1]-a[1]);
  if(ranked[0]&&ranked[0][1]>=2&&(!ranked[1]||ranked[0][1]>ranked[1][1]))start=ranked[0][0];
  if(start>=0&&start<=2&&cols.length-start>=5&&cols.length-start<=7){if(labels.some(a=>a.i>=start&&a.i<start+7&&a.k!==a.i-start))throw new Error('Tiêu đề ngày nhận diện không nhất quán. Hãy chọn vùng các cột ngày.');return {columns:cols.slice(start),verified:true};}
  if(previous&&previous.columns.length>=5){const match=cols.findIndex(c=>Math.abs(c.x1-previous.columns[0].x1)<Math.max(6,canvas.width*.008));if(match>=0&&cols.length-match===previous.columns.length&&cols.slice(match).every((c,i)=>Math.abs(c.x2-previous.columns[i].x2)<Math.max(8,canvas.width*.012))){if(labels.some(a=>a.i>=match&&a.k!==a.i-match))throw new Error('Tiêu đề ngày hai buổi không khớp.');return {columns:cols.slice(match),verified:previous.verified};}}
  const widths=cols.map(c=>c.x2-c.x1), typical=median(widths.slice(1));let skip=0;while(skip<2&&widths[skip]<typical*.57)skip++;if(skip>0&&cols.length-skip>=5&&cols.length-skip<=7){if(labels.some(a=>a.i>=skip&&a.k!==a.i-skip))throw new Error('Tiêu đề ngày không khớp với khung cột.');return {columns:cols.slice(skip),verified:false};}
  if(cols.length===8){if(labels.some(a=>a.i>=1&&a.k!==a.i-1))throw new Error('Tiêu đề ngày không khớp với khung cột.');return {columns:cols.slice(1),verified:false};}
  throw new Error('Không xác định chắc cột Thứ 2. Chọn vùng chỉ gồm các ô môn học (không gồm cột tiết).');
}
function manualLayout(canvas,manual){const count=Number(manual.days);if(![5,6,7].includes(count)||!Array.isArray(manual.regions)||manual.regions.length!==2)throw new Error('Chọn đủ hai vùng sáng, chiều và số cột ngày.');const sessions=manual.regions.map((r,i)=>{let x1=Math.round(r.x1*canvas.width),x2=Math.round(r.x2*canvas.width),y1=Math.round(r.y1*canvas.height),y2=Math.round(r.y2*canvas.height),n=i?4:5;if(x1<0||y1<0||x2>canvas.width||y2>canvas.height||x2-x1<count*20||y2-y1<n*15)throw new Error('Vùng chọn quá nhỏ hoặc không hợp lệ.');let rows=Array.from({length:n},(_,j)=>({id:ROW_IDS[(i?5:0)+j],y1:Math.round(y1+(y2-y1)*j/n),y2:Math.round(y1+(y2-y1)*(j+1)/n)}));const candidates=horizontalLines(canvas).filter(l=>l.y>=y1-8&&l.y<=y2+8&&l.left<=x1+12&&l.right>=x2-12);if(candidates.length===n+1)rows=rows.map((r,j)=>({...r,y1:candidates[j].y,y2:candidates[j+1].y}));let columns=Array.from({length:count},(_,j)=>({x1:Math.round(x1+(x2-x1)*j/count),x2:Math.round(x1+(x2-x1)*(j+1)/count)}));try{const found=columnsIn(canvas,rows,x1,x2).filter(c=>c.x1>=x1-8&&c.x2<=x2+8);if(found.length===count)columns=found;}catch{}return {rows,columns,header:null};});return {width:canvas.width,height:canvas.height,headerTop:Math.round(manual.regions[0].y1*canvas.height),sessions};}
function readValue(data){const original=String(data.text||'').trim(),raw=original.replace(/\s+/g,' '),lines=original.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);let norm=normalizeRecognizedSubject(raw);if(norm.uncertain&&lines.length>1){const first=normalizeRecognizedSubject(lines[0]);if(!first.uncertain&&first.value){norm={value:first.value+'\n'+lines.slice(1).join('\n'),uncertain:true};}}return {raw,value:norm.value,uncertain:norm.uncertain,confidence:Number(data.confidence)||0};}
function chooseRead(a,b){if(!b)return a;if(a.value===b.value&&a.value)return {...(a.confidence>=b.confidence?a:b),uncertain:a.uncertain&&b.uncertain};if(!a.value)return {...b,uncertain:true};if(!b.value)return {...a,uncertain:true};const quality=r=>r.confidence+(r.uncertain?0:24);return {...(quality(b)>quality(a)?b:a),uncertain:true};}
export async function scanTKBLocally(file,onProgress=()=>{},options={}) {
  if(!file||(!/^image\/(png|jpeg|webp)$/i.test(file.type)&&!(file.type===''&&/\.(png|jpe?g|webp)$/i.test(file.name))))throw new Error('Chỉ hỗ trợ PNG, JPG, WebP.');if(file.size>18*1024*1024)throw new Error('Ảnh vượt 18 MB.');const url=URL.createObjectURL(file);let worker=null;
  const checkCancelled=()=>{if(options.isCancelled?.())throw new Error('Đã hủy quét.');};
  try{checkCancelled();onProgress('Đang đọc ảnh...',5);const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('Không đọc được ảnh.'));i.src=url;});const scale=Math.min(1,2600/Math.max(img.naturalWidth,img.naturalHeight)),base=canvasOf(img.naturalWidth*scale,img.naturalHeight*scale),ctx=base.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,base.width,base.height);ctx.drawImage(img,0,0,base.width,base.height);
    const {canvas,angle}=options.manual?{canvas:base,angle:0}:deskew(base);onProgress('Đang xác định hàng và cột...',12);const layout=options.manual?manualLayout(canvas,options.manual):detectTKBGeometry(canvas);
    checkCancelled();onProgress('Đang tải OCR tiếng Việt...',18);const Tess=await loadLocalOCR();checkCancelled();worker=await Tess.createWorker(['vie','eng']);checkCancelled();const warnings=[];let previous=null;for(const s of layout.sessions){checkCancelled();if(options.manual){s.days=s.columns;}else{const map=await mapDays(worker,canvas,s,previous);s.days=map.columns;previous=map;if(!map.verified)warnings.push('Chưa đọc chắc tiêu đề ngày; đối chiếu cột Thứ 2 trong ảnh.');}}
    if(layout.sessions[0].days.length!==layout.sessions[1].days.length)throw new Error('Số cột ngày hai buổi không khớp. Hãy chọn vùng thủ công.');
    onProgress('Đang đọc ngày hiệu lực...',24);let date='';if(layout.headerTop>12){const header=cellImage(canvas,{x1:0,y1:0,x2:canvas.width,y2:layout.headerTop},'gray');if(!header.blank){const d=await recognize(worker,header.canvas,6);const raw=String(d.text||'');const lines=raw.split(/\n/);const target=lines.find(l=>/tac dung|ap dung|hieu luc/i.test(asciiVN(l)));date=target?extractEffectiveDate(target):'';if(!date&&raw.match(/\d{1,2}[\/.\-]\d{1,2}[\/.\-]20\d{2}/g)?.length===1)date=extractEffectiveDate(raw);}}
    if(!date&&layout.headerTop>=12){const rightHeader=cellImage(canvas,{x1:Math.floor(canvas.width*.65),y1:Math.floor(layout.headerTop*.40),x2:canvas.width,y2:layout.headerTop},'gray');if(!rightHeader.blank){const d=await recognize(worker,rightHeader.canvas,7);date=extractEffectiveDate(d.text);}}
    const effectiveDate=date||nextMondayVietnamISO();if(!date)warnings.push('Chưa đọc được ngày hiệu lực; mặc định thứ Hai tuần sau, cần kiểm tra.');if(angle)warnings.push('Đã cân ảnh '+angle.toFixed(1)+'°.');if(options.manual)warnings.push('Đã dùng vùng do người dùng chọn; kiểm tra các ô có đường kẻ không đều.');const completeDays=layout.sessions[0].days.length;if(completeDays<7)warnings.push('Chỉ có '+completeDays+' cột ngày; ngày còn lại để trống.');
    const grid=ROW_IDS.map(id=>({id,cols:Array(7).fill('')})),uncertainCells=[],cellDetails={},cells=[];
    for(const s of layout.sessions)for(const row of s.rows)for(let ci=0;ci<s.days.length;ci++){const box={...s.days[ci],y1:row.y1,y2:row.y2};const crop=cellImage(canvas,box);const key=row.id+'-'+ci;cellDetails[key]={box,raw:'',confidence:null};if(!crop.blank)cells.push({row,ci,key,box,crop});}
    if(!cells.length)throw new Error('Không thấy chữ trong vùng môn học.');
    for(let i=0;i<cells.length;i++){checkCancelled();const {row,ci,key,box,crop}=cells[i];onProgress('Đang đọc ô '+(i+1)+'/'+cells.length+' • '+row.id+' / '+(ci===6?'CN':'T'+(ci+2)),25+Math.round(72*i/cells.length));const a=readValue(await recognize(worker,crop.canvas,crop.multiline?6:7));let b=null;checkCancelled();if(a.uncertain||a.confidence<72||!a.value){const alternative=cellImage(canvas,box,'binary');b=readValue(await recognize(worker,alternative.canvas,crop.multiline?11:6));}const best=chooseRead(a,b);grid[ROW_IDS.indexOf(row.id)].cols[ci]=best.value.slice(0,150);cellDetails[key]={box,raw:best.raw,confidence:best.confidence,alternative:b&&b.raw!==a.raw?(best.raw===a.raw?b.raw:a.raw):''};if(best.uncertain||best.confidence<65||!best.value)uncertainCells.push(key);}
    if(!grid.some(r=>r.cols.some(Boolean)))throw new Error('OCR không đọc được nội dung. TKB cũ được giữ nguyên.');onProgress('Hoàn tất, kiểm tra kết quả.',100);return {grid,effectiveDate,dateSource:date?'image':'default',warnings:[...new Set(warnings)],uncertainCells,completeDays,scannedCount:cells.length,cellDetails,preview:canvas.toDataURL('image/jpeg',.9),width:canvas.width,height:canvas.height};
  } finally {if(worker)await worker.terminate().catch(()=>{});URL.revokeObjectURL(url);}
}
