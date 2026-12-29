"""Busca anúncios recentes em sites públicos de vagas e imprime um resumo em JSON.

Uso: python3 -I radar.py [ids já conhecidos separados por vírgula]
Só lê páginas públicas. Não se candidata, não faz login e não envia dados pessoais.
"""
import html, json, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

GUPY = {
    "a": ["sdr", "pré-vendas", "estágio comercial", "estágio vendas", "atendimento ao cliente", "assistente comercial"],
    "b": ["editor de vídeo", "audiovisual", "treinamento comercial", "consultor de vendas", "customer success", "estágio desenvolvimento"],
}
FREELAS = {"b": ["editor de video", "edição de reels"], "a": ["prospecção", "atendimento whatsapp"]}
visto = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else set()
agora = time.time()


def baixa(url):
    r = subprocess.run(["curl", "-sL", "--fail", "-m", "20", "-A", "Mozilla/5.0", url], capture_output=True, text=True, errors="replace")
    return r.stdout if r.returncode == 0 else None


def limpa(t, n):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(t or ""))).strip()[:n]


def gupy(p, termo):
    s = baixa(f"https://portal.gupy.io/job-search/term={quote(termo)}&workplaceTypes%5B%5D=remote")
    m = s and re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>', s, re.S)
    if not m:
        return f"gupy: {termo}"
    achou = []
    for v in (json.loads(m.group(1))["props"]["pageProps"].get("initialJobList") or {}).get("data") or []:
        pub = (v.get("publishedDate") or "")[:10]
        if pub and agora - time.mktime(time.strptime(pub, "%Y-%m-%d")) > 45 * 86400:
            continue
        d = limpa(v.get("description"), 9000)
        k = re.search(r"requisitos", d, re.I)
        achou.append({"id": f"vaga-gupy-{v['id']}", "para": p, "tit": v["name"].strip(), "emp": v.get("careerPageName"), "tipo": v.get("type"),
                      "pub": pub, "prazo": (v.get("applicationDeadline") or "")[:10], "link": v.get("jobUrl"), "requisitos": d[k.start():k.start() + 900] if k else d[:900],
                      "salario": re.findall(r"R\$ ?[\d.,]+", d)[:4], "jornada": re.findall(r"[^.;]{0,50}\b\d{1,2} ?(?:h|horas)\b[^.;]{0,40}", d)[:3]})
    return achou


def freela(p, termo):
    s = baixa(f"https://www.99freelas.com.br/projects?q={quote(termo)}")
    if not s:
        return f"99freelas: {termo}"
    achou = []
    for b in re.split(r'<li class="[^"]*result-item', s)[1:]:
        i, u, q = re.search(r'data-id="(\d+)"', b), re.search(r'href="(/project/[^"?]+)', b), re.search(r'Publicado:.*?cp-datetime="(\d+)"', b, re.S)
        if not (i and u and q) or agora - int(q.group(1)) / 1000 > 7 * 86400:
            continue
        c, n = re.search(r'data-content="([^"]*)"', b), re.search(r"Propostas: <b>(\d+)", b)
        achou.append({"id": f"vaga-99f-{i.group(1)}", "para": p, "tit": limpa(re.search(r'data-nome="([^"]*)"', b).group(1), 160), "emp": "99Freelas", "tipo": "freela",
                      "pub": time.strftime("%Y-%m-%d", time.gmtime(int(q.group(1)) / 1000 - 10800)), "link": "https://www.99freelas.com.br" + u.group(1),
                      "propostas": n and int(n.group(1)), "nivel": (re.search(r"\| (Iniciante|Intermediário|Especialista) \|", b) or [None, None])[1], "requisitos": limpa(c.group(1) if c else "", 700)})
    return achou


tarefas = [(gupy, p, t) for p, l in GUPY.items() for t in l] + [(freela, p, t) for p, l in FREELAS.items() for t in l]
with ThreadPoolExecutor(4) as ex:
    res = list(ex.map(lambda x: x[0](x[1], x[2]), tarefas))
vagas = {}
for r in res:
    if isinstance(r, list):
        for v in r:
            vagas.setdefault(v["id"], v)
print(json.dumps({"falhas": [r for r in res if isinstance(r, str)], "lidas": len(vagas), "novas": [v for k, v in vagas.items() if k not in visto]}, ensure_ascii=False, indent=1))
