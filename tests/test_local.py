import unittest
from fastapi.testclient import TestClient
from main import app, verify

class Local(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_page(self):
        self.assertIn('Do the rules', self.client.get('/').text)
        self.assertTrue(self.client.get('/api/health').json()['ok'])

    def test_validation(self):
        for body in ({'docs':['a',' ']},{'docs':['x','y'],'junk':1},{'docs':['x']},{}):
            self.assertEqual(self.client.post('/api/analyze',json=body).status_code,422)
        self.assertEqual(self.client.post('/api/analyze',content='x'*1048577).status_code,413)

    def test_comparisons(self):
        for a,b,expected in [
            ('Team size at least 5','Team size at most 3',[5,3]),
            ('Teams must have no fewer than four members','Each group can have at most nine students',[4,9]),
            ('Create repository after 11:45 AM IST','Repository creation after noon IST',[721,1439]),
            ('Respond within two hours','First reply within 8 hours',[0,2]),
            ('Submit by 6 PM IST','Submit before 4:30 PM IST',[0,989]),
            ('File size at most 20 MB','File size at most 5 MB',[0,5]),
            ('Age at least 18 years','Age at most 22 years',[18,22]),
            ('Attendance at least 75%','Attendance at least 80%',[80,100]),
            ('Payment due within 15 days','Invoices payable within 45 days',[0,15]),
            ('Video at least 60 seconds','Video at most 90 seconds',[60,90]),
            ('Delivery within 15 days','Deliver after 20 days',[21,15]),
            ('Teams require exactly 7 members','Teams need at least 5 members',[7,7]),
        ]:
            with self.subTest(a=a):
                docs=[a,b]
                response=self.client.post('/api/analyze',json={'docs':docs})
                self.assertEqual(response.status_code,200,response.text)
                group=response.json()['groups'][0]
                self.assertEqual(group['range'],expected)
                self.assertEqual(len(group['sources']),2)
                group['range']=[123,456]
                with self.assertRaises(ValueError):
                    verify(group,docs)
