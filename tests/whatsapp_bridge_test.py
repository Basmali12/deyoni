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
 def test_qr_recovers_expired_session_without_erasing_data(self):
  with patch.object(bridge,'config',return_value=(Path('.'),{'phone':'9647701234567'})),patch.object(bridge,'state',return_value={'status':'FAILED','phone':None}),patch.object(bridge,'fresh_link',return_value={'status':'STARTING','phone':None}) as provision,patch.object(bridge,'upstream') as upstream:
   self.assertEqual(bridge.handle('tenant','qr',{})['status'],'STARTING')
   provision.assert_called_once_with('tenant','9647701234567');upstream.assert_not_called()
 def test_iraqi_phone_formats_match(self):
  for value in ['7773307755','07773307755','+9647773307755','009647773307755','٧٧٧٣٣٠٧٧٥٥']:
   self.assertEqual(bridge.phone(value),'9647773307755')
 def test_activation_refreshes_an_existing_qr_session(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);d=root/'tenant';d.mkdir();bridge.write_json(d/'config.json',{'phone':'9647701234567','attempts':{}})
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'inspect',return_value={'State':{'Running':True}}),patch.object(bridge,'state',side_effect=[{'status':'SCAN_QR_CODE','phone':None},{'status':'STARTING','phone':None}]),patch.object(bridge,'upstream',return_value={}) as call:
    self.assertEqual(bridge.provision('tenant','9647701234567')['status'],'STARTING')
    call.assert_called_once_with('tenant','/api/sessions/default/restart','POST',{})
 def test_retry_removes_only_unregistered_pairing_markers_after_stop(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);d=root/'tenant';auth=d/'sessions/noweb/default/creds.json';auth.parent.mkdir(parents=True)
   original={'registered':False,'me':{'id':'9647701234567@s.whatsapp.net'},'pairingCode':'OLD-CODE','noiseKey':{'private':'keep'},'registrationId':123}
   bridge.write_json(auth,original);bridge.write_json(d/'config.json',{'phone':'9647701234567','attempts':{'receipt-stable-12345':{'status':'UNKNOWN'}}})
   def upstream(tenant,path,*args,**kwargs):
    if path.endswith('/stop'):self.assertIn('me',json.loads(auth.read_text()))
    if path.endswith('/start'):self.assertNotIn('me',json.loads(auth.read_text()))
    return {}
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'inspect',return_value={'State':{'Running':True}}),patch.object(bridge,'state',side_effect=[{'status':'FAILED','phone':None},{'status':'STARTING','phone':None}]),patch.object(bridge,'upstream',side_effect=upstream) as call:
    self.assertEqual(bridge.provision('tenant','9647701234567')['status'],'STARTING')
    self.assertEqual([x.args[1] for x in call.call_args_list],['/api/sessions/default/stop','/api/sessions/default/start'])
   recovered=json.loads(auth.read_text());self.assertEqual(recovered,{k:v for k,v in original.items() if k not in ['me','pairingCode']})
   backups=list((d/'pending-pair-backups').glob('*.json'));self.assertEqual(len(backups),1);self.assertEqual(json.loads(backups[0].read_text()),original)
   self.assertIn('receipt-stable-12345',json.loads((d/'config.json').read_text())['attempts'])
 def test_registered_session_credentials_are_never_repaired(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);d=root/'tenant';auth=d/'sessions/noweb/default/creds.json';auth.parent.mkdir(parents=True)
   original={'registered':True,'me':{'id':'9647701234567@s.whatsapp.net'},'pairingCode':'OLD-CODE','account':{'details':'keep'}}
   bridge.write_json(auth,original);bridge.write_json(d/'config.json',{'phone':'9647701234567','attempts':{}})
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'inspect',return_value={'State':{'Running':True}}),patch.object(bridge,'state',side_effect=[{'status':'FAILED','phone':None},{'status':'STARTING','phone':None}]),patch.object(bridge,'upstream',return_value={}) as call:
    bridge.provision('tenant','9647701234567');call.assert_called_once_with('tenant','/api/sessions/default/restart','POST',{})
   self.assertEqual(json.loads(auth.read_text()),original);self.assertFalse((d/'pending-pair-backups').exists())
 def test_completed_pair_is_protected_even_if_registered_flag_is_false(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);d=root/'tenant';auth=d/'sessions/noweb/default/creds.json';auth.parent.mkdir(parents=True)
   original={'registered':False,'me':{'id':'9647701234567@s.whatsapp.net'},'pairingCode':'OLD-CODE','account':{'details':'keep'},'signalIdentities':[{'identifier':'keep'}]}
   bridge.write_json(auth,original);bridge.write_json(d/'config.json',{'phone':'9647701234567','attempts':{}})
   with patch.object(bridge,'ROOT',root):
    self.assertIsNone(bridge.pending_pair('tenant'));bridge.recover_pending_pair('tenant')
   self.assertEqual(json.loads(auth.read_text()),original);self.assertFalse((d/'pending-pair-backups').exists())
 def test_explicit_relink_logs_out_revoked_auth_and_preserves_receipt_history(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);d=root/'tenant';auth=d/'sessions/noweb/default/creds.json';auth.parent.mkdir(parents=True)
   previous={'registered':False,'me':{'id':'9647701234567@s.whatsapp.net'},'account':{'details':'revoked'}}
   bridge.write_json(auth,previous);cfg={'phone':'9647701234567','attempts':{'old-receipt-id-12345':{'status':'ACCEPTED'}}};bridge.write_json(d/'config.json',cfg)
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'state',return_value={'status':'FAILED','phone':'9647701234567'}),patch.object(bridge,'upstream',return_value={}) as call,patch.object(bridge,'provision',return_value={'status':'STARTING','phone':None}):
    self.assertEqual(bridge.handle('tenant','activate',{'phone':'9647701234567','relink':True})['status'],'STARTING')
    call.assert_called_once_with('tenant','/api/sessions/default/logout','POST',{})
   self.assertEqual(json.loads((d/'config.json').read_text()),cfg)
   backups=list((d/'relink-backups').glob('*.json'));self.assertEqual(len(backups),1);self.assertEqual(json.loads(backups[0].read_text()),previous)
 def test_explicit_relink_does_not_log_out_working_session(self):
  with patch.object(bridge,'config',return_value=(Path('.'),{'phone':'9647701234567'})),patch.object(bridge,'state',return_value={'status':'WORKING','phone':'9647701234567'}),patch.object(bridge,'upstream') as call,patch.object(bridge,'provision',return_value={'status':'WORKING','phone':'9647701234567'}):
   self.assertEqual(bridge.fresh_link('tenant','9647701234567')['status'],'WORKING');call.assert_not_called()
 def test_metrics_reads_only_sanitized_cached_snapshot(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   base=Path(tmp);snapshot={'connectedNumbers':1,'connectedSessions':1,'hostCpuPercent':5.0};bridge.write_json(base/'telemetry.json',snapshot)
   with patch.object(bridge,'ROOT',base/'tenants'),patch.object(bridge,'config') as config,patch.object(bridge,'upstream') as upstream:
    self.assertEqual(bridge.handle('tenant','metrics',{}),snapshot);config.assert_not_called();upstream.assert_not_called()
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
  with patch.object(bridge,'config',return_value=(Path('.'),{'phone':'9647701234567','attempts':{}})),patch.object(bridge,'state',return_value={'status':'WORKING','phone':'9647801234567'}),patch.object(bridge,'upstream') as call:
   with self.assertRaisesRegex(ValueError,'نفس رقم'):bridge.handle('tenant','test',{'recipient':'9647801234567','requestId':'valid-request-id-123','text':'Test'})
   call.assert_not_called()
 def test_receipt_idempotency_survives_session_going_offline(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp);d=root/'tenant';d.mkdir();bridge.write_json(d/'config.json',{'apiKey':'test','phone':'9647701234567','attempts':{'receipt-stable-id-123':{'status':'UNKNOWN'}}})
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'state') as state,patch.object(bridge,'upstream') as call:
    result=bridge.handle('tenant','receipt',{'recipient':'9647801234567','senderPhone':'9647701234567','requestId':'receipt-stable-id-123','text':'Receipt'})
    self.assertEqual(result['status'],'UNKNOWN');state.assert_not_called();call.assert_not_called()
 def test_same_physical_sender_shares_gap_between_merchant_queues(self):
  with tempfile.TemporaryDirectory(dir='tests') as tmp:
   root=Path(tmp)
   for tenant in ['one','two']:
    d=root/tenant;d.mkdir();bridge.write_json(d/'config.json',{'apiKey':'test','phone':'9647701234567','attempts':{}})
   with patch.object(bridge,'ROOT',root),patch.object(bridge,'state',return_value={'status':'WORKING','phone':'9647701234567'}),patch.object(bridge,'upstream',return_value={'id':'message-1'}) as call:
    data={'recipient':'9647801234567','senderPhone':'9647701234567','requestId':'receipt-first-12345','text':'Receipt'}
    self.assertEqual(bridge.handle('one','receipt',data)['status'],'ACCEPTED')
    result=bridge.handle('two','receipt',{**data,'requestId':'receipt-second-12345'})
    self.assertEqual(result['status'],'WAITING');self.assertGreater(result['retryAfterMs'],170000);self.assertEqual(call.call_count,1)
if __name__=='__main__':unittest.main()
