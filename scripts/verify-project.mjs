// No npm dependencies required. Run: node scripts/verify-project.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(import.meta.dirname, '..');
const required = ['index.html','style.css','portal.css','app.js','portal.js','questions.js','vocabulary.js','explore.js','assets/hd2d/world.png',
  'assets/hd2d/topic-01.png','assets/hd2d/topic-02-cellar.png','assets/hd2d/topic-03.png',
  'assets/hd2d/topic-04.png','assets/hd2d/topic-05.png'];
required.push("integration/avatar-sprite.mjs");
for(const id of ["leo","luna"]){
  const dir="assets/characters/"+id+"/";
  required.push(dir+"atlas.json",dir+"spritesheet.png",dir+"reference.png");
}
const missing = required.filter(f => !fs.existsSync(path.join(root, f)));
if(missing.length) throw new Error('Missing required files: ' + missing.join(', '));
for(const file of required.filter(x=>x.endsWith('.webp'))){
  const data = fs.readFileSync(path.join(root,file));
  if(data.subarray(0,4).toString()!=='RIFF' || data.subarray(8,12).toString()!=='WEBP'){
    throw new Error('Invalid WebP asset: '+file);
  }
}
for(const file of required.filter(x=>x.endsWith('.png'))){
  const data=fs.readFileSync(path.join(root,file));
  if(data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a') throw new Error('Invalid PNG: '+file);
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const file of ['style.css','portal.css','app.js','portal.js','questions.js','vocabulary.js','explore.js','assets/hd2d/world.png']){
  if(!html.includes(file)) throw new Error('HTML does not reference '+file);
}
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'questions.js'),'utf8'),context,{filename:'questions.js'});
const topics=context.window.ENGLISH_QUEST_TOPICS;
const expected=['Free Time','The Old House','Get Dressed','The Robot','At The Beach'];
if(!Array.isArray(topics) || topics.length!==5) throw new Error('Exactly five topics are required.');
const ids=new Set();
for(let t=0;t<topics.length;t++){
  const topic=topics[t];
  if(topic.title!==expected[t]) throw new Error(`Unexpected topic ${t+1}: ${topic.title}`);
  if(topic.questions.length!==20) throw new Error(`Topic ${topic.title} must have 20 questions`);
  for(const q of topic.questions){
    if(ids.has(q.id)) throw new Error('Duplicate question ID: '+q.id);
    ids.add(q.id);
    if(typeof q.prompt!=='string' || !q.prompt.trim() ||
       !Array.isArray(q.options) || q.options.length!==3 ||
       !Number.isInteger(q.correct) || q.correct<0 || q.correct>=q.options.length){
      throw new Error('Invalid question: '+q.id);
    }
  }
}
console.log(`PASS: ${topics.length} topics, ${ids.size} valid questions, and ${required.length} required files.`);

const portal=fs.readFileSync(path.join(root,'portal.js'),'utf8');
for(const route of ['home','topics','games','rewards','profile','teacher','login','settings']) {
  if (!portal.includes(`id:'${route}'`)) throw new Error('Missing navigation route: '+route);
}
for(const pathName of ['portal.css','portal.js']){
  if(!fs.existsSync(path.join(root,pathName))) throw new Error('Missing deployment/portal file: '+pathName);
}
console.log('PASS: all 8 interactive navigation routes and Pages deployment workflow are present.');

for(const file of ['vocabulary.js','explore.js']) vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
let count=0, generated=0;
for(const topic of topics){
  const groups=context.window.QUEST_VOCAB[topic.id];
  if(!Array.isArray(groups)||!groups.length) throw new Error('Missing vocabulary: '+topic.id);
  for(const group of groups){
    for(const word of group.words){if(word.length!==3||word.some(x=>typeof x!=='string'||!x.trim())) throw new Error('Invalid vocabulary: '+topic.id);count++;}
  }
  const quiz=context.window.QuestExplore.makeQuiz(groups);
  if(quiz.length!==20) throw new Error('Wrong generated quiz length');
  for(const q of quiz){if(!q.prompt||q.options.length!==3||new Set(q.options).size!==3||q.options.some(x=>typeof x!=='string'||!x)||!Number.isInteger(q.correct)||q.correct<0||q.correct>=3) throw new Error('Invalid generated question: '+topic.id);generated++;}
}
if(count!==86||generated!==100) throw new Error('Unexpected vocabulary or quiz count');
console.log('PASS: 86 vocabulary entries and 100 generated questions.');

for(const id of ['leo','luna']){
  const dir=path.join(root,'assets/characters',id);
  const atlas=JSON.parse(fs.readFileSync(path.join(dir,'atlas.json'),'utf8'));
  const image=fs.readFileSync(path.join(dir,atlas.image));
  if(atlas.id!==id || image.readUInt32BE(16)!==512 || image.readUInt32BE(20)!==512 ||
    atlas.frameWidth!==128 || atlas.frameHeight!==128 ||
    atlas.anchor.x!==64 || atlas.anchor.y!==118 || atlas.fps!==8 || atlas.frames.length!==16){
    throw new Error('Invalid avatar atlas: '+id);
  }
  for(const direction of ['down','left','right','up']){
    const row=atlas.rows[direction];
    for(let i=0;i<4;i++){
      const frame=atlas.frames.find(f=>f.direction===direction&&f.index===i);
      if(!frame || frame.rect.x!==i*128 || frame.rect.y!==row*128 || frame.rect.w!==128 || frame.rect.h!==128){
        throw new Error('Invalid frame: '+id+'/'+direction+'/'+i);
      }
    }
  }
}
console.log('PASS: both avatar atlases have valid dimensions, anchors and frame coordinates.');
