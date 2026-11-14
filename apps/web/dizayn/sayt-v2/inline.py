# Namunani bitta faylga yig'adi: shrift va rasmlar data: URI bo'ladi (preview va egasiga yuborish uchun)
import re,base64,mimetypes,os
h=open('index.html',encoding='utf8').read()
def uri(p):
    t={'.woff2':'font/woff2','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'}[os.path.splitext(p)[1]]
    return f'data:{t};base64,'+base64.b64encode(open(p,'rb').read()).decode()
h=re.sub(r'url\((\.\./\.\./site/fonts/[^)]+)\)',lambda m:f'url({uri(m[1])})',h)
h=re.sub(r'(src|href)="((?:\.\./\.\./site|img)/[^"]+)"',lambda m:f'{m[1]}="{uri(m[2])}"',h)
h=re.sub(r'url\((img/[^)]+)\)',lambda m:f'url({uri(m[1])})',h)
open('namuna.html','w',encoding='utf8').write(h)
print(len(h)//1024,'KB')
