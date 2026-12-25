import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
const repo = process.cwd();
const [baseline, candidate, ...extra] = process.argv.slice(2);
if (!baseline || !candidate || extra.length) throw new Error('기준·후보 editor-web-view HTML을 지정하세요.');
const bundles = { baseline: resolve(baseline), candidate: resolve(candidate) };
const { chromium } = createRequire(`${repo}/package.json`)('playwright');
const { editorNotebook } = await import(`${repo}/apps/web/tests/fixtures/editor-notebook.ts`);
const browser = await chromium.launch({ headless: true });
const median = xs => { const a = [...xs].sort((x,y)=>x-y); return (a[Math.floor(a.length/2)] + a[Math.floor((a.length-1)/2)])/2; };
const percentile=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1];
const notebook = editorNotebook(100);
const segments = [[5, 'draft-수정😀!'], [51, 'review-실험🙂?'], [99, 'saved-완료🎉.']];
const samples = segments.map(([section,text]) => [section, Array.from(text.repeat(7))]);
const roundCount = Number(process.env.ROUNDS ?? 7);
let referenceHash;
async function run(side, isProfile) {
  const bundle = bundles[side];
  if (!bundle) throw new Error('PROFILE은 baseline 또는 candidate여야 해요.');
  const html = await readFile(bundle, 'utf8');
  const page = await browser.newPage({ viewport: {width:393,height:690}, isMobile:true, hasTouch:true, deviceScaleFactor:1 });
  await page.route('https://editor.test/', route=>route.fulfill({ contentType:'text/html',body:html }));
  await page.addInitScript(() => {
    window.bench = { messages: [], ms: [], ready: false, listening: false, lastInput: null, errors: [] };
    document.addEventListener('beforeinput', () => { if (window.bench.listening) window.bench.lastInput = performance.now(); }, true);
    window.ReactNativeWebView = { postMessage(raw) {
      const message = JSON.parse(raw);
      if (message.type === 'ready') window.bench.ready = true;
      if (message.type !== 'change' || !window.bench.listening) return;
      window.bench.messages.push(raw);
      if (window.bench.lastInput === null) window.bench.errors.push('no beforeinput');
      else window.bench.ms.push(performance.now() - window.bench.lastInput);
      window.bench.lastInput = null;
    }};
  });
  try {
    await page.goto('https://editor.test/');
    await page.waitForFunction(() => window.bench.ready);
    await page.evaluate(content => window.__mdReceive(JSON.stringify({type:'init',markdown:content,dark:false})), notebook);
    const sampleStructure=await page.evaluate(()=>{
      const root=document.querySelector('.tiptap');
      return { blockCount: root.children.length, listCount: root.querySelectorAll('ul,ol').length, quotes: root.querySelectorAll('blockquote').length, code: root.querySelectorAll('pre').length, chars: root.editor.state.doc.textContent.length };
    });
    if (sampleStructure.blockCount < 600 || sampleStructure.quotes < 90 || sampleStructure.code < 90) throw Error(JSON.stringify(sampleStructure));
    const focus = async section => {
      const start = page.locator('.tiptap h2').nth(section - 1);
      await start.scrollIntoViewIfNeeded();
      await start.click({ position:{x:12,y:10} });
      await page.keyboard.press('End');
    };
    await focus(2);
    await page.evaluate(() => { window.bench.listening = true; });
    await page.keyboard.insertText('w');
    const coldMs = await page.evaluate(() => {
      const bench = window.bench;
      if (bench.messages.length !== 1 || bench.ms.length !== 1 || bench.errors.length) throw Error('Cold edit did not send one snapshot');
      const cold = bench.ms[0];
      bench.listening = false;
      bench.messages = [];
      bench.ms = [];
      return cold;
    });
    for (const letter of 'armup' + 'warmup'.repeat(2)) await page.keyboard.insertText(letter);
    const profileSession = isProfile ? await page.context().newCDPSession(page) : null;
    if (profileSession) { await profileSession.send('Profiler.enable'); await profileSession.send('Profiler.setSamplingInterval', {interval:100}); }
    await page.evaluate(() => { window.bench.listening = true; });
    if (profileSession) await profileSession.send('Profiler.start');
    let wallMs = 0;
    for (const [section, letters] of samples) {
      await focus(section);
      const start=performance.now();
      for (const letter of letters) await page.keyboard.insertText(letter);
      wallMs += performance.now() - start;
      await page.waitForFunction(() => window.bench.lastInput === null);
    }
    if (profileSession) {
      const {profile} = await profileSession.send('Profiler.stop');
      await writeFile(resolve(dirname(bundle), `${side}.cpuprofile`), JSON.stringify(profile));
    }
    const { ms, messages, errors, exact } = await page.evaluate(() => {
      const editor = document.querySelector('.tiptap').editor;
      const { ms, messages, errors } = window.bench;
      const last = JSON.parse(messages.at(-1));
      return { ms, messages, errors, exact: last.markdown === editor.getMarkdown() && last.chars === editor.state.doc.textContent.length };
    });
    const edits = samples.reduce((sum,[, letters]) => sum + letters.length, 0);
    if (messages.length !== edits || ms.length !== edits || errors.length || !exact) throw Error(JSON.stringify({count:messages.length,timings:ms.length,edits,errors,exact}));
    const hash = createHash('sha256').update(messages.join('\n')).digest('hex');
    if (referenceHash === undefined) referenceHash = hash;
    else if (hash !== referenceHash) throw Error(`Transcript mismatch: ${hash} != ${referenceHash}`);
    return { side, edits, srcBytes: Buffer.byteLength(notebook), wireBytes: messages.reduce((sum, msg) => sum + Buffer.byteLength(msg), 0), ...sampleStructure, coldMs, p50Ms: median(ms), p95Ms:percentile(ms,.95), wallMs, hash };
  } finally { await page.close(); }
}
try {
  if (process.env.PROFILE) {
    console.log(JSON.stringify(await run(process.env.PROFILE, true)));
  } else {
    for(let i=0; i<roundCount; i++) for(const side of ['baseline','candidate']) console.log(JSON.stringify(await run(side, false)));
  }
} finally { await browser.close(); }
