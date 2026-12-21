exec(open('prototype-preview/verify.py',encoding='utf-8').read().split("snap('restored')")[0].replace('b.new_page(','b.new_page(device_scale_factor=0.5,'))
for area in ['Studio','Business','Automations']:
 nav(area)
 for item in t.locator('.subrow button').all_inner_texts():
  nav(item)
  snap('mini'+item)
nav('Home')
snap('miniHome')
t.get_by_title("Appearance").click()
for area in ['Home','Studio','Business','Automations']:
 nav(area)
 snap('night'+area)
 check()
b.close()
p.stop()
