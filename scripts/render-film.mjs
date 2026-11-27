import { execFileSync,spawn } from 'node:child_process';
import { mkdir,mkdtemp,rename,rm,writeFile } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=join(root,'film','shiomi-pier.mp4');
const fps=30,width=1920,height=1080;
const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg';

async function render() {
  execFileSync(ffmpeg,['-version'],{stdio:'ignore'});
  await mkdir(dirname(output),{recursive:true});
  const work=await mkdtemp(join(dirname(output),'.render-'));
  const soundtrack=join(work,'location.wav'),movie=join(work,'film.mp4');
  let server,browser,encoder;
  try {
    server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
    await server.listen();
    const args=['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling'];
    if(process.platform==='win32')args.push('--use-angle=d3d11');
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args});
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?film=1');
    await page.waitForFunction(()=>Boolean(window.shiomiFilm),null,{timeout:120000});
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const seconds=await page.evaluate(()=>window.shiomiFilm.duration),frames=Math.round(seconds*fps);
    console.log('Rendering '+frames+' frames at '+width+' × '+height+' and '+fps+' fps');
    const wave=await page.evaluate(async()=>{
      const {renderSoundtrack}=await import('/scripts/film-audio.js');
      return renderSoundtrack();
    });
    await writeFile(soundtrack,Buffer.from(wave,'base64'));
    encoder=spawn(ffmpeg,['-hide_banner','-loglevel','error','-nostdin','-f','image2pipe',
      '-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-i',soundtrack,
      '-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','medium','-crf','18',
      '-maxrate','12M','-bufsize','18M','-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p',
      '-color_range','tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
      '-af','volume=5dB','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',
      '-metadata','title=Shiomi Pier · 05:46 AM',movie],{stdio:['pipe','ignore','inherit']});
    const finished=new Promise(resolve=>{
      encoder.once('error',error=>resolve({error}));encoder.once('close',code=>resolve({code}));
    });
    encoder.stdin.on('error',()=>{}); // A rejected write below reports an encoder that closed early.
    const cdp=await page.context().newCDPSession(page);
    for(let frame=0;frame<frames;frame++){
      if(errors.length)throw new Error(errors.join('\n'));
      await page.evaluate(t=>new Promise(resolve=>{
        window.shiomiFilm.seek(t);
        requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()));
      }),frame/fps);
      const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:97,fromSurface:true,optimizeForSpeed:true});
      await new Promise((resolve,reject)=>encoder.stdin.write(Buffer.from(data,'base64'),e=>e?reject(e):resolve()));
      if((frame+1)%(fps*3)===0)console.log('Captured '+(frame+1)+' / '+frames);
    }
    if(errors.length)throw new Error(errors.join('\n'));
    encoder.stdin.end();
    const status=await finished;
    if(status.error)throw status.error;
    if(status.code!==0)throw new Error('FFmpeg exited with code '+status.code);
    await rename(movie,output);
    console.log(output);
  } finally {
    if(encoder && encoder.exitCode===null)encoder.kill();
    try { await browser?.close(); }
    finally {try {await server?.close();} finally {await rm(work,{recursive:true,force:true});}}
  }
}

render().catch(e=>{console.error(e);process.exitCode=1;});
