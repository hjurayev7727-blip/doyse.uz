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
PROD_D1 = re.search(r'^database_id = "([0-9a-f-]{36})"$', t, flags=re.M)[1]   # 20.11: kirish yozuvlari uchun prod bazasi (LOGIN_DB)
sub(r'^database_name = "doyse"$', 'database_name = "doyse-sinov"')
sub(r'^database_id = "[0-9a-f-]{36}"$', f'database_id = "{d1}"')
sub(r'^bucket_name = "doyse-video"$', 'bucket_name = "doyse-video-sinov"')
sub(r'^crons = \[.*\]$', 'crons = []')
sub(r'^APLUS_URL = .*$', 'APLUS_URL = "https://huquq.doyse.uz"\nAPLUS_RO = "1"')   # 20.11: aplus-preview Cloudflare Access ortida (server-server kirib bo'lmaydi) — Sertifikat prod A+ dan FAQAT O'QIYDI: APLUS_RO=1 yozuvni qulflaydi (apsync, web.aplus). APLUS_SSO_SECRET — wrangler secret put (sinov worker)
sub(r'^APP_URL = .*$', 'APP_URL = "https://sinov.doyse.uz"\nEXTRA_ORIGIN = "https://sinov.doyse.uz"\nMUTE = "1"\nPAYME_TEST = "1"\nAI_MOCK = "1"')   # 20.11: sinovda AI kaliti yo'q — AI tuzsin/kazus namuna javob qaytaradi (kod faqat APP_URL != prod bo'lganda ruxsat beradi)
t = re.sub(r'^MINI_URL = .*\n', '', t, flags=re.M)   # 15.11: sinov boti eskicha sinov.doyse.uz/talaba ni ochadi (mini.doyse.uz — prod)
for k in ['PAYME_LIVE', 'HAMJAMIYAT_CHAT_ID', 'HUB_URL', 'HUB_ANON_KEY', 'APLUS_PAYME_URL', 'ILMIY_PAYME_URL']:
    sub(rf'^{k} = .*\n', '')
t = t.rstrip('\n') + f'\n\n# 20.11 (egasi polli): sinovda Telegram orqali kirish — kirish so\'rovlari (wl_) prod bazasida, bot ularni tasdiqlaydi. Boshqa hech narsa bu bog\'lama orqali o\'qilmaydi/yozilmaydi (sayt.mjs lk()).\n[[d1_databases]]\nbinding = "LOGIN_DB"\ndatabase_name = "doyse"\ndatabase_id = "{PROD_D1}"\n'
assert 'doyse.uz' not in re.sub(r'#.*', '', t).replace('sinov.doyse.uz', '').replace('https://huquq.doyse.uz', '').replace('zone_name = "doyse.uz"', ''), 'sinov sozlamasida prod manzili qoldi'

# 15.11 (admin-sinov): admin paneli kirishi — Cloudflare Access. Qiymatlar gitga kirmaydi: scripts/sinov.env (gitignore) dan.
# admingw.mjs ular bo'lmasa hammaga «auth» qaytaradi (yopiq) — shuning uchun bu yerda yo'q bo'lsa to'xtaymiz.
def senv(path):
    d = {}
    for ln in pathlib.Path(path).read_text().splitlines():
        m = re.fullmatch(r'\s*(?:export\s+)?([A-Z0-9_]+)=(.*)', ln)
        if m: d[m[1]] = m[2].strip().strip('"\'')
    return d
E = senv(pathlib.Path(__file__).with_name('sinov.env'))
need = {'ACCESS_TEAM_DOMAIN': r'[a-z0-9-]+\.cloudflareaccess\.com', 'SINOV_ACCESS_AUD': r'[0-9a-f]{32,128}', 'SINOV_ADMIN_EMAILS': r'[^\s=,]+@[^\s=,]+=\d+(,[^\s=,]+@[^\s=,]+=\d+)*'}
bad = [k for k, rx in need.items() if not re.fullmatch(rx, E.get(k, ''))]
assert not bad, f"scripts/sinov.env: {', '.join(bad)} yo'q yoki noto'g'ri — docs/ADMIN-SINOV.md (b) bo'limi"
sub(r'^EXTRA_ORIGIN = "https://sinov.doyse.uz"$', 'EXTRA_ORIGIN = "https://sinov.doyse.uz"\n'
    f'CF_ACCESS_TEAM_DOMAIN = "{E["ACCESS_TEAM_DOMAIN"]}"\nCF_ACCESS_AUD_ADMIN = "{E["SINOV_ACCESS_AUD"]}"\nADMIN_EMAILS = "{E["SINOV_ADMIN_EMAILS"]}"')
out.write_text('# AVTOMATIK: scripts/sinov-config.py — qo\'lda tahrir qilinmaydi\n' + t)
