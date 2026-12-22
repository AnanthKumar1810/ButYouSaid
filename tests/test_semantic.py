import unittest
import socket
from unittest.mock import patch
from io import BytesIO
from PIL import Image,ImageFont,ImageDraw
import fitz
from fastapi.testclient import TestClient
from main import app,verify
from semantic import compare,encoder,inference_pool

def image():
    im=Image.new('RGB',(1300,150),'white')
    ImageDraw.Draw(im).text((35,30),'Team size at most 4 members.',fill='black',font=ImageFont.truetype('DejaVuSans.ttf',55))
    b=BytesIO()
    im.save(b,'PNG')
    return b.getvalue()

def pdf(scan=False):
    with fitz.open() as doc:
        p=doc.new_page(width=650,height=100)
        if scan:
            p.insert_image(p.rect,stream=image())
        else:
            p.insert_text((20,40),'Team size at least 5 members.',fontsize=24)
        return doc.tobytes()

class Semantic(unittest.TestCase):
    def test_routing(self):
        with patch.object(socket.socket,'connect',side_effect=AssertionError('network')):
            self.assertEqual(inference_pool.submit(lambda:encoder().net.get_providers()).result(),['CPUExecutionProvider'])
            for a,b,key,want in [
                ('We will reimburse you within 5 days.','Your money will be refunded within 7 days.','Refund',[0,5]),
                ('Equipos de hasta 4 personas.','Team size at least 5.','Team size',[5,4]),
                ('El tamaño máximo de archivo es de 5 MB.','Upload files up to 10 MB.','File size',[0,5]),
                ('Please send it back within 30 days.','Return unwanted items within 14 days.','Returns',[0,14]),
                ('The film must be under 2.5 minutes.','Video at least 150 seconds.','Video duration',[150,149])]:
                with self.subTest(a=a):
                    result=compare([a,b])
                    g=result['groups'][0]
                    verify(g,[a,b])
                    self.assertEqual((g['key'],g['range'],len(g['sources'])),(key,want,2))
                    self.assertGreater(result['routed'],0)
                    self.assertFalse(any(len(g['sources'])==2 for g in compare([a,b],False)['groups']))
    def test_sections(self):
        result=compare(['## Premium\nRespond within 6 hours.\n## Basic\nRespond within 14 hours.','## Basic\nRespond within 9 hours.\n## Premium\nRespond within 2 hours.'])
        self.assertEqual(sorted(g['range'][1] for g in result['groups'] if len(g['sources'])==2),[2,9])
    def test_math(self):
        for a,b,unit,want in [('A parcel must not exceed 1.5 kg.','Parcel weight at least 1600 g.','g',[1600,1500]),
          ('File size at most 1.5 GB.','Files at least 1200 MB.','MB',[1200,1500]),
          ('Submit by 6 PM IST on 2026-12-22.','Submit by 12:30 PM UTC on 2026-12-22.','UTC',[0,750])]:
            g=compare([a,b])['groups'][0]
            self.assertEqual((g['unit'],g['range'],len(g['sources'])),(unit,want,2))
    def test_abstain(self):
        for q in ['We aim to get back to you within 24 hours.','Return items within 5 business days.','Submit by 6 PM IST on 2026-02-30.','Respond within 3 hours unless busy.','If approved:\nRespond within 3 hours.','A film lasts 3.17 seconds.']:
            self.assertTrue(compare([q])['reviews'],q)
    def test_length(self):
        docs=['Plain text.\n'*4000+'Team size at most 4.','Team size at least 6.']
        self.assertEqual(compare(docs)['groups'][0]['range'],[6,4])
        with self.assertRaises(ValueError):compare(['Team size at most 4.\n'*513])
    def test_files(self):
        c=TestClient(app)
        for body,pages,want in [(pdf(),[],'5 members'),(pdf(True),[1],'4 members'),(image(),[1],'4 members')]:
            r=c.post('/api/extract',content=body).json()
            self.assertEqual(r['ocrPages'],pages)
            self.assertIn(want,r['text'])
        self.assertEqual(c.post('/api/extract',content=b'bad').status_code,422)
        self.assertEqual(c.post('/api/extract',content=b'bad',headers={'origin':'https://example.org'}).status_code,403)
    def test_batch_independence(self):
        a='Fill out the form below, and we will get back to you within 48 hours.'
        b='We will get back to you within 24 hours.'
        alone=compare([a])['groups'][0]['rows'][0]
        both=compare([a,b])['groups'][0]['rows'][0]
        self.assertEqual(alone['semantic'],both['semantic'])
        self.assertEqual(both['key'],'First response')
    def test_geographic_scope(self):
        for a,b in [('International delivery within 4 days.','Domestic delivery within 6 days.'),('International support must respond within 4 hours.','Domestic support must respond within 8 hours.')]:
            self.assertFalse(any(len(g['sources'])>1 for g in compare([a,b])['groups']))
