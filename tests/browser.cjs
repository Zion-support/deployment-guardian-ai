const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const copy=require('../scripts/locales.json');
async function check(files, chromium, launchOptions = {}) {
  const assert = require('node:assert/strict');
  const origin = 'https://ziontechgroup.com';
  const readme=fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
  assert.doesNotMatch(readme,/AI deployment gatekeeper|Pre-deploy risk scoring|Integrates with CI\/CD to gate promotions/);
  assert.match(readme,/does not monitor a service, score releases, integrate with CI\/CD/);
  const prefix = '/deployment-guardian-ai/';
  const entries = [['en','','en'],['pt-BR','pt-br','pt'],['es','es','es'],['fr','fr','fr'],['de','de','de']];
  const filename = suffix => suffix ? 'index-' + suffix + '.html' : 'index.html';
  const href = suffix => origin + prefix + (suffix ? filename(suffix) : '');
  const browser = await chromium.launch(launchOptions);
  try {
    for (const width of [390,1366]) for (const [lang,suffix,dir] of entries) {
      const page = await browser.newPage({viewport:{width,height:768}});
      const guide = origin + '/zion-app-network/app-network-operations-evidence-checklist-2026' + (suffix && '-' + suffix) + '.html#before-work';
      const directory = origin + '/zion-app-network/directory-' + dir + '.html';
      const networkCta = lang === 'en' ? origin + '/zion-app-network/' : directory;
      const discovery=origin+'/'+dir+'/discovery/#dq';
      assert.ok(readme.includes(discovery));
      await page.route('**/*', route => {
        const u = new URL(route.request().url());
        if (u.origin !== origin) return route.abort();
        if (u.pathname.startsWith(prefix)) {
          const name = u.pathname.slice(prefix.length) || 'index.html';
          if (files[name]) return route.fulfill({contentType:'text/html; charset=utf-8',body:files[name]});
        }
        if (u.href === discovery.split('#')[0]) {
          assert.equal(route.request().method(),'GET');
          assert.equal(route.request().postData(),null);
          return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><main><h1 id="dq">Discovery fixture</h1></main></html>'});
        }
        if (u.href === guide.split('#')[0] || u.href === directory || u.href === networkCta) {
          return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><main><h1 id="before-work">Reference fixture</h1></main></html>'});
        }
        return route.abort();
      });
      const response = await page.goto(href(suffix) + '#rollout-example');
      assert.equal(response.status(),200);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.locator('#rollout-example').getAttribute('tabindex'),'-1');
      await page.waitForFunction(() => document.activeElement?.id === 'rollout-example', undefined, {timeout:5000});
      assert.equal(await page.locator('#rollout-example').evaluate(el => el === el.ownerDocument.activeElement),true);
      console.log(lang+' '+width+'px: native fragment focus OK');
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),href(suffix));
      assert.equal(await page.locator('form, input, select, textarea, button, script, iframe').count(),0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),true);
      const locale=copy[lang];
      assert.equal(await page.locator('#rollout-example').innerText(),locale.copy[3]);
      assert.deepEqual(await page.locator('#rollout-example ~ ol > li').allTextContents(),locale.copy.slice(5,8));
      assert.equal(await page.locator('.overview details').getAttribute('open')!==null,lang==='en');
      assert.equal(await page.locator('.overview details > div').getAttribute('lang'),'en');
      const overviewCopy=await page.locator('.overview details > div').textContent();
      assert.match(overviewCopy,/does not monitor services, score releases, connect to CI\/CD/);
      assert.doesNotMatch(overviewCopy,/instant auto-rollback for safe deployments/);
      const link=page.locator('#free-discovery');
      assert.equal(await link.getAttribute('href'),discovery);
      assert.equal(await link.getAttribute('lang'),lang);
      assert.equal(await link.getAttribute('hreflang'),lang);
      assert.equal(await link.innerText(),locale.discoveryLink);
      assert.equal(await page.locator('#discovery-handoff').innerText(),locale.discoveryLink+'. '+locale.discoveryNote);
      assert.equal(await page.locator('#network-cta').getAttribute('href'),networkCta);
      assert.equal(await page.locator('#network-cta').getAttribute('hreflang'),lang === 'en' ? null : lang);
      assert.equal(await page.locator('nav [aria-current="page"]').getAttribute('hreflang'),lang);
      for (const [l,s] of entries) {
        assert.equal(await page.locator('nav a[hreflang="'+l+'"]').evaluate(e=>e.href),href(s));
        assert.equal(await page.locator('link[rel=alternate][hreflang="'+l+'"]').getAttribute('href'),href(s));
      }
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'field-evidence');
      assert.equal(await page.locator(':focus').getAttribute('hreflang'),lang);
      assert.equal(await page.locator(':focus').getAttribute('href'),guide);
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'directory-return');
      assert.equal(await page.locator(':focus').getAttribute('hreflang'),lang);
      assert.equal(await page.locator(':focus').getAttribute('href'),directory);
      await Promise.all([page.waitForURL(directory),page.keyboard.press('Enter')]);
      await page.goBack();
      await page.locator('#field-evidence').press('Enter');
      await page.waitForURL(guide);
      await page.goBack();
      const [nextLang,nextSuffix] = entries[(entries.findIndex(x=>x[0]===lang)+1)%entries.length];
      await page.locator('nav a[hreflang="'+nextLang+'"]').press('Enter');
      await page.waitForURL(href(nextSuffix));
      assert.equal(await page.locator('html').getAttribute('lang'),nextLang);
      console.log(lang+' '+width+'px: keyboard, language and links OK');
      await page.goto(href(suffix));
      for (const [choice] of entries) {
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('hreflang'),choice);
      }
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'network-cta');
      await Promise.all([page.waitForURL(networkCta),page.keyboard.press('Enter')]);
      await page.getByRole('heading',{name:'Reference fixture'}).waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      console.log(lang+' '+width+'px: native hero link keyboard destination OK');
      // New CTA follows the two unchanged original evidence/directory anchors.
      await page.goto(href(suffix)+'#rollout-example');
      await page.waitForFunction(() => document.activeElement?.id === 'rollout-example', undefined, {timeout:5000});
      for (const id of ['field-evidence','directory-return','free-discovery']) {
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('id'),id);
      }
      await Promise.all([page.waitForURL(discovery),page.keyboard.press('Enter')]);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.locator('#dq').count(),1);
      await page.goBack();
      assert.equal(page.url(),href(suffix)+'#rollout-example');
      assert.deepEqual(await page.locator('#rollout-example ~ ol > li').allTextContents(),locale.copy.slice(5,8));
      assert.equal(await page.locator('form, input, select, textarea, button, script, iframe').count(),0);
      assert.equal(await page.locator('.overview details').getAttribute('open')!==null,lang==='en');
      console.log(lang+' '+width+'px: native Discovery GET-only keyboard roundtrip, original fictional evidence checklist and no controls preserved');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
const names = ['index.html','index-pt-br.html','index-es.html','index-fr.html','index-de.html'];
const files = Object.fromEntries(names.map(name => [name,fs.readFileSync(path.join(__dirname,'..',name),'utf8')]));
check(files,chromium).catch(e=>{console.error(e);process.exitCode=1;});
