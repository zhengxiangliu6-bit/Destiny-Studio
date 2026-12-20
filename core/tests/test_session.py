import unittest,sys,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from session import save,load,advance
class Session(unittest.TestCase):
 def test_resume(self):
  s=dict(stage=1,completed=[],narratives={},hypotheses=[])
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'session.json';save(p,advance(s,1,{'narrative':'测试'}));self.assertEqual(load(p)['stage'],2);self.assertEqual(load(p)['narratives']['1'],'测试')
 def test_order(self):
  with self.assertRaises(ValueError):advance(dict(stage=1,completed=[]),2,{'narrative':'x'})
 def test_history(self):
  s=dict(stage=4,completed=[1,2,3],narratives={},hypotheses=[{'claim':'x'}])
  with self.assertRaises(ValueError):advance(s,4,{'narrative':'x','results':[]})
  self.assertEqual(advance(s,4,{'narrative':'x','results':['mismatch']})['hypotheses'][0]['result'],'mismatch')
