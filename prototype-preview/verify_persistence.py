import os, json, tempfile, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as folder, sync_playwright() as p:
 root=Path(folder)
 origin=os.environ.get('STILLROOM_URL','http://127.0.0.1:5173')
 errors=[]
 def launch():
  ctx=p.chromium.launch_persistent_context(str(root/'profile'),headless=True)
  t=ctx.pages[0]
  t.set_default_timeout(6000)
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(origin,wait_until='networkidle')
  return ctx,t
 def click(n):t.get_by_text(n,exact=True).filter(visible=True).first.click()
 def lab():
  click('Delivery')
  t.locator('.kit-actions button').first.click()
 def saved():
  t.locator('.avatar:visible').first.click()
  t.get_by_text('Saved on this device',exact=True).wait_for()
  with t.expect_download() as backup:click('Download backup')
  data=json.loads(backup.value.path().read_bytes())
  data.pop('saved')
  return data
 ctx,t=launch()
 click('Business')
 click('New inquiry')
 for name,value in dict(client='Restart Studio',phone='9123456789',shoot='Wedding',date='2028-02-11',budget='45000').items():
  t.locator(f'dialog[open] input[name={name}]').fill(value)
 t.reload(wait_until='networkidle')
 click('Business')
 click('New inquiry')
 assert t.locator('dialog[open] input[name=client]').input_value()=='Restart Studio'
 click('Add inquiry')
 click('Create quote')
 t.locator('dialog[open] input[type=time]').first.fill('13:45')
 t.reload(wait_until='networkidle')
 click('Business')
 click('Create quote')
 assert t.locator('dialog[open] input[type=time]').first.input_value()=='13:45'
 click('Move to quoted')
 click('Done')
 click('New inquiry')
 assert not t.locator('dialog[open] input[name=client]').input_value()
 t.keyboard.press('Escape')
 lab()
 photo=root/'Local capture.png'
 t.screenshot(path=photo)
 t.locator('.delivery-kit dialog input[type=file]').first.set_input_files(photo)
 t.locator('.kit-caption').filter(has_text='Local capture.png').wait_for()
 t.locator('.kit-tabs button').last.click()
 t.get_by_label('Event preset').select_option('School')
 t.get_by_label('Requested return date').fill('2029-04-15')
 t.keyboard.press('Escape')
 click('Culling')
 before=saved()
 assert any(l['clientName']=='Restart Studio' for l in before['leads'])
 ctx.close()
 photo.unlink()
 ctx,t=launch()
 assert saved()==before
 t.reload(wait_until='networkidle')
 lab()
 t.locator('.kit-caption').filter(has_text='Local capture.png').wait_for()
 with t.expect_download(timeout=8000) as result:t.locator('.delivery-kit dialog .primary').click()
 with zipfile.ZipFile(result.value.path()) as z:
  assert len(z.namelist())==1 and z.read(z.namelist()[0]).startswith(b'\xff\xd8')
 t.locator('.kit-tabs button').last.click()
 assert t.get_by_label('Requested return date').input_value()=='2029-04-15'
 t.keyboard.press('Escape')
 click('Culling')
 assert saved()==before
 assert not errors, errors
 ctx.close()
 ctx,t=launch()
 stale=ctx.new_page()
 stale.set_default_timeout(6000)
 stale.goto(origin,wait_until='networkidle')
 def draft(page,value):
  page.bring_to_front()
  for title in ['Business','New inquiry']:
   page.get_by_text(title,exact=True).filter(visible=True).first.click()
  field=page.locator('dialog[open] input[name=client]')
  field.fill(value)
  assert field.input_value()==value,field.input_value()
 stale.get_by_text('Business',exact=True).filter(visible=True).first.click()
 stale.get_by_text('New inquiry',exact=True).filter(visible=True).first.click()
 staleField=stale.locator('dialog[open] input[name=client]')
 assert staleField.input_value()==''
 draft(t,'Newer draft')
 t.keyboard.press('Escape')
 t.locator('.avatar:visible').first.click()
 t.get_by_text('Saved on this device',exact=True).wait_for()
 stale.bring_to_front()
 assert staleField.input_value()==''
 staleField.fill('Stale draft')

 stale.locator('.storage-warning').filter(has_text='Another tab').wait_for(state='attached')
 ctx.close()
 ctx,t=launch()
 click('Business')
 click('New inquiry')
 assert t.locator('dialog[open] input[name=client]').input_value()=='Newer draft'
 click('Clear draft')
 assert not t.locator('dialog[open] input[name=client]').input_value()
 t.keyboard.press('Escape')
 click('Culling')
 assert saved()==before
 ctx.close()
 ctx,t=launch()
 t.evaluate("""() => {const original=IDBObjectStore.prototype.put; IDBObjectStore.prototype.put=function(...args){ IDBObjectStore.prototype.put=original; throw new Error('Simulated failure')}}""")
 draft(t,'Retry draft')
 assert t.locator('dialog[open] input[name=client]').input_value()=='Retry draft'
 t.keyboard.press('Escape')
 click('Retry save')
 t.locator('.storage-warning').wait_for(state='detached')
 t.locator('.avatar:visible').first.click()
 t.get_by_text('Saved on this device',exact=True).wait_for()
 t.reload(wait_until='networkidle')
 click('Business')
 click('New inquiry')
 assert t.locator('dialog[open] input[name=client]').input_value()=='Retry draft'
 ctx.close()
 ctx,t=launch()
 t.add_init_script("indexedDB.open=()=>{throw new Error('Storage blocked')}")
 t.reload(wait_until='networkidle')
 t.get_by_text('Try again',exact=True).wait_for()
 ctx.close()
 ctx,t=launch()
 assert saved()==before
 ctx.close()
 print('Draft recovery, stale tab protection, retry and storage denial passed')
 print('Persistent profile, restart, deleted source, photo export and refresh passed')
