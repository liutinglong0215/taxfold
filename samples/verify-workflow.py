"""Exercise a supplied Taxfold backend in a temporary synthetic workspace. Python standard library only."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import time
import urllib.request
import uuid


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--backend', type=Path, required=True)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    binary = args.backend.resolve()
    if not binary.is_file():
        parser.error('Backend executable does not exist')
    fixture_dir = Path(__file__).resolve().parent / 'reconciliation'
    cases = json.loads((fixture_dir / 'cases.json').read_text(encoding='utf-8'))['cases']
    checks = []
    with tempfile.TemporaryDirectory(prefix='taxfold-workflow-verification-') as temp:
        directory = Path(temp)
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            port = sock.getsockname()[1]
        base = f'http://127.0.0.1:{port}'
        env = {**os.environ, 'TAXFOLD_DATA_DIR': str(directory), 'TAXFOLD_TRIAL_STORES': ''}
        for key in ('DATABASE_URL', 'UPLOAD_DIR', 'STATIC_DIR', 'TAXFOLD_STATIC_DIR'):
            env.pop(key, None)
        flags = {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {}
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        token = None

        def request(path, data=None, content_type='application/json'):
            headers = {'Content-Type': content_type}
            if token:
                headers['Authorization'] = 'Bearer ' + token
            if data is not None and not isinstance(data, bytes):
                data = json.dumps(data).encode('utf-8')
            req = urllib.request.Request(base + path, data=data, headers=headers)
            with opener.open(req, timeout=60) as response:
                return json.load(response)

        with (directory / 'backend.log').open('wb') as log:
            process = subprocess.Popen([str(binary), '--port', str(port)], cwd=directory, env=env,
                                       stdout=log, stderr=subprocess.STDOUT, **flags)
            try:
                deadline = time.monotonic() + 60
                while True:
                    if process.poll() is not None:
                        raise RuntimeError('Backend exited before becoming ready')
                    try:
                        health = request('/health')
                        break
                    except OSError:
                        if time.monotonic() >= deadline:
                            raise TimeoutError('Backend startup timed out')
                        time.sleep(0.2)
                auth = request('/api/v1/auth/register', {'email':'workflow@example.com', 'display_name':'Synthetic workflow', 'password':'SyntheticWorkflowOnly123!'})
                token = auth['access_token']
                ws = request('/api/v1/workspaces/demo', {'year': 2026})['id']
                prefix = '/api/v1/workspaces/' + ws

                def trace(report, code, expected, direction=None):
                    from decimal import Decimal
                    query = f'?report={report}&code={code}&start=2026-01-01&end=2026-12-31'
                    if direction:
                        query += '&direction=' + direction
                    data = request(prefix + '/workflow/report-trace' + query)
                    assert Decimal(data['total']) == Decimal(expected), code
                    assert Decimal(data['opening']) + sum((Decimal(row['amount']) for row in data['items']), Decimal(0)) == Decimal(data['total'])
                    checks.append(report + ':' + code + (':' + direction if direction else ''))
                    return data

                income = request(prefix + '/accounting/income-statement?start=2026-01-01&end=2026-12-31')
                trace('income', 'net-profit', income['net_profit'])
                income_trace = trace('income', 'income-total', income['income_total'])
                trace('income', 'expense-total', income['expense_total'])
                sheet = request(prefix + '/accounting/balance-sheet?as_of=2026-12-31')
                for group in ('asset', 'liability', 'equity'):
                    trace('balance', group + '-total', sheet['totals'][group])
                trace('balance', '1602', '-11000.00')
                cash = request(prefix + '/accounting/cash-flow?start=2026-01-01&end=2026-12-31')
                for group in ('operating', 'investing', 'financing'):
                    for direction in ('inflow', 'outflow', 'net'):
                        trace('cash', group, cash['flows'][group][direction], direction)
                voucher = request(prefix + '/workflow/vouchers/' + income_trace['items'][0]['voucher_id'])
                assert len(voucher['sources']) == 2
                assert all(source['raw_data'] and source['row_number'] for source in voucher['sources'])
                checks.append('voucher:original-business-rows')
                periods = request(prefix + '/accounting/periods')
                review = request(prefix + '/workflow/period-review?period=2026-12')
                assert review['is_closed'] and review['can_close'] and review['manual_checks']
                assert request(prefix + '/accounting/periods') == periods
                checks.append('month-end:read-only-review')
                empty = request(prefix + '/workflow/period-review?period=2027-01')
                assert any(item['code'] == 'empty_period' for item in empty['issues'])
                checks.append('month-end:empty-period-warning')
                sample_workspace = request('/api/v1/workspaces', {'name':'Synthetic scenario validation'})['id']
                prefix = '/api/v1/workspaces/' + sample_workspace
                for case in cases:
                    ids = []
                    for side in ('a', 'b'):
                        ds = request(prefix + '/datasets', {'name':case['id'] + '-' + side})['id']
                        ids.append(ds)
                        boundary = 'Taxfold' + uuid.uuid4().hex
                        content = (fixture_dir / case['input_' + side]).read_bytes()
                        body = (f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="sample.csv"\r\nContent-Type: text/csv\r\n\r\n'.encode() + content + f'\r\n--{boundary}--\r\n'.encode())
                        request(prefix + '/datasets/' + ds + '/upload', body, 'multipart/form-data; boundary=' + boundary)
                        request(prefix + '/datasets/' + ds + '/import', {'mapping': {field:field for field in ('reference_id','transaction_date','amount')}})
                        for _ in range(100):
                            state = request(prefix + '/datasets/' + ds)
                            if state['import_status'] == 'completed':
                                break
                            if state['import_status'] == 'failed':
                                raise RuntimeError('Synthetic CSV import failed')
                            time.sleep(0.1)
                        else:
                            raise TimeoutError('Synthetic CSV import timed out')
                    job = request(prefix + '/reconciliation/jobs', {'name':case['id'], 'dataset_a_id':ids[0], 'dataset_b_id':ids[1], 'matching_rules':case['rules']})
                    request(prefix + '/reconciliation/jobs/' + job['id'] + '/run', {})
                    for _ in range(100):
                        state = request(prefix + '/reconciliation/jobs/' + job['id'])
                        if state['status'] in ('completed','completed_with_warnings'):
                            break
                        if state['status'] == 'failed':
                            raise RuntimeError('Synthetic reconciliation failed')
                        time.sleep(0.1)
                    else:
                        raise TimeoutError('Synthetic reconciliation timed out')
                    result = request(prefix + '/reconciliation/jobs/' + job['id'] + '/results')['results']
                    if case['id'] == 'orders':
                        assert sum(row['category'] == 'matched' for row in result) == 2
                        assert sum(row['category'] == 'amount_mismatch' for row in result) == 1
                    else:
                        assert result and all(row['category']=='matched' for row in result)
                        assert any(row.get('group_kind') == 'split' for row in result)
                    checks.append('engine:public-sample:' + case['id'])
                    if case['id'] == 'settlement':
                        generated = request(prefix + '/reconciliation/jobs/' + job['id'] + '/vouchers', {'debit_account_code':'1002', 'credit_account_code':'1122'})
                        assert generated['created'] == 1
                        vouchers = request(prefix + '/accounting/vouchers')['items']
                        assert len(vouchers) == 1
                        provenance = request(prefix + '/workflow/vouchers/' + vouchers[0]['id'])
                        assert len(provenance['sources']) == 3
                        assert sorted(float(row['data']['amount']) for row in provenance['sources']) == [40,60,100]
                        checks.append('voucher:batch-receipt-three-source-rows')
            finally:
                if process.poll() is None:
                    if os.name == 'nt':
                        subprocess.run(['taskkill', '/PID', str(process.pid), '/T', '/F'], capture_output=True)
                    else:
                        process.terminate()
                    process.wait(timeout=15)
    with binary.open('rb') as stream:
        binary_digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    result = {'scope':'supplied compiled backend acceptance', 'backend_version':health['version'],
              'backend_sha256':binary_digest, 'data':'isolated synthetic workspace only',
              'passed':len(checks), 'checks':checks,
              'limits':'No real-company reconciliation or tax-policy certification is implied.'}
    text = json.dumps(result, ensure_ascii=False, indent=2) + '\n'
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(text, encoding='utf-8')
    print(text)


if __name__ == '__main__':
    main()