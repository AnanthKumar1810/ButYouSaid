"""Local-only sentence embeddings. Never infer a numeric boundary from similarity."""
import os
os.environ["HF_HUB_OFFLINE"]="1"
os.environ["HF_HUB_DISABLE_TELEMETRY"]="1"
import json
import re
import subprocess
from pathlib import Path
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
from offline import isolate
import hashlib
import numpy as np


ROOT = Path(__file__).resolve().parent
MODEL = 'multilingual MiniLM L12 · int8'
LABELS = {
    'First response': ['The help desk will reply within 4 hours','You will hear back from us within 2 days','Our support team will contact you within 24 hours'],
    'Resolution': ['The reported problem must be fixed within 8 hours','Time to resolve a complaint','Support will have the issue sorted out within 3 days'],
    'Payment': ['Invoices are payable within 20 days','Settle the outstanding balance within 5 days'],
    'Delivery': ['Your order will arrive within 4 days','Goods must be delivered within 2 days'],
    'Returns': ['Return unwanted items within 14 days','Merchandise must be sent back within 30 days'],
    'Refund': ['Your money will be refunded within 7 days','Your money will be back in your account within 5 days'],
    'Team size': ['Groups can consist of up to 5 people','A team has at least 2 participants','Maximum team size is 6 members'],
    'Abstract length': ['The abstract must not exceed 300 words','Research abstract word limit'],
    'Age': ['Applicants must be at least 18 years old','Minimum age for participation'],
    'File size': ['Maximum file size is 5 MB','Uploaded files cannot exceed 12 MB'],
    'Email attachments': ['An email attachment can be up to 10 MB'],
    'Package weight': ['Maximum parcel weight is 10 kg','A package can weigh up to 20 kg'],
    'Baggage weight': ['Cabin baggage must weigh at most 8 kg','Maximum weight for a checked bag is 20 kg','Hand luggage up to 7 kg'],
    'Video duration': ['The film must be under 5 minutes','A video can last up to 90 seconds'],
    'Attendance': ['Minimum attendance is 75 percent','Students must attend at least 80% of classes'],
    'Other': ['Warranty lasts for 2 years','The meeting lasts up to 2 hours','Allow at least 3 days for processing','A maximum of 5 people can enter','The discount is at least 20 percent','Orders are shipped within 3 days','You can cancel within 5 days','Applications close in 3 days','A summary of up to 300 words']
}

class Encoder:
    def __init__(self):
        for line in (ROOT/'assets/SHA256SUMS').read_text().splitlines():
            digest,filename=line.split()
            with (ROOT/filename).open('rb') as stream:
                if hashlib.file_digest(stream,'sha256').hexdigest()!=digest:
                    raise ValueError('Bundled model file damaged. Extract the original archive again.')
        # Load native code only in the guarded inference worker.
        import onnxruntime as ort
        ort.disable_telemetry_events()
        from tokenizers import Tokenizer
        opt = ort.SessionOptions()
        opt.intra_op_num_threads = 2
        self.net = ort.InferenceSession(str(ROOT/'assets/model.onnx'), opt, providers=['CPUExecutionProvider'])
        self.tok = Tokenizer.from_file(str(ROOT/'assets/tokenizer.json'))
        self.tok.enable_truncation(max_length=128)
        self.tok.enable_padding(pad_id=1, pad_token='<pad>')
        self.refs = self.embed([s for examples in LABELS.values() for s in examples])
        self.starts = np.cumsum([0]+[len(x) for x in LABELS.values()][:-1])

    def embed(self, texts, batch_size=12):
        batches = []
        for i in range(0,len(texts),batch_size):
            items = self.tok.encode_batch(texts[i:i+batch_size])
            ids = np.array([e.ids for e in items],dtype=np.int64)
            mask = np.array([e.attention_mask for e in items],dtype=np.int64)
            states = self.net.run(None,dict(input_ids=ids,attention_mask=mask,token_type_ids=np.zeros_like(ids)))[0]
            avg = (states*mask[:,:,None]).sum(axis=1)/mask.sum(axis=1,keepdims=True)
            batches.append(avg/np.maximum(np.linalg.norm(avg,axis=1,keepdims=True),1e-9))
        return np.vstack(batches)

    def rank(self, texts):
        # Dynamic quantization scales depend on other examples in a batch.
        # Keep the fixed prototype batches, but isolate every user clause.
        scores = np.maximum.reduceat(self.embed(texts,1) @ self.refs.T,self.starts,axis=1)
        for row in scores:
            i,j = row.argsort()[-2:][::-1]
            yield dict(label=list(LABELS)[i],score=round(float(row[i]),4),margin=round(float(row[i]-row[j]),4))

@lru_cache(maxsize=1)
def encoder():
    return Encoder()

def bridge(**data):
    p = subprocess.run(['node','scripts/bridge.mjs'],cwd=ROOT,input=json.dumps(data),
                       capture_output=True,encoding='utf8',timeout=25,check=True)
    return json.loads(p.stdout)

inference_pool=ThreadPoolExecutor(max_workers=1,initializer=isolate)
def infer(texts):
    return list(encoder().rank(texts))

def compare(docs, use_model=True):
    rows = bridge(docs=docs)
    if len(rows)>512:
        raise ValueError('Split documents into sections of at most 512 candidate clauses.')
    if use_model and rows:
        predictions=inference_pool.submit(infer,[r['quote'] for r in rows]).result()
        for row,prediction in zip(rows,predictions):
            row['semantic'] = prediction
    result = bridge(rows=rows, mode='Local semantic' if use_model else 'Rules + normalization')
    if use_model:
        result['model'] = MODEL
    return result
