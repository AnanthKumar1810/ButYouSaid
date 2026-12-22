"""Linux offline evaluation guard. Deny outgoing connections for this thread and descendants."""
import sys
import ctypes as c
import errno

def isolate():
    if not sys.platform.startswith('linux'):
        return False
    lib=c.CDLL('libseccomp.so.2')
    lib.seccomp_init.restype=c.c_void_p
    ctx=c.c_void_p(lib.seccomp_init(0x7fff0000))
    if not ctx:raise RuntimeError('Cannot create offline sandbox')
    try:
        # Deny new IPv4 and IPv6 sockets but allow asyncio's local socketpair wakeups.
        class Comparison(c.Structure):
            _fields_=[('arg',c.c_uint),('op',c.c_int),('a',c.c_uint64),('b',c.c_uint64)]
        number=lib.seccomp_syscall_resolve_name(b'socket')
        for family in (2,10):
            condition=Comparison(0,4,family,0)
            if lib.seccomp_rule_add_array(ctx,0x50000|errno.EPERM,number,1,c.byref(condition)):
                raise RuntimeError('Cannot block IP sockets')
        for name in [b'connect']:
            number=lib.seccomp_syscall_resolve_name(name)
            if number>=0 and lib.seccomp_rule_add(ctx,0x50000|errno.EPERM,number,0):
                raise RuntimeError('Cannot add offline guard')
        if lib.seccomp_load(ctx): raise RuntimeError('Cannot activate offline guard')
    finally:
        lib.seccomp_release(ctx)
    return True
