import unittest,sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from evidence import build,validate
from session import import_history
class Evidence(unittest.TestCase):
 def setUp(self):self.p=build(json.loads((ROOT/'examples/demo-data.json').read_text(encoding="utf-8")))
 def test_lords(self):
  self.assertEqual(self.p['facts']['house:1']['lord'],'Mars')
 def test_valid(self):
  r={k:dict(refs=v['natal_refs'],interpretation='象征',counterpoint='替代',uncertainty='未知',action='核实') for k,v in self.p['themes'].items()};self.assertEqual(validate(self.p,r),[]);r['career']['refs']=['fake'];self.assertTrue(validate(self.p,r))
 def test_import(self):
  s=dict(stage=4,hypotheses=[{'period':'A'}]);self.assertEqual(import_history(s,[{'period':'A','experience':'x'}])['history_draft'][0]['experience'],'x')
  with self.assertRaises(ValueError):import_history(s,[{'period':'B','experience':'x'}])
