import unittest,importlib.util,json
spec=importlib.util.spec_from_file_location('telemetry','server/telemetry.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class TelemetryTests(unittest.TestCase):
 def test_memory_and_cpu_units(self):
  self.assertEqual(m.size_bytes('1GiB'),1073741824);self.assertEqual(m.size_bytes('350.5MiB'),367525888);self.assertEqual(m.cpu_percent((100,40),(200,90)),50)
 def test_counts_unique_numbers_without_exporting_phone_numbers(self):
  states,numbers=m.session_summary([{'status':'WORKING','me':{'id':'12025550100:1@s.whatsapp.net'}},{'status':'WORKING','me':{'id':'12025550100:2@s.whatsapp.net'}},{'status':'FAILED','me':{'id':'another@s.whatsapp.net'}}])
  self.assertEqual(len(numbers),1);self.assertEqual(states.count('WORKING'),2);self.assertNotIn('0100',json.dumps(states))
if __name__=='__main__':unittest.main()
