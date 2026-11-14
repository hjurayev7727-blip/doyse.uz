"""apps/api/wrangler.toml dan sinov muhiti sozlamasini yasaydi (alohida fayl saqlanmaydi — prod sozlamasidan orqada qolmasin).
Sinov: o'z bazasi va video ombori, cron yo'q, bot jim (MUTE), to'lov sinov rejimida, A+ va umumiy profil bazasiga ulanmaydi."""
import pathlib, re, sys

src, out, d1 = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3]
assert re.fullmatch(r'[0-9a-f-]{36}', d1), 'SINOV_D1_ID noto\'g\'ri (scripts/sinov.env)'
t = src.read_text()

def sub(pat, new, n=1):
    global t
    t, c = re.subn(pat, new, t, flags=re.M)
    assert c == n, f'{pat}: {c} ta topildi, {n} kutilgan'

sub(r'^name = "doyse-api"$', 'name = "doyse-api-sinov"')
# prod route'lari (doyse.uz, www, admin, mini) o'rniga faqat sinov; workers.dev o'chiq — Access qulfini aylanib o'tmasin
sub(r'^workers_dev = true\nroutes = \[\n(?:  .*\n)+\]$', 'workers_dev = false\nroutes = [{ pattern = "sinov.doyse.uz/api*", zone_name = "doyse.uz" }]')
sub(r'^database_name = "doyse"$', 'database_name = "doyse-sinov"')
sub(r'^database_id = "[0-9a-f-]{36}"$', f'database_id = "{d1}"')
sub(r'^bucket_name = "doyse-video"$', 'bucket_name = "doyse-video-sinov"')
sub(r'^crons = \[.*\]$', 'crons = []')
sub(r'^APP_URL = .*$', 'APP_URL = "https://sinov.doyse.uz"\nEXTRA_ORIGIN = "https://sinov.doyse.uz"\nMUTE = "1"\nPAYME_TEST = "1"')
t = re.sub(r'^MINI_URL = .*\n', '', t, flags=re.M)   # 15.11: sinov boti eskicha sinov.doyse.uz/talaba ni ochadi (mini.doyse.uz — prod)
for k in ['PAYME_LIVE', 'HAMJAMIYAT_CHAT_ID', 'HUB_URL', 'HUB_ANON_KEY', 'APLUS_URL', 'APLUS_PAYME_URL', 'ILMIY_PAYME_URL']:
    sub(rf'^{k} = .*\n', '')
assert 'doyse.uz' not in re.sub(r'#.*', '', t).replace('sinov.doyse.uz', '').replace('zone_name = "doyse.uz"', ''), 'sinov sozlamasida prod manzili qoldi'
out.write_text('# AVTOMATIK: scripts/sinov-config.py — qo\'lda tahrir qilinmaydi\n' + t)
