import socket,errno,unittest
from offline import isolate
if not isolate():
    raise RuntimeError('Use Linux with libseccomp for this test harness.')
for af in (socket.AF_INET,socket.AF_INET6):
    for kind in (socket.SOCK_STREAM,socket.SOCK_DGRAM):
        try:socket.socket(af,kind)
        except PermissionError as e:
            assert e.errno==errno.EPERM
            print('PASS socket blocked',af.name,kind.name,flush=True)
        else:raise AssertionError('IP sockets remain available')
suite=unittest.defaultTestLoader.discover('tests')
raise SystemExit(not unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful())
