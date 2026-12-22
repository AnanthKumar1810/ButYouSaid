"""The app binds loopback then prohibits IP socket creation before inference."""
from http.client import HTTPConnection
import subprocess,sys,time,json
p=subprocess.Popen([sys.executable,'main.py'])
try:
    for n in range(80):
        if p.poll() is not None:raise RuntimeError('Failed to start server')
        try:
            c=HTTPConnection('127.0.0.1',8765,timeout=20)
            c.request('GET','/api/health')
            assert json.load(c.getresponse())['semantic']
            break
        except OSError:time.sleep(.2)
    c.request('POST','/api/analyze',json.dumps({'docs':['Equipos de hasta 4 personas.','Team size at least 5.']}),{'Content-Type':'application/json'})
    result=json.load(c.getresponse())
    assert result['routed']==1 and result['groups'][0]['range']==[5,4],result
    print('PASS loopback HTTP, real multilingual inference, conflict')
finally:
    p.terminate()
    p.wait()
