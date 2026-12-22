# An independent second implementation (Decimal arithmetic, own rate table layout), used only to test engine.js.
import json, random
from decimal import Decimal as D, ROUND_HALF_UP
R = random.Random(1085)
CF = D('32.6286'); G = {'chicago': ('1.007','0.987','2.571'), 'suburban': ('1.007','1.006','1.987'), 'eaststl': ('0.976','0.922','2.243'), 'rest': ('0.977','0.914','1.744')}
V = {'90791':'3.84 1.40 .02','90832':'2.02 .84 .01','90834':'2.67 1.12 .02','90837':'3.94 1.66 .02','90847':'2.98 .83 .03','90846':'2.86 .81 .03','90853':'.70 .31 .01','90785':'.33 .11 0','90839':'3.73 1.59 .03','96131':'1.96 .66 .01','96137':'.46 .69 0'}
PCT = {'masters': D('.75'), 'psychologist': D(1), 'np': D('.85')}
c2 = lambda x: x.quantize(D('.01'), rounding=ROUND_HALF_UP)
def floor(code, area, lic, dos):
    w, pe, mp = (D(x) for x in G[area]); cf = CF
    if dos < '2027-04-01': w = max(w, D(1)); cf = (CF * D('1.02365')).quantize(D('.0001'), rounding=ROUND_HALF_UP)      # H.R. 1520, sections 301 and 304
    r = [D(x) for x in V[code].split()]; m = c2(cf * (r[0] * w + r[1] * pe + r[2] * mp)); return c2(m * PCT[lic] * D('1.417'))
plans = {'G1': dict(type='ppo', funding='insured', issued='il', start='2027-01-01'), 'G2': dict(type='ppo', funding='insured', issued='il', start='2027-07-01'), 'G3': dict(type='hmo'),
         'G4': dict(type='ppo', funding='self', employer='other', start='2027-01-01'), 'G5': {}, 'G6': dict(type='ppo', funding='self', employer='public', start='2027-01-01')}
prov = {'1000000001': ('masters', 'chicago'), '1000000002': ('psychologist', 'suburban'), '1000000003': ('np', 'rest'), '1000000004': ('masters', 'eaststl')}
ex = dict(short=[0, 0], maybe=[0, 0], before=[0, 0], ok=0, out=0, early=0, denied=0, look=0, other=0, reversed=0, raw=0)
files = []; f2 = lambda x: format(x, 'f')
def isa(): return '*'.join(['ISA','00',' '*10,'00',' '*10,'ZZ','P'.ljust(15),'ZZ','M'.ljust(15),'270115','1200','^','00501','000000001','0','P',':']) + '~'
def seg_claim(i, st, chg, paid, g, npi, code, mods, dos, units, adj, b6):
    s = [f'CLP*A{i}*{st}*{f2(chg)}*{f2(paid)}*0*12*CL{i}*11*1', 'NM1*QC*1*ROE*SAM', f'NM1*82*1*T*{npi[-1]}****XX*{npi}', f'REF*1L*{g}', f'SVC*HC:{code}{mods}*{f2(chg)}*{f2(paid)}**{units}', f'DTM*472*{dos.replace("-","")}']
    s += [f'CAS*{a}*{b}*{f2(c)}' for a, b, c in adj if c != 0]
    if b6 is not None: s.append(f'AMT*B6*{f2(b6)}')
    return s
i = 0
for fno in range(20):
    segs = ['GS*HP*A*B*20270115*1200*1*X*005010X221A1', 'ST*835*0001', f'BPR*I*1*C*ACH************20270115', f'TRN*1*EFT{fno}*1', f'N1*PR*PAYER {fno % 4}', 'N1*PE*ME', 'LX*1']
    for _ in range(250):
        i += 1; g = R.choice(list(plans)); npi = R.choice(list(prov)); lic, area = prov[npi]; code = R.choice(list(V) + ['H0004', '97110']); units = R.choice([1, 1, 1, 2, 3]) if code in ('96131', '96137') else 1
        y = R.random(); dos = f'2027-{R.randint(1,12):02d}-{R.randint(1,28):02d}' if y < .85 else f'2026-{R.randint(9,12):02d}-{R.randint(1,28):02d}'
        fl = floor(code, area, lic, dos) * units if code in V else D(100)
        allowed = c2(fl * D(str(R.choice([.55, .68, .8, .95, 1, 1, 1.02, 1.2])))) + D(R.choice([0, 0, 0, -1, -2, -3, 1])) / 100
        kind = R.random(); st = 1; mods = R.choice(['', ':95', ':GT']); chg = c2(allowed * D(str(R.choice([1, 1.3, 2])))) + D('1.00')
        if kind < .06: # denied
            paid = D(0); adj = [('CO', '197', chg)]; b6 = None; st = 4; al = D(0)
        else:
            al = allowed; ded = c2(al * D(str(R.choice([0, 0, 1])))); cop = min(D(R.choice([0, 20, 35])), al - ded); coin = c2((al - ded - cop) * D(str(R.choice([0, .2])))); paid = al - ded - cop - coin
            adj = [('CO', '45', chg - al), ('PR', '1', ded), ('PR', '2', coin), ('PR', '3', cop)]; b6 = al if R.random() < .5 else None
            if kind < .10: st = 2
            elif kind < .13: mods = ':52'
        body = seg_claim(i, st, chg, paid, g, npi, code, mods, dos, units, adj, b6); segs += body; ex['raw'] += 1
        if st == 1 and R.random() < .04: # cancel it
            segs += seg_claim(i, 22, -chg, -paid, g, npi, code, mods, dos, units, [(a, b, -c) for a, b, c in adj], None if b6 is None else -b6); ex['raw'] += 1; ex['reversed'] += 1; continue
        # expected verdict, reasoned separately
        P = plans[g]; covered = P.get('type') == 'ppo' and (P.get('funding') == 'insured' and P.get('issued') == 'il' or P.get('employer') == 'public'); never = P.get('type') == 'hmo' or P.get('employer') == 'other'
        if st == 2: ex['look'] += 1; continue
        if code in ('H0004', '97110'): ex['other'] += 1; continue
        if al == 0: ex['denied'] += 1; continue
        if mods == ':52': ex['look'] += 1; continue
        gap = fl - al; gap = gap if gap > D('.02') else D(0); cents = int(gap * 100)
        if never: ex['out'] += 1
        elif dos < '2027': ex['before'][0] += 1 if gap else 0; ex['before'][1] += cents
        elif 'start' in P and dos < P['start']: ex['early'] += 1
        elif not gap: ex['ok'] += 1
        else: k = 'short' if covered else 'maybe'; ex[k][0] += 1; ex[k][1] += cents
    files.append(isa() + '~'.join(segs) + '~SE*1*0001~GE*1*1~IEA*1*000000001~')
print(json.dumps(dict(files=files, expect=ex, plans=plans, providers={k: dict(license=a, area=b) for k, (a, b) in prov.items()}, area='chicago', license='masters')))
