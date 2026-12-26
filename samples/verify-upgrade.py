"""Upgrade an isolated synthetic 1.1.0 database with a supplied candidate backend."""
import argparse
from contextlib import contextmanager,closing
import hashlib
import json
import os
from pathlib import Path
import socket
import sqlite3
import subprocess
import tempfile
import time
import urllib.request
import zipfile


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--old-backend',type=Path,required=True)
    parser.add_argument('--backend',type=Path,required=True)
    parser.add_argument('--version',default='1.2.0-beta')
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args();old=args.old_backend.resolve();new=args.backend.resolve()
    assert old.is_file() and new.is_file()
    checks=[]
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with tempfile.TemporaryDirectory(prefix='taxfold-upgrade-acceptance-') as tmp:
        directory=Path(tmp)
        @contextmanager
        def server(binary):
            with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
            base='http://127.0.0.1:'+str(port)
            env={**os.environ,'TAXFOLD_DATA_DIR':tmp,'TAXFOLD_TRIAL_STORES':''}
            for key in ('DATABASE_URL','UPLOAD_DIR','STATIC_DIR','TAXFOLD_STATIC_DIR','APP_VERSION'):env.pop(key,None)
            def call(route,body=None,token=None):
                request=urllib.request.Request(base+route,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json',**({'Authorization':'Bearer '+token} if token else {})})
                with opener.open(request,timeout=30) as response:return json.load(response)
            with (directory/'runtime.log').open('ab') as log:
                process=subprocess.Popen([str(binary),'--port',str(port)],cwd=tmp,env=env,stdout=log,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW)
                try:
                    for _ in range(300):
                        if process.poll() is not None:raise RuntimeError('Backend stopped at startup')
                        try:
                            if call('/health')['status']=='ok':break
                        except OSError:pass
                        time.sleep(.1)
                    else:raise TimeoutError('Backend startup')
                    yield call
                finally:
                    if process.poll() is None:process.terminate()
                    process.wait(timeout=15)
        with server(old) as call:
            assert call('/health')['version']=='1.1.0'
            auth=call('/api/v1/auth/register',{'email':'upgrade@example.com','display_name':'Synthetic upgrade','password':'SyntheticUpgradeOnly123!'})
            token=auth['access_token'];ws=call('/api/v1/workspaces',token=token)[0]['id'];prefix=f'/api/v1/workspaces/{ws}'
            v=call(prefix+'/accounting/vouchers',{'voucher_date':'2026-03-01','summary':'Synthetic legacy sale','lines':[{'account_code':'1002','debit':'100.01','credit':'0'},{'account_code':'5001','debit':'0','credit':'100.01'}]},token)
            before=call(prefix+'/accounting/income-statement?start=2026-01-01&end=2026-12-31',token=token)
            assert before['income_total']=='100.01'
        original=directory/'uploads'/'synthetic-original.xml';original.write_bytes(b'<Invoice>Synthetic pre-upgrade original</Invoice>')
        with server(new) as call:
            assert call('/health')['version']==args.version
            after=call(prefix+'/accounting/income-statement?start=2026-01-01&end=2026-12-31',token=token)
            assert before==after;checks.append('legacy reports and exact 100.01 sale survive the real 1.1.0 database upgrade')
            current=call(prefix+'/accounting/vouchers/'+v['id'],token=token)
            assert current['status']=='posted' and current['voucher_no']==v['voucher_no'];checks.append('legacy voucher stays posted with its original ID and number')
            assert call(prefix+'/operations/open-items',token=token)==[];checks.append('new operation tables start empty without fabricating legacy allocations')
            assert original.read_bytes()==b'<Invoice>Synthetic pre-upgrade original</Invoice>';checks.append('existing original files remain unchanged')
        snapshots=list((directory/'backups'/'pre-upgrade').glob('*.zip'));assert len(snapshots)==1
        with zipfile.ZipFile(snapshots[0]) as archive:
            assert archive.testzip() is None
            assert archive.read('uploads/synthetic-original.xml')==original.read_bytes()
            restore=directory/'before.db';restore.write_bytes(archive.read('database.sqlite'))
            with closing(sqlite3.connect(restore)) as db:
                assert db.execute('select summary from vouchers where id=?',(v['id'],)).fetchone()[0]=='Synthetic legacy sale'
                assert 'status' not in [r[1] for r in db.execute('pragma table_info(vouchers)')]
        checks.append('pre-upgrade archive contains the unmodified legacy schema, voucher and original file')
        with server(new) as call:assert call('/health')['version']==args.version
        assert len(list((directory/'backups'/'pre-upgrade').glob('*.zip')))==1;checks.append('a second candidate startup does not repeat the schema upgrade snapshot')
    report={'version':args.version,'passed':len(checks),'checks':checks,'data':'isolated synthetic profile only','old_backend_sha256':hashlib.sha256(old.read_bytes()).hexdigest(),'backend_sha256':hashlib.sha256(new.read_bytes()).hexdigest()}
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps({'passed':len(checks),'report':str(args.output)}))


if __name__=='__main__':main()
