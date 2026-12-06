import os,tempfile,importlib.util,json,unittest
from pathlib import Path
from unittest.mock import patch
os.environ['BRIDGE_SECRET']='test-only'
spec=importlib.util.spec_from_file_location('bridge','server/whatsapp_bridge.py');bridge=importlib.util.module_from_spec(spec);spec.loader.exec_module(bridge)
class BridgeTests(unittest.TestCase):
 def test_activation_recovers_failed_session_without_recreating_storage(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);tenant='tenant';d=root/tenant;d.mkdir();bridge.write_json(d/'config.json',{'apiKey':'test','phone':'9647701234567','attempts':{}})
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'inspect',return_value={'State':{'Running':True}}),patch.object(bridge,'state',side_effect=[{'status':'FAILED','phone':None},{'status':'STARTING','phone':None}]),patch.object(bridge,'upstream',return_value={}) as call,patch.object(bridge,'command') as command:
    self.assertEqual(bridge.provision(tenant,'9647701234567')['status'],'STARTING')
    call.assert_called_once_with(tenant,'/api/sessions/default/restart','POST',{})
    command.assert_not_called()
 def test_duplicate_requests_are_not_resent(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);tenant='tenant';d=root/tenant;d.mkdir();bridge.write_json(d/'config.json',{'apiKey':'test','phone':'9647701234567','attempts':{}})
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'state',return_value={'status':'WORKING','phone':'9647701234567'}),patch.object(bridge,'upstream',return_value={'id':'message-1'}) as call:
    data={'recipient':'9647801234567','requestId':'12345678-1234-1234','text':'Test'}
    self.assertEqual(bridge.handle(tenant,'test',data)['status'],'ACCEPTED');self.assertEqual(bridge.handle(tenant,'test',data)['status'],'ACCEPTED');self.assertEqual(call.call_count,1)
    with self.assertRaisesRegex(ValueError,'ثلاث'):bridge.handle(tenant,'test',{**data,'requestId':'another-request-id'})
 def test_ambiguous_send_is_not_automatically_retried(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);tenant='tenant';d=root/tenant;d.mkdir();bridge.write_json(d/'config.json',{'apiKey':'test','phone':'9647701234567','attempts':{}})
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'state',return_value={'status':'WORKING','phone':'9647701234567'}),patch.object(bridge,'upstream',side_effect=TimeoutError) as call:
    data={'recipient':'9647801234567','requestId':'12345678-1234-1234','text':'Test'}
    self.assertEqual(bridge.handle(tenant,'test',data)['status'],'UNKNOWN');self.assertEqual(bridge.handle(tenant,'test',data)['status'],'UNKNOWN');self.assertEqual(call.call_count,1)
 def test_wrong_sender_cannot_send(self):
  with patch.object(bridge,'config',return_value=(Path('.'),{'phone':'9647701234567'})),patch.object(bridge,'state',return_value={'status':'WORKING','phone':'9647801234567'}),patch.object(bridge,'upstream') as call:
   with self.assertRaisesRegex(ValueError,'نفس رقم'):bridge.handle('tenant','test',{})
   call.assert_not_called()
if __name__=='__main__':unittest.main()
