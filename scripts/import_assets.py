"""Copy only the pinned assets from the original offline release."""
import hashlib
from pathlib import Path
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
with zipfile.ZipFile(sys.argv[1]) as source:
    for row in (root / 'assets/SHA256SUMS').read_text().splitlines():
        digest, name = row.split()
        data = source.read('ButYouSaid/' + name)
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f'Unexpected version of {name}')
        (root / name).write_bytes(data)
        print('Verified',name)
