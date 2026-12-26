"""Independent integer-cent journal and explicit tax/depreciation oracles against a supplied binary.
Python 3.11+ standard library only. All records are synthetic and isolated.
"""
import argparse, asyncio, hashlib, json, os, random, socket, subprocess, tempfile, time
import urllib.request, urllib.error, urllib.parse
from collections import defaultdict
from decimal import Decimal
from pathlib import Path

class Response:
    def __init__(self, status, body):
        self.status_code = status
        self.text = body.decode('utf-8')
    def json(self): return json.loads(self.text)

class Client:
    def __init__(self, base):
        self.base = base
        self.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    async def request(self, method, path, headers=None, json=None, params=None):
        url = self.base + path
        if params: url += ('&' if '?' in url else '?') + urllib.parse.urlencode(params)
        req = urllib.request.Request(url, method=method,
            data=None if json is None else globals()['json'].dumps(json).encode('utf-8'),
            headers={'Content-Type':'application/json', **(headers or {})})
        try:
            with self.opener.open(req, timeout=60) as response:
                return Response(response.status, response.read())
        except urllib.error.HTTPError as error:
            return Response(error.code, error.read())
    async def get(self, path, **kwargs): return await self.request('GET', path, **kwargs)
    async def post(self, path, **kwargs): return await self.request('POST', path, **kwargs)
    async def put(self, path, **kwargs): return await self.request('PUT', path, **kwargs)
    async def patch(self, path, **kwargs): return await self.request('PATCH', path, **kwargs)

def ctx(auth_client):
    c, token, ws = auth_client
    return (c, {'Authorization': 'Bearer ' + token}, f'/api/v1/workspaces/{ws}/accounting')

async def post_voucher(c, h, base, day, debit, credit, cents, summary='Synthetic oracle'):
    amount = f'{cents // 100}.{cents % 100:02d}'
    response = await c.post(base + '/vouchers', headers=h, json={'voucher_date': day, 'summary': summary, 'lines': [{'account_code': debit, 'debit': amount, 'credit': '0'}, {'account_code': credit, 'debit': '0', 'credit': amount}]})
    assert response.status_code == 201, response.text
    return response.json()

async def test_seeded_integer_cent_journal_matches_all_reports_and_ledgers(auth_client):
    c, h, base = ctx(auth_client)
    accounts = (await c.get(base + '/accounts', headers=h)).json()
    categories = {a['code']: a['category'] for a in accounts}
    directions = {a['code']: a['direction'] for a in accounts}
    opening = {'1002': 100000, '3001': -100000}
    response = await c.put(base + '/opening-balances', headers=h, json={'items': [{'account_code': '1002', 'balance': '1000'}, {'account_code': '3001', 'balance': '1000'}]})
    assert response.status_code == 200
    journal = []
    rng = random.Random(1100)
    pairs = [('1002', '5001'), ('5001', '1002'), ('560202', '1002'), ('1601', '1002'), ('1002', '2001'), ('2001', '1002'), ('1122', '5001'), ('1002', '1122'), ('5401', '2202'), ('2202', '1002'), ('5602', '1602')]
    for i in range(72):
        month = 1 + i // 24
        day = f'2026-{month:02d}-{1 + i % 24:02d}'
        debit, credit = rng.choice(pairs)
        amount = rng.randint(1, 100000)
        await post_voucher(c, h, base, day, debit, credit, amount)
        journal.append((day, debit, credit, amount))
    for start, end in [('2026-01-01', '2026-01-31'), ('2026-02-01', '2026-02-28'), ('2026-01-01', '2026-03-31')]:
        raw = defaultdict(int, opening)
        period = defaultdict(int)
        prior = defaultdict(int, opening)
        for day, debit, credit, amount in journal:
            if day <= end:
                raw[debit] += amount
                raw[credit] -= amount
            if start <= day <= end:
                period[debit] += amount
                period[credit] -= amount
            if day < start:
                prior[debit] += amount
                prior[credit] -= amount
        revenue = -sum((value for code, value in period.items() if categories[code] == 'income'))
        expense = sum((value for code, value in period.items() if categories[code] == 'expense'))
        income = (await c.get(base + '/income-statement', headers=h, params={'start': start, 'end': end})).json()
        assert Decimal(income['income_total']) * 100 == revenue
        assert Decimal(income['expense_total']) * 100 == expense
        assert Decimal(income['net_profit']) * 100 == revenue - expense
        sheet = (await c.get(base + '/balance-sheet', headers=h, params={'as_of': end})).json()
        assets = sum((value for code, value in raw.items() if categories[code] == 'asset'))
        liabilities = -sum((value for code, value in raw.items() if categories[code] == 'liability'))
        equity = -sum((value for code, value in raw.items() if categories[code] in ('equity', 'income', 'expense')))
        assert Decimal(sheet['totals']['asset']) * 100 == assets
        assert Decimal(sheet['totals']['liability']) * 100 == liabilities
        assert Decimal(sheet['totals']['equity']) * 100 == equity
        assert sheet['balanced'] and assets == liabilities + equity
        ledger = (await c.get(base + '/ledger', headers=h, params={'start': start, 'end': end})).json()
        for row in ledger['items']:
            code = row['account_code']
            sign = 1 if directions[code] == 'debit' else -1
            assert Decimal(row['opening']) * 100 == prior[code] * sign
            assert Decimal(row['closing']) * 100 == raw[code] * sign
        cash = (await c.get(base + '/cash-flow', headers=h, params={'start': start, 'end': end})).json()
        assert Decimal(cash['opening']) * 100 == sum((prior[code] for code in ('1001', '1002', '1012')))
        assert Decimal(cash['closing']) * 100 == sum((raw[code] for code in ('1001', '1002', '1012')))
        assert sum((Decimal(v['net']) for v in cash['flows'].values())) == Decimal(cash['closing']) - Decimal(cash['opening'])

async def test_credit_only_inactive_account_remains_visible(auth_client):
    c, h, base = ctx(auth_client)
    account = next((a for a in (await c.get(base + '/accounts', headers=h)).json() if a['code'] == '2001'))
    await post_voucher(c, h, base, '2026-03-02', '1002', '2001', 12345)
    assert (await c.patch(base + '/accounts/' + account['id'], headers=h, json={'is_active': False})).status_code == 200
    rows = (await c.get(base + '/ledger?start=2026-03-01&end=2026-03-31', headers=h)).json()['items']
    row = next((item for item in rows if item['account_code'] == '2001'), None)
    assert row is not None, 'Inactive account with a credit-only posting disappeared'
    assert row['closing'] == '123.45'

async def test_subaccount_inherits_parent_direction_and_rejects_category_conflict(auth_client):
    c, h, base = ctx(auth_client)
    response = await c.post(base + '/accounts', headers=h, json={'code': '160201', 'name': 'Synthetic contra asset', 'category': 'asset'})
    assert response.status_code == 201
    assert response.json()['direction'] == 'credit'
    response = await c.post(base + '/accounts', headers=h, json={'code': '500101', 'name': 'Wrong category', 'category': 'expense'})
    assert response.status_code == 422, 'A revenue child must not be created as an expense'

async def test_depreciation_last_month_absorbs_rounding_and_life_ends(auth_client, cost, salvage, expected):
    c, h, base = ctx(auth_client)
    response = await c.post(base + '/fixed-assets', headers=h, json={'name': 'Rounding acceptance', 'purchase_date': '2026-01-15', 'original_cost': cost, 'salvage_rate': salvage, 'useful_life_months': 3})
    assert response.status_code == 201
    amounts = []
    for month in [2, 3, 4]:
        r = await c.post(base + '/fixed-assets/depreciate', headers=h, json={'period': f'2026-{month:02d}'})
        assert r.status_code == 200, r.text
        assert len(r.json()['created']) == 1
        amounts.append(r.json()['created'][0]['amount'])
    assert amounts == expected
    assert (await c.post(base + '/fixed-assets/depreciate', headers=h, json={'period': '2026-05'})).json()['created'] == []
    asset = (await c.get(base + '/fixed-assets', headers=h)).json()[0]
    assert Decimal(asset['accumulated']) == sum(map(Decimal, expected))

async def test_invalid_asset_rate_is_validation_error_not_server_error(auth_client, salvage):
    c, h, base = ctx(auth_client)
    response = await c.post(base + '/fixed-assets', headers=h, json={'name': 'Invalid asset', 'purchase_date': '2026-01-15', 'original_cost': '100', 'salvage_rate': salvage, 'useful_life_months': 3})
    assert response.status_code == 422, response.text

async def test_depreciation_cannot_start_before_purchase_month(auth_client):
    c, h, base = ctx(auth_client)
    response = await c.post(base + '/fixed-assets', headers=h, json={'name': 'Invalid start', 'purchase_date': '2026-04-15', 'depreciation_start': '2026-03-01', 'original_cost': '100', 'useful_life_months': 3})
    assert response.status_code == 422, response.text

async def test_reversed_range_and_malformed_rule_are_rejected(auth_client):
    c, h, base = ctx(auth_client)
    for route in ['income-statement', 'ledger', 'cash-flow', 'invoices/summary']:
        response = await c.get(base + '/' + route, headers=h, params={'start': '2026-04-01', 'end': '2026-03-01'})
        assert response.status_code == 422, (route, response.text)
    definition = {'bases': [{'key': 'a', 'label': 'Amount', 'account_codes': ['5001']}], 'base_keys': ['a'], 'reduce_keys': [], 'rate': '0.25', 'brackets': [{'up_to': None, 'rate': '0.1', 'quick_deduction': '0'}, {'up_to': '100', 'rate': '0.2', 'quick_deduction': '0'}, {'up_to': None, 'rate': '0.3', 'quick_deduction': '0'}]}
    response = await c.post(base + '/tax-rules', headers=h, json={'name': 'Invalid brackets', 'definition': definition})
    assert response.status_code == 422, response.text

async def test_balance_trace_ignores_irrelevant_profit_start_date(auth_client):
    c, h, base = ctx(auth_client)
    workflow = base.removesuffix('/accounting') + '/workflow'
    await post_voucher(c, h, base, '2025-12-31', '1002', '3001', 10000)
    response = await c.get(workflow + '/report-trace', headers=h, params={'report': 'balance', 'code': '1002', 'start': '2026-01-01', 'end': '2025-12-31'})
    assert response.status_code == 200, response.text
    assert response.json()['total'] == '100.00'

async def test_large_amount_is_rejected_instead_of_losing_cents(auth_client):
    c, h, base = ctx(auth_client)
    response = await c.post(base + '/vouchers', headers=h, json={'voucher_date': '2026-03-01', 'summary': 'Precision bound', 'lines': [{'account_code': '1002', 'debit': '100000000000000.01', 'credit': '0'}, {'account_code': '3001', 'debit': '0', 'credit': '100000000000000.01'}]})
    assert response.status_code == 422, response.text

async def test_taxable_surcharge_base_and_nonfinite_rate_validation(auth_client):
    c, h, base = ctx(auth_client)
    await post_voucher(c, h, base, '2026-03-01', '1002', '5001', 100000)
    definition = {'bases': [{'key': 'sales', 'label': 'Revenue', 'account_codes': ['5001']}], 'base_keys': ['sales'], 'reduce_keys': [], 'rate': '0.10', 'quick_deduction': '0', 'brackets': None, 'exemption': None, 'surcharges': [{'name': 'Synthetic taxable-base charge', 'rate': '0.02', 'base': 'taxable'}]}
    response = await c.post(base + '/tax-rules', headers=h, json={'name': 'Synthetic rule', 'definition': definition})
    assert response.status_code == 201, response.text
    calc = await c.post(base + '/tax-calculations', headers=h, json={'rule_set_id': response.json()['id'], 'period_start': '2026-03-01', 'period_end': '2026-03-31'})
    assert calc.status_code == 201, calc.text
    assert calc.json()['result']['tax'] == '100.00'
    assert calc.json()['result']['surcharges'][0]['amount'] == '20.00'
    assert calc.json()['result']['total'] == '120.00'

async def test_income_tax_brackets_against_explicit_threshold_oracle(auth_client, taxable, expected):
    c, h, base = ctx(auth_client)
    if Decimal(taxable):
        await post_voucher(c, h, base, '2026-03-01', '1002', '5001', int(Decimal(taxable) * 100))
    rule = next((r for r in (await c.get(base + '/tax-rules', headers=h)).json() if r['tax_type'] == 'iit'))
    response = await c.post(base + '/tax-calculations', headers=h, json={'rule_set_id': rule['id'], 'period_start': '2026-03-01', 'period_end': '2026-03-31'})
    assert response.status_code == 201, response.text
    assert response.json()['result']['tax'] == expected

async def run(base,expected_version='1.1.0'):
    c = Client(base)
    health = (await c.get('/health')).json()
    assert health['version'] == expected_version
    auth = await c.post('/api/v1/auth/register', json={'email':'oracle@example.com','display_name':'Synthetic independent oracle','password':'SyntheticOracleOnly123!'})
    assert auth.status_code == 201, auth.text
    token = auth.json()['access_token']
    jobs = [
        (test_seeded_integer_cent_journal_matches_all_reports_and_ledgers, ()),
        (test_credit_only_inactive_account_remains_visible, ()),
        (test_subaccount_inherits_parent_direction_and_rejects_category_conflict, ()),
        (test_depreciation_last_month_absorbs_rounding_and_life_ends, ('100.00','0',['33.33','33.33','33.34'])),
        (test_depreciation_last_month_absorbs_rounding_and_life_ends, ('100.00','0.05',['31.67','31.67','31.66'])),
        (test_depreciation_cannot_start_before_purchase_month, ()),
        (test_reversed_range_and_malformed_rule_are_rejected, ()),
        (test_balance_trace_ignores_irrelevant_profit_start_date, ()),
        (test_large_amount_is_rejected_instead_of_losing_cents, ()),
        (test_taxable_surcharge_base_and_nonfinite_rate_validation, ())]
    jobs += [(test_invalid_asset_rate_is_validation_error_not_server_error, (rate,)) for rate in ['NaN','Infinity','-Infinity','abc']]
    jobs += [(test_income_tax_brackets_against_explicit_threshold_oracle, (amount,tax)) for amount,tax in [('0','0.00'),('30000','1500.00'),('30000.01','1500.00'),('90000','7500.00'),('90000.01','7500.00'),('100000','9500.00'),('100000.01','9500.00'),('300000','49500.00'),('500000','109500.00'),('500000.01','109500.00')]]
    checks = []
    for function, parameters in jobs:
        workspace = await c.post('/api/v1/workspaces', headers={'Authorization':'Bearer '+token}, json={'name':'Synthetic '+str(len(checks)+1)})
        assert workspace.status_code == 201, workspace.text
        await function((c,token,workspace.json()['id']), *parameters)
        checks.append({'check':function.__name__.removeprefix('test_'),'parameters':parameters})
    return {'version':health['version'],'passed':len(checks),'checks':checks,
        'oracle':'integer-cent journal: 72 postings, 3 reporting intervals; explicit tax thresholds and depreciation schedules',
        'limits':'Synthetic inputs only; not external accounting or tax-policy certification.'}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--backend',type=Path,required=True)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--version',default='1.1.0')
    args = parser.parse_args()
    binary = args.backend.resolve()
    assert binary.is_file()
    with tempfile.TemporaryDirectory(prefix='taxfold-accounting-oracle-') as directory:
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
        env = {**os.environ,'TAXFOLD_DATA_DIR':directory,'TAXFOLD_TRIAL_STORES':''}
        for key in ('DATABASE_URL','UPLOAD_DIR','STATIC_DIR','TAXFOLD_STATIC_DIR','APP_VERSION'): env.pop(key,None)
        flags = {'creationflags':subprocess.CREATE_NO_WINDOW} if os.name=='nt' else {}
        with open(Path(directory)/'backend.log','wb') as log:
            process = subprocess.Popen([str(binary),'--port',str(port)],env=env,cwd=directory,stdout=log,stderr=subprocess.STDOUT,**flags)
            try:
                client=Client('http://127.0.0.1:'+str(port))
                for _ in range(300):
                    if process.poll() is not None: raise RuntimeError('Backend exited during startup')
                    try:
                        if asyncio.run(client.get('/health')).status_code==200: break
                    except OSError: pass
                    time.sleep(0.2)
                else: raise TimeoutError('Backend startup timed out')
                result=asyncio.run(run(client.base,args.version))
            finally:
                if process.poll() is None:
                    if os.name=='nt': subprocess.run(['taskkill','/PID',str(process.pid),'/T','/F'],capture_output=True)
                    else: process.terminate()
                    process.wait(timeout=15)
    result['backend_sha256']=hashlib.sha256(binary.read_bytes()).hexdigest()
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'passed':result['passed'],'report':str(args.output)},ensure_ascii=False))

if __name__=='__main__': main()
