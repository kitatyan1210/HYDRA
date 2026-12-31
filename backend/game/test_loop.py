from django.test import TestCase, Client
from .models import Bay


class RegistrationTests(TestCase):
    def post(self, action, name, password):
        return self.client.post('/api/play/'+action, {'name':name, 'password':password},
                                content_type='application/json')

    def test_invalid_credentials_have_specific_feedback(self):
        valid = 'Jade-71-Cloud'
        for name, password, field, reason in [
            (' ', valid, 'name', '入力'),
            ('防衛 部隊', valid, 'name', '空白'),
            ('A'*13, valid, 'name', '12文字'),
            ('あさひ', '', 'password', '入力'),
            ('あさひ', 'a2', 'password', '8文字'),
            ('あさひ', 'x'*129, 'password', '128文字'),
            ('あさひ', '123456789', 'password', '数字だけ'),
            ('あさひ', 'password123', 'password', 'よく使われる'),
            ('Pilot89171', 'Pilot89171', 'password', '似すぎ'),
        ]:
            with self.subTest(reason=reason):
                response = self.post('register', name, password)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json()['field'], field)
                self.assertIn(reason, response.json()['error'])
        self.assertFalse(Bay.objects.exists())

    def test_normalized_name_works_on_register_and_login(self):
        password = 'Jade-71-Cloud'
        name = '　機動Ａ０７　'
        self.assertEqual(self.post('register', name, password).json()['name'], '機動A07')
        self.client.post('/api/play/logout', {}, content_type='application/json')
        duplicate = self.post('register', '機動A07', password)
        self.assertEqual(duplicate.status_code, 400)
        self.assertIn('登録済み', duplicate.json()['error'])
        self.assertEqual(self.post('login', name, password).json()['coins'], 2500)
        self.assertEqual(Bay.objects.count(), 1)

class LoopTests(TestCase):
    credentials = dict(name='瑞穂',password='Pilot-9-Alpha')

    def post(self, action, **data):
        return self.client.post('/api/play/'+action,data,content_type='application/json')

    def setUp(self):
        self.assertEqual(self.post('register',**self.credentials).status_code,200)

    def test_restore_and_replay(self):
        self.post('equip',kit=69)
        self.post('logout')
        self.assertEqual(self.post('launch',kit=69).status_code,401)
        self.assertEqual(self.post('login',**self.credentials).json()['kit'],69)
        flight=self.post('launch',kit=69).json()['flight']
        self.assertEqual(self.post('launch',kit=0).status_code,409)
        self.assertEqual(self.post('equip',kit=0).status_code,409)
        for _ in range(2):
            result=self.post('finish',id=flight['id'],win=True,damage=2,coins=999999).json()
            self.assertEqual((result['wins'],result['coins']),(1,3300))
        self.post('abort',id=flight['id'])
        self.assertEqual(self.post('launch',kit=69).status_code,400)
        self.post('repair')
        new=self.post('launch',kit=69).json()['flight']
        self.assertEqual(self.post('finish',id=flight['id'],win=True,damage=0).status_code,409)
        self.assertEqual(self.post('finish',id=new['id'],win=False,damage=0).json()['coins'],3400)
        self.post('logout')
        self.assertEqual(self.post('login',**self.credentials).json()['coins'],3400)

    def test_validation(self):
        for kit in (-1,128,True,'1'):
            self.assertEqual(self.post('equip',kit=kit).status_code,400)
        self.assertEqual(Client(enforce_csrf_checks=True).post('/api/play/register').status_code,403)

    def test_pilot_isolation(self):
        f=self.post('launch',kit=127).json()['flight']
        self.post('logout')
        self.post('register',name='PilotB',password='Alpha-9-Pass')
        self.assertEqual(self.post('finish',id=f['id'],win=True,damage=0).status_code,409)
        self.assertEqual(self.client.get('/api/play/state').json()['coins'],2500)
